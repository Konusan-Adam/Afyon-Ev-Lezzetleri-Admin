import { useState, useEffect } from 'react';
import { Mutfak } from '@/src/veritabani/VeriTipleri';
import { koleksiyonGetir, koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { mutfakGorseliniSabitle } from './resmiMutfakLogosu';

export function mutfakDetayGetir(mutfakId?: string) {
  const [mutfak, setMutfak] = useState<Mutfak | null>(null);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [hata, setHata] = useState<string | null>(null);

  useEffect(() => {
    if (!mutfakId) {
      setMutfak(null);
      setYukleniyor(false);
      return;
    }

    let iptal = false;
    let dinlemeDurdur = () => {};

    const uygula = (tumMutfaklar: Mutfak[]) => {
      if (iptal) return;
      const bulunan = (tumMutfaklar || []).find((m) => m.id === mutfakId);
      setMutfak(bulunan ? mutfakGorseliniSabitle(bulunan) : null);
      setYukleniyor(false);
    };

    async function getir() {
      setYukleniyor(true);
      try {
        const tumMutfaklar = await koleksiyonGetir<Mutfak>('mutfaklar');
        uygula(tumMutfaklar);
        dinlemeDurdur = koleksiyonuCanliDinle<Mutfak>('mutfaklar', uygula);
      } catch (err) {
        if (!iptal) {
          console.error('Firebase mutfak detay hatası:', err);
          setHata('Mutfak detayları getirilirken hata oluştu');
          setYukleniyor(false);
        }
      }
    }

    getir();
    return () => {
      iptal = true;
      dinlemeDurdur();
    };
  }, [mutfakId]);

  return { mutfak, yukleniyor, hata };
}
