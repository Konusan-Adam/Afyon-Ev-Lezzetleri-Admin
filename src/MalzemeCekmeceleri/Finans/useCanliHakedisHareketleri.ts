import { useEffect, useMemo, useState } from 'react';
import { canliFirebaseAktifMi, koleksiyonuCanliDinle } from '@/src/veritabani/VeritabaniServisi';
import {
  DefterBakiyeOzeti,
  HakedisHareketi,
  HakedisRolTipi,
  hakedisHareketiNormalizeEt,
  hakedisHareketleriniTekillestir,
  hareketlerdenBakiyeHesapla,
  kayitKimligiEslesirMi,
} from './hakedisDefteriTipleri';

export function useCanliHakedisHareketleri(aliciKimlikleri?: string | string[], rol?: HakedisRolTipi) {
  const [tumHareketler, setTumHareketler] = useState<HakedisHareketi[]>([]);
  const [tabanKuryeUcreti, setTabanKuryeUcreti] = useState<number>(70);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    let aktif = true;
    const sirala = (liste: HakedisHareketi[]) =>
      hakedisHareketleriniTekillestir([...(liste || [])].map(hakedisHareketiNormalizeEt)).sort((a, b) =>
        String(b.olusturma_tarihi || '').localeCompare(String(a.olusturma_tarihi || ''))
      );

    const durdur = koleksiyonuCanliDinle<HakedisHareketi>(
      'hakedis_hareketleri',
      (veri) => {
        if (!aktif) return;
        setTumHareketler(sirala(veri));
        setYukleniyor(false);
      },
      () => {
        if (aktif) setYukleniyor(false);
      }
    );

    const ayarDurdur = koleksiyonuCanliDinle<any>('genel_ayarlar', (liste) => {
      if (!aktif) return;
      const ayar = liste?.find((a) => a.id === 'genel_ayarlar');
      if (Number(ayar?.taban_ucret) > 0) {
        setTabanKuryeUcreti(Number(ayar.taban_ucret));
      }
    });

    return () => {
      aktif = false;
      durdur();
      ayarDurdur();
    };
  }, []);

  const kimlikAnahtari = Array.isArray(aliciKimlikleri)
    ? aliciKimlikleri.filter(Boolean).join('|')
    : String(aliciKimlikleri || '');

  const hareketler = useMemo(() => {
    const adaylar = kimlikAnahtari ? kimlikAnahtari.split('|') : [];
    return tumHareketler.filter((h) => {
      const rolEslesir = !rol || h.rol === rol;
      if (!rolEslesir) return false;
      if (adaylar.length === 0) return true;
      return kayitKimligiEslesirMi(adaylar, [h.alici_id, (h as any).kurye_id, (h as any).mutfak_id]);
    });
  }, [tumHareketler, kimlikAnahtari, rol]);

  const bakiyeOzeti: DefterBakiyeOzeti = useMemo(
    () => hareketlerdenBakiyeHesapla(tumHareketler, aliciKimlikleri, rol),
    [tumHareketler, kimlikAnahtari, rol]
  );

  return { hareketler, tumHareketler, bakiyeOzeti, tabanKuryeUcreti, yukleniyor };
}
