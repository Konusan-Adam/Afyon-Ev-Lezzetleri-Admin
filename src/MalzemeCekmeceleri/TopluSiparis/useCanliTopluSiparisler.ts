import { useCallback, useEffect, useMemo, useState } from 'react';
import { koleksiyonGetir } from '@/src/veritabani/VeritabaniServisi';
import {
  topluSiparisKuryeAta,
  topluSiparisPayAlIstegi,
  topluSiparisPayDurumuGuncelle,
  topluSiparisTalepGuncelle,
  topluSiparisTeslimTamamla,
  topluSiparisVerileriniGetir,
} from './topluSiparisApiServisi';
import {
  atanabilirMutfaklariBirlestir,
  kuryeListesiniCoz,
} from './topluSiparisDonusturucu';
import type {
  AtanabilirMutfakSecenegi,
  KuryeSecenegi,
  TopluPayDurumu,
  TopluSiparisPayi,
  TopluSiparisTalebi,
  TopluTalepGuncellemeVerisi,
} from './topluSiparisTipleri';

export function useCanliTopluSiparisler(varsayilanKomisyon = 15) {
  const [talepler, setTalepler] = useState<TopluSiparisTalebi[]>([]);
  const [paylar, setPaylar] = useState<TopluSiparisPayi[]>([]);
  const [atanabilirMutfaklar, setAtanabilirMutfaklar] = useState<AtanabilirMutfakSecenegi[]>([]);
  const [kuryeler, setKuryeler] = useState<KuryeSecenegi[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState<string | null>(null);

  const verileriYukle = useCallback(
    async (sessiz = false) => {
      if (!sessiz) setYukleniyor(true);
      const [topluSonuc, mutfaklar, subeler, kullanicilar] = await Promise.all([
        topluSiparisVerileriniGetir(varsayilanKomisyon),
        koleksiyonGetir<Record<string, any>>('mutfaklar').catch(() => []),
        koleksiyonGetir<Record<string, any>>('gel_al_subeleri').catch(() => []),
        koleksiyonGetir<Record<string, any>>('kullanicilar').catch(() => []),
      ]);
      setTalepler(topluSonuc.talepler);
      setPaylar(topluSonuc.paylar);
      setAtanabilirMutfaklar(atanabilirMutfaklariBirlestir(mutfaklar, subeler));
      setKuryeler(kuryeListesiniCoz(kullanicilar));
      setHata(topluSonuc.hataOlustu ? 'Toplu sipariş verileri MySQL API üzerinden alınamadı.' : null);
      setYukleniyor(false);
    },
    [varsayilanKomisyon]
  );

  useEffect(() => {
    void verileriYukle(false);
    const aralik = setInterval(() => {
      void verileriYukle(true);
    }, 10_000);
    return () => clearInterval(aralik);
  }, [verileriYukle]);

  const paylarHaritasi = useMemo(() => {
    const harita = new Map<string, TopluSiparisPayi[]>();
    for (const pay of paylar) {
      const mevcut = harita.get(pay.talep_id) || [];
      mevcut.push(pay);
      harita.set(pay.talep_id, mevcut);
    }
    return harita;
  }, [paylar]);

  const eksikMiktariAta = async (param: {
    talepId: string;
    secenek: AtanabilirMutfakSecenegi;
    miktar: number;
    birimFiyat: number;
  }) => {
    const sonuc = await topluSiparisPayAlIstegi({
      talepId: param.talepId,
      mutfakId: param.secenek.id,
      mutfakAdi: param.secenek.ad,
      mutfakTipi: param.secenek.tip,
      miktar: param.miktar,
      birimFiyat: param.birimFiyat,
    });
    if (sonuc.basarili) await verileriYukle(true);
    return sonuc;
  };

  const talepBilgisiGuncelle = async (talepId: string, bilgi: TopluTalepGuncellemeVerisi) => {
    const ok = await topluSiparisTalepGuncelle(talepId, bilgi);
    if (ok) await verileriYukle(true);
    return ok;
  };

  const payDurumuGuncelle = async (payId: string, yeniDurum: TopluPayDurumu) => {
    const ok = await topluSiparisPayDurumuGuncelle(payId, yeniDurum);
    if (ok) await verileriYukle(true);
    return ok;
  };

  const kuryeAta = async (talepId: string, kurye: KuryeSecenegi) => {
    const ok = await topluSiparisKuryeAta(talepId, kurye);
    if (ok) await verileriYukle(true);
    return ok;
  };

  const teslimiTamamla = async (talepId: string) => {
    const payIdleri = (paylarHaritasi.get(talepId) || []).map((p) => p.id);
    const ok = await topluSiparisTeslimTamamla(talepId, payIdleri);
    if (ok) await verileriYukle(true);
    return ok;
  };

  return {
    talepler,
    paylarHaritasi,
    atanabilirMutfaklar,
    kuryeler,
    yukleniyor,
    hata,
    yenile: () => verileriYukle(false),
    eksikMiktariAta,
    talepBilgisiGuncelle,
    payDurumuGuncelle,
    kuryeAta,
    teslimiTamamla,
  };
}
