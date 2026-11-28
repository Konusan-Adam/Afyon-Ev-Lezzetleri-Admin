import { useState, useEffect } from 'react';
import { MutfakTipi, YemekTipi } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir, koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';

function onayliMutfakMi(m: MutfakTipi | null | undefined): boolean {
  if (!m) return false;
  if (m.askida_mi === true) return false;
  if (m.onay_durumu === 'reddedildi' || m.onay_durumu === 'beklemede') return false;
  if (m.onayli_mi === false) return false;
  return true;
}

function onayliYemekMi(y: YemekTipi | null | undefined): boolean {
  if (!y) return false;
  if (y.onayli_mi === false) return false;
  if (y.onay_durumu === 'reddedildi' || y.onay_durumu === 'beklemede') return false;
  return true;
}

export function onayliMutfakVeYemekGetir(): {
  mutfaklar: MutfakTipi[];
  yemekler: YemekTipi[];
  yukleniyor: boolean;
} {
  const [mutfaklar, setMutfaklar] = useState<MutfakTipi[]>([]);
  const [yemekler, setYemekler] = useState<YemekTipi[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    let iptal = false;
    let mutfakDurdur = () => {};
    let yemekDurdur = () => {};

    async function yukle() {
      if (!canliFirebaseAktifMi()) {
        setYukleniyor(false);
        return;
      }
      try {
        const [hamMutfaklar, hamYemekler] = await Promise.all([
          koleksiyonGetir<MutfakTipi>('mutfaklar'),
          koleksiyonGetir<YemekTipi>('yemekler')
        ]);
        if (iptal) return;
        setMutfaklar((hamMutfaklar || []).filter(onayliMutfakMi));
        setYemekler((hamYemekler || []).filter(onayliYemekMi));

        mutfakDurdur = koleksiyonuCanliDinle<MutfakTipi>('mutfaklar', (guncel) => {
          if (!iptal) setMutfaklar((guncel || []).filter(onayliMutfakMi));
        });
        yemekDurdur = koleksiyonuCanliDinle<YemekTipi>('yemekler', (guncel) => {
          if (!iptal) setYemekler((guncel || []).filter(onayliYemekMi));
        });
      } finally {
        if (!iptal) setYukleniyor(false);
      }
    }

    yukle();
    return () => {
      iptal = true;
      mutfakDurdur();
      yemekDurdur();
    };
  }, []);

  return { mutfaklar, yemekler, yukleniyor };
}
