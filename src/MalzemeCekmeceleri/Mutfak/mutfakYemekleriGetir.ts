import { useState, useEffect } from 'react';
import { Yemek } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir, koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';

function mutfakIdEslesiyorMu(yemekMutfakId?: string, hedefMutfakId?: string): boolean {
  if (!yemekMutfakId || !hedefMutfakId) return false;
  return yemekMutfakId === hedefMutfakId;
}

function mutfakYemekleriniFiltrele(tumYemekler: Yemek[], mutfakId: string): Yemek[] {
  return (tumYemekler || []).filter((y: any) => {
    if (!mutfakIdEslesiyorMu(y.mutfak_id, mutfakId)) return false;
    // Müşteri vitrininde sadece onaylı ve stoktaki yemekler görünür
    if (y.stokta_var_mi === false) return false;
    if (y.tukendi_mi === true) return false;
    if (y.onay_durumu === 'beklemede' || y.onay_durumu === 'reddedildi') return false;
    if (y.onayli_mi === false) return false;
    return true;
  });
}

export function mutfakYemekleriGetir(mutfakId?: string) {
  const [yemekler, setYemekler] = useState<Yemek[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [hata, setHata] = useState<string | null>(null);

  useEffect(() => {
    if (!mutfakId) {
      setYemekler([]);
      setYukleniyor(false);
      return;
    }

    let iptal = false;
    let abonelikDurdur = () => {};

    async function getir() {
      setYukleniyor(true);

      if (canliFirebaseAktifMi()) {
        try {
          const fbYemekler = await koleksiyonGetir<Yemek>('yemekler');
          if (!iptal) {
            setYemekler(mutfakYemekleriniFiltrele(fbYemekler || [], mutfakId!));
          }
        } catch (err: any) {
          console.warn('Firebase mutfak yemekleri getirme uyarısı:', err);
          if (!iptal) setHata(err?.message || 'Yemekler alınamadı');
        }

        if (!iptal) {
          abonelikDurdur = koleksiyonuCanliDinle<Yemek>('yemekler', (guncelFb) => {
            if (!iptal) {
              setYemekler(mutfakYemekleriniFiltrele(guncelFb || [], mutfakId!));
              setYukleniyor(false);
            }
          });
        }
      }

      if (!iptal) {
        setYukleniyor(false);
      }
    }

    getir();

    const guncellemeDinle = () => getir();
    window.addEventListener('afyon_yemekler_guncellendi', guncellemeDinle);

    return () => {
      iptal = true;
      abonelikDurdur();
      window.removeEventListener('afyon_yemekler_guncellendi', guncellemeDinle);
    };
  }, [mutfakId]);

  return { yemekler, yukleniyor, hata };
}
