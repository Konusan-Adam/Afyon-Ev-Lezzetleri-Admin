import { useEffect, useMemo, useState } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import {
  DefterBakiyeOzeti,
  HakedisHareketi,
  HakedisRolTipi,
  hakedisHareketiNormalizeEt,
  hareketlerdenBakiyeHesapla
} from './hakedisDefteriTipleri';

export function useCanliHakedisHareketleri(aliciId?: string, rol?: HakedisRolTipi) {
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
      [...(liste || [])]
        .map(hakedisHareketiNormalizeEt)
        .sort((a, b) =>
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

  const hareketler = useMemo(
    () =>
      tumHareketler.filter((h) => {
        const idEslesir = !aliciId || h.alici_id === aliciId;
        const rolEslesir = !rol || h.rol === rol;
        return idEslesir && rolEslesir;
      }),
    [tumHareketler, aliciId, rol]
  );

  const bakiyeOzeti: DefterBakiyeOzeti = useMemo(
    () => hareketlerdenBakiyeHesapla(tumHareketler, aliciId, rol),
    [tumHareketler, aliciId, rol]
  );

  return { hareketler, tumHareketler, bakiyeOzeti, tabanKuryeUcreti, yukleniyor };
}
