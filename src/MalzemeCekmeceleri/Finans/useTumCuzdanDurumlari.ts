import { useState, useEffect, useMemo } from 'react';
import { koleksiyonuCanliDinle } from '@/src/veritabani/VeritabaniServisi';
import { HakedisCekimTalebi } from '@/src/veritabani/GercekVeriYardimcisi';
import { KomisyonAyarTipi } from '@/src/veritabani/VeriTipleri';
import { tumSiparisleriCanliDinle } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/tumSiparisleriBirlestir';
import { HakedisLimitAyarlari } from './hakedisLimitServisi';
import {
  HakedisHareketi,
  hakedisHareketiNormalizeEt,
  hakedisHareketleriniTekillestir,
  hareketSiparisAnahtarlari,
} from './hakedisDefteriTipleri';
import { kuryeCuzdanOzetiHesapla, mutfakCuzdanOzetiHesapla } from './hakedisBakiyeYardimcisi';

export interface CuzdanLimitSatiri {
  id: string;
  ad: string;
  rol: 'mutfak' | 'kurye';
  toplamHakEdilen: number;
  odenenToplam: number;
  bekleyenToplam: number;
  cekilebilirBakiye: number;
  altLimit: number;
  siniraUlastiMi: boolean;
  kalanTutar: number;
  dolulukYuzdesi: number;
  iban: string;
  tcknVkn: string;
  komisyonOrani?: number;
  girisUcretiKesintisi?: number;
}

export function useTumCuzdanDurumlari(
  talepler: HakedisCekimTalebi[],
  limitler: HakedisLimitAyarlari
): CuzdanLimitSatiri[] {
  const [mutfaklar, setMutfaklar] = useState<any[]>([]);
  const [kullanicilar, setKullanicilar] = useState<any[]>([]);
  const [siparisler, setSiparisler] = useState<any[]>([]);
  const [komisyonAyarlari, setKomisyonAyarlari] = useState<KomisyonAyarTipi[]>([]);
  const [hareketler, setHareketler] = useState<HakedisHareketi[]>([]);
  const [tabanKuryeUcreti, setTabanKuryeUcreti] = useState<number>(70);

  useEffect(() => {
    const d1 = koleksiyonuCanliDinle<any>('mutfaklar', setMutfaklar);
    const d2 = koleksiyonuCanliDinle<any>('kullanicilar', setKullanicilar);
    const d3 = tumSiparisleriCanliDinle(setSiparisler, { subelerDahilMi: true });
    const d4 = koleksiyonuCanliDinle<HakedisHareketi>('hakedis_hareketleri', setHareketler);
    const d5 = koleksiyonuCanliDinle<KomisyonAyarTipi>('komisyon_ayarlari', setKomisyonAyarlari);
    const d6 = koleksiyonuCanliDinle<any>('genel_ayarlar', (liste) => {
      const ayar = liste?.find((a) => a.id === 'genel_ayarlar');
      if (Number(ayar?.taban_ucret) > 0) setTabanKuryeUcreti(Number(ayar.taban_ucret));
    });
    return () => {
      d1();
      d2();
      d3();
      d4();
      d5();
      d6();
    };
  }, []);

  return useMemo(() => {
    const satirlar: CuzdanLimitSatiri[] = [];
    const tekilHareketler = hakedisHareketleriniTekillestir(hareketler.map(hakedisHareketiNormalizeEt));
    const mutfakDefterSiparisSeti = new Set(
      tekilHareketler
        .filter((h) => h.rol === 'mutfak' && h.hareket_tipi === 'siparis_hakedis')
        .flatMap(hareketSiparisAnahtarlari)
    );
    const kuryeDefterSiparisSeti = new Set(
      tekilHareketler
        .filter((h) => h.rol === 'kurye' && h.hareket_tipi === 'siparis_hakedis')
        .flatMap(hareketSiparisAnahtarlari)
    );

    for (const m of mutfaklar) {
      const ozet = mutfakCuzdanOzetiHesapla({
        mutfak: m,
        siparisler,
        tekilHareketler,
        mutfakDefterSiparisSeti,
        talepler,
        komisyonAyarlari,
      });
      const altLimit = limitler.mutfakAltLimit;
      satirlar.push({
        id: ozet.id,
        ad: ozet.ad,
        rol: 'mutfak',
        toplamHakEdilen: ozet.toplamHakEdilen,
        odenenToplam: ozet.odenenToplam,
        bekleyenToplam: ozet.bekleyenToplam,
        cekilebilirBakiye: ozet.cekilebilirBakiye,
        altLimit,
        siniraUlastiMi: ozet.cekilebilirBakiye >= altLimit,
        kalanTutar: Math.max(0, altLimit - ozet.cekilebilirBakiye),
        dolulukYuzdesi: altLimit > 0 ? Math.min(100, Math.round((ozet.cekilebilirBakiye / altLimit) * 100)) : 100,
        iban: m.iban || ozet.ilgiliTalepler[0]?.iban || '',
        tcknVkn: m.tckn_vkn || ozet.ilgiliTalepler[0]?.tckn_vkn || '',
        komisyonOrani: ozet.komisyonOrani,
        girisUcretiKesintisi: ozet.girisUcretiKesintisi,
      });
    }

    for (const k of kullanicilar.filter((u) => u.rol === 'kurye')) {
      const ozet = kuryeCuzdanOzetiHesapla({
        kurye: k,
        siparisler,
        tekilHareketler,
        kuryeDefterSiparisSeti,
        talepler,
        tabanKuryeUcreti,
      });
      const altLimit = limitler.kuryeAltLimit;
      satirlar.push({
        id: ozet.id,
        ad: ozet.ad,
        rol: 'kurye',
        toplamHakEdilen: ozet.toplamHakEdilen,
        odenenToplam: ozet.odenenToplam,
        bekleyenToplam: ozet.bekleyenToplam,
        cekilebilirBakiye: ozet.cekilebilirBakiye,
        altLimit,
        siniraUlastiMi: ozet.cekilebilirBakiye >= altLimit,
        kalanTutar: Math.max(0, altLimit - ozet.cekilebilirBakiye),
        dolulukYuzdesi: altLimit > 0 ? Math.min(100, Math.round((ozet.cekilebilirBakiye / altLimit) * 100)) : 100,
        iban: k.iban || ozet.ilgiliTalepler[0]?.iban || '',
        tcknVkn: k.tckn_vkn || ozet.ilgiliTalepler[0]?.tckn_vkn || '',
      });
    }

    return satirlar.sort(
      (a, b) => Number(b.siniraUlastiMi) - Number(a.siniraUlastiMi) || b.cekilebilirBakiye - a.cekilebilirBakiye
    );
  }, [mutfaklar, kullanicilar, siparisler, komisyonAyarlari, hareketler, tabanKuryeUcreti, talepler, limitler]);
}
