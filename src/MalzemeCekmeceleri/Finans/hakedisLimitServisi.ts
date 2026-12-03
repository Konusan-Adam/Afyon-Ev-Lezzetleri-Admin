import { useState, useEffect } from 'react';
import {
  belgeGetir,
  belgeKaydet,
  koleksiyonuCanliDinle
} from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { hukukiDelilDamgalaVeKaydet } from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/hukukiDelilServisi';

export interface HakedisLimitAyarlari {
  id?: string;
  mutfakAltLimit: number;
  kuryeAltLimit: number;
  guncellenme_zamani?: string;
}

export const VARSAYILAN_LIMITLER: HakedisLimitAyarlari = {
  id: 'hakedis_limitleri',
  mutfakAltLimit: 500,
  kuryeAltLimit: 300
};

function gecerliLimit(deger: unknown, varsayilan: number): number {
  if (deger === '' || deger === null || deger === undefined) return varsayilan;
  const sayi = Number(deger);
  return Number.isFinite(sayi) && sayi >= 0 ? sayi : varsayilan;
}

export function useHakedisLimitleri() {
  const [limitler, setLimitler] = useState<HakedisLimitAyarlari>(VARSAYILAN_LIMITLER);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let aktif = true;
    const kaydiUygula = (kayit?: Partial<HakedisLimitAyarlari> | null) => {
      if (kayit && aktif) {
        setLimitler({
          id: 'hakedis_limitleri',
          mutfakAltLimit: gecerliLimit(kayit.mutfakAltLimit, VARSAYILAN_LIMITLER.mutfakAltLimit),
          kuryeAltLimit: gecerliLimit(kayit.kuryeAltLimit, VARSAYILAN_LIMITLER.kuryeAltLimit),
          guncellenme_zamani: kayit.guncellenme_zamani
        });
      }
      if (aktif) setYukleniyor(false);
    };

    belgeGetir<HakedisLimitAyarlari>('genel_ayarlar', 'hakedis_limitleri')
      .then((kayit) => kaydiUygula(kayit))
      .catch(() => {
        if (aktif) setYukleniyor(false);
      });

    const durdur = koleksiyonuCanliDinle<HakedisLimitAyarlari>('genel_ayarlar', (liste) => {
      const kayit = liste?.find((x) => x.id === 'hakedis_limitleri');
      kaydiUygula(kayit);
    });
    return () => { aktif = false; durdur(); };
  }, []);

  const limitleriKaydet = async (mutfakAltLimit: number, kuryeAltLimit: number): Promise<boolean> => {
    const yeni: HakedisLimitAyarlari = {
      id: 'hakedis_limitleri',
      mutfakAltLimit: gecerliLimit(mutfakAltLimit, VARSAYILAN_LIMITLER.mutfakAltLimit),
      kuryeAltLimit: gecerliLimit(kuryeAltLimit, VARSAYILAN_LIMITLER.kuryeAltLimit),
      guncellenme_zamani: new Date().toISOString()
    };
    setLimitler(yeni);
    const sonuc = await belgeKaydet('genel_ayarlar', 'hakedis_limitleri', yeni);
    if (sonuc) {
      void hukukiDelilDamgalaVeKaydet({
        islemTuru: 'ozel_onay',
        sozlesmeTuru: 'finansal_ayar_degisikligi',
        sozlesmeVersiyonu: '1.0.0',
        ilgiliKayitId: 'hakedis_limitleri',
        onaylandiMi: true,
        ekDetay: {
          ayarGrubu: 'hakedis_limitleri',
          mutfakAltLimit: yeni.mutfakAltLimit,
          kuryeAltLimit: yeni.kuryeAltLimit,
        },
      });
    }
    return sonuc;
  };

  return { limitler, yukleniyor, limitleriKaydet };
}
