import { useCallback, useEffect, useState } from 'react';
import {
  topluSiparisAyarlariniGetir,
  topluSiparisAyarlariniKaydet,
} from './topluSiparisAyarServisi';
import {
  VARSAYILAN_TOPLU_SIPARIS_AYARLARI,
  type TopluSiparisAyarlari,
} from './topluSiparisAyarTipleri';

export function useCanliTopluSiparisAyarlari(otoVarsayilanKaydet = false) {
  const [ayarlar, setAyarlar] = useState<TopluSiparisAyarlari>(() =>
    structuredClone(VARSAYILAN_TOPLU_SIPARIS_AYARLARI)
  );
  const [yukleniyor, setYukleniyor] = useState(true);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [kayitVarMi, setKayitVarMi] = useState<boolean | null>(null);

  const ayarlariYukle = useCallback(
    async (sessiz = false) => {
      if (!sessiz) setYukleniyor(true);
      const sonuc = await topluSiparisAyarlariniGetir();
      setAyarlar(sonuc.ayarlar);
      setKayitVarMi(sonuc.kayitBulundu);
      setHata(sonuc.baglantiHatasi ? 'Toplu sipariş ayarları sunucudan okunamadı.' : null);

      if (!sonuc.baglantiHatasi && !sonuc.kayitBulundu && otoVarsayilanKaydet) {
        const kaydedildi = await topluSiparisAyarlariniKaydet(sonuc.ayarlar);
        if (kaydedildi) setKayitVarMi(true);
      }
      setYukleniyor(false);
    },
    [otoVarsayilanKaydet]
  );

  useEffect(() => {
    void ayarlariYukle(false);
    const zamanlayici = setInterval(() => {
      void ayarlariYukle(true);
    }, 30_000);
    return () => clearInterval(zamanlayici);
  }, [ayarlariYukle]);

  const kaydet = useCallback(async (yeniAyarlar: TopluSiparisAyarlari) => {
    setKaydediliyor(true);
    setHata(null);
    const ok = await topluSiparisAyarlariniKaydet(yeniAyarlar);
    setKaydediliyor(false);
    if (ok) {
      setAyarlar({
        ...yeniAyarlar,
        guncellenme_tarihi: new Date().toISOString(),
      });
      setKayitVarMi(true);
    } else {
      setHata('Ayarlar MySQL API üzerine kaydedilemedi.');
    }
    return ok;
  }, []);

  return {
    ayarlar,
    yukleniyor,
    kaydediliyor,
    hata,
    kayitVarMi,
    ayarlariYenile: () => ayarlariYukle(false),
    ayarlariKaydet: kaydet,
  };
}
