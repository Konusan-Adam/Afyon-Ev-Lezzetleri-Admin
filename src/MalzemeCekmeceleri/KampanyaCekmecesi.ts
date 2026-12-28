import { useState, useEffect } from 'react';
import { AnaAfisOgesi } from '@/src/veritabani/GercekVeriYardimcisi';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import { koleksiyonuCanliDinle, belgeKaydet } from '@/src/veritabani/VeritabaniServisi';


export const useKampanyalar = () => {
  const [kampanyalar, setKampanyalar] = useState<AnaAfisOgesi[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let aktif = true;
    let dinlemeDurdur = () => {};

    if (canliFirebaseAktifMi()) {
      setYukleniyor(true);
      dinlemeDurdur = koleksiyonuCanliDinle<AnaAfisOgesi>(
        'kampanyalar',
        (guncelFb) => {
          if (!aktif) return;
          const sirali = (guncelFb || []).sort((a, b) => String(a.id || '').localeCompare(String(b.id || '')));
          setKampanyalar(sirali);
          setYukleniyor(false);
        },
        () => {
          if (!aktif) return;
          setKampanyalar([]);
          setYukleniyor(false);
        }
      );
    } else {
      setKampanyalar([]);
      setYukleniyor(false);
    }

    return () => {
      aktif = false;
      dinlemeDurdur();
    };
  }, []);

  const kampanyalariKaydet = async (yeniListe: AnaAfisOgesi[]): Promise<boolean> => {
    try {
      let tumuBasarili = true;
      for (const kampanya of yeniListe) {
        const sonuc = await belgeKaydet('kampanyalar', kampanya.id, kampanya);
        if (!sonuc) tumuBasarili = false;
      }
      return tumuBasarili;
    } catch (e) {
      console.error("Kampanya kaydetme hatası:", e);
      return false;
    }
  };

  return { kampanyalar, yukleniyor, kampanyalariKaydet };
};
