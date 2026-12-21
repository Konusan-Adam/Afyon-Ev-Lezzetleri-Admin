import { useCallback, useEffect, useMemo, useState } from 'react';
import { koleksiyonGetir } from '@/src/veritabani/VeritabaniServisi';
import {
  topluSiparisKuryeAta,
  topluSiparisOdemeDurumuGuncelle,
  topluSiparisPayAlIstegi,
  topluSiparisPayDurumuGuncelle,
  topluSiparisTalepGuncelle,
  topluSiparisTeslimTamamla,
  topluSiparisVerileriniGetir,
} from './topluSiparisApiServisi';
import {
  atanabilirMutfaklariBirlestir,
  kuryeListesiniCoz,
  paylaraMutfakDetayEkle,
} from './topluSiparisDonusturucu';
import {
  topluOdemeOnayliMi,
  type AtanabilirMutfakSecenegi,
  type KuryeSecenegi,
  type TopluPayDurumu,
  type TopluSiparisPayi,
  type TopluSiparisTalebi,
  type TopluTalepGuncellemeVerisi,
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
      setPaylar(paylaraMutfakDetayEkle(topluSonuc.paylar, mutfaklar, subeler));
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

  const odemeOnayiDegistir = async (talepId: string, onayliMi: boolean) => {
    const ok = await topluSiparisOdemeDurumuGuncelle(talepId, onayliMi);
    if (ok) await verileriYukle(true);
    return ok;
  };

  const talepBilgisiGuncelle = async (talepId: string, bilgi: TopluTalepGuncellemeVerisi) => {
    const hedefTalep = talepler.find((t) => t.id === talepId);
    if (
      hedefTalep &&
      !topluOdemeOnayliMi(hedefTalep.odeme_durumu) &&
      (bilgi.durum === 'uretimde' || bilgi.durum === 'teslim_edildi')
    ) {
      return false;
    }
    const ok = await topluSiparisTalepGuncelle(talepId, bilgi);
    if (ok) await verileriYukle(true);
    return ok;
  };

  const payDurumuGuncelle = async (payId: string, yeniDurum: TopluPayDurumu) => {
    const hedefPay = paylar.find((p) => p.id === payId);
    if (hedefPay && yeniDurum !== 'ustlenildi') {
      const parentTalep = talepler.find((t) => t.id === hedefPay.talep_id);
      if (parentTalep && !topluOdemeOnayliMi(parentTalep.odeme_durumu)) {
        return false;
      }
    }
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
    const hedefTalep = talepler.find((t) => t.id === talepId);
    if (hedefTalep && !topluOdemeOnayliMi(hedefTalep.odeme_durumu)) {
      return false;
    }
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
    odemeOnayiDegistir,
    talepBilgisiGuncelle,
    payDurumuGuncelle,
    kuryeAta,
    teslimiTamamla,
  };
}
