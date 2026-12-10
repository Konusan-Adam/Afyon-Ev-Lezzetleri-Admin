import { useState, useEffect } from 'react';
import { Mutfak } from '@/src/veritabani/VeriTipleri';
import { koleksiyonuCanliDinle, canliFirebaseAktifMi } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { mutfakGorseliniSabitle } from './resmiMutfakLogosu';

export function mutfakOnayliMi(m: any): boolean {
  if (!m) return false;
  if (m.askida_mi === true) return false;
  if (m.onay_durumu === 'reddedildi') return false;
  if (m.onayli_mi === false) return false;
  return true;
}

export function mutfaklariGetir() {
  const [mutfaklar, setMutfaklar] = useState<Mutfak[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [hata, setHata] = useState<string | null>(null);

  useEffect(() => {
    let iptal = false;
    let dinlemeDurdur = () => {};

    if (canliFirebaseAktifMi()) {
      setYukleniyor(true);
      dinlemeDurdur = koleksiyonuCanliDinle<Mutfak>(
        'mutfaklar',
        (guncelMutfaklar) => {
          if (!iptal && guncelMutfaklar) {
            setMutfaklar(guncelMutfaklar.filter(mutfakOnayliMi).map(mutfakGorseliniSabitle));
            setYukleniyor(false);
          }
        },
        () => {
          if (!iptal) {
            setHata('Mutfaklar getirilirken hata oluştu');
            setYukleniyor(false);
          }
        }
      );
    } else {
      setYukleniyor(false);
    }

    return () => {
      iptal = true;
      dinlemeDurdur();
    };
  }, []);

  return { mutfaklar, yukleniyor, hata };
}
