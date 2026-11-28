import { useState, useEffect } from 'react';
import { collection, getDocs, query, where, writeBatch } from 'firebase/firestore';
import { GelAlSubesi } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi, firebaseVeritabani } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir, koleksiyonuCanliDinle, belgeKaydet, belgeSil } from '@/src/veritabani/FirebaseKoleksiyonServisi';

export const BASLANGIC_GEL_AL_SUBELERI: GelAlSubesi[] = [];

async function subeyeBagliStoklariSil(subeId: string): Promise<void> {
  const temizSubeId = String(subeId || '').trim();
  if (!temizSubeId) return;

  const stokSorgu = query(
    collection(firebaseVeritabani, 'sube_stoklari'),
    where('sube_id', '==', temizSubeId)
  );
  const stokSnap = await getDocs(stokSorgu);
  if (stokSnap.empty) return;

  const belgeler = stokSnap.docs;
  for (let i = 0; i < belgeler.length; i += 400) {
    const parca = belgeler.slice(i, i + 400);
    const toplu = writeBatch(firebaseVeritabani);
    parca.forEach((belge) => toplu.delete(belge.ref));
    await toplu.commit();
  }
}

export function gelAlSubeleriGetir(): {
  subeler: GelAlSubesi[];
  yukleniyor: boolean;
  subeEkle: (yeniSube: Omit<GelAlSubesi, 'id' | 'kimlik'>) => Promise<boolean>;
  subeGuncelle: (subeId: string, guncelVeri: Partial<GelAlSubesi>) => Promise<boolean>;
  subeSil: (subeId: string) => Promise<boolean>;
} {
  const [subeler, setSubeler] = useState<GelAlSubesi[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    let iptal = false;
    let dinlemeDurdur = () => {};

    async function yukle() {
      if (canliFirebaseAktifMi()) {
        try {
          const fbSubeler = await koleksiyonGetir<GelAlSubesi>('gel_al_subeleri');
          if (iptal) return;
          setSubeler(fbSubeler || []);

          dinlemeDurdur = koleksiyonuCanliDinle<GelAlSubesi>('gel_al_subeleri', (guncelSubeler) => {
            if (!iptal && Array.isArray(guncelSubeler)) {
              setSubeler(guncelSubeler);
            }
          });
        } catch (hata) {
          console.warn('Gel-Al şubeleri çekilirken hata:', hata);
          if (!iptal) setSubeler([]);
        } finally {
          if (!iptal) setYukleniyor(false);
        }
      } else {
        setSubeler([]);
        setYukleniyor(false);
      }
    }

    yukle();
    return () => {
      iptal = true;
      dinlemeDurdur();
    };
  }, []);

  const subeEkle = async (yeniSube: Omit<GelAlSubesi, 'id' | 'kimlik'>): Promise<boolean> => {
    const id = `sube-${Date.now()}`;
    const veri: GelAlSubesi = {
      ...yeniSube,
      id,
      kimlik: id,
      acik_mi: yeniSube.acik_mi !== false
    };

    if (canliFirebaseAktifMi()) {
      const basarili = await belgeKaydet('gel_al_subeleri', id, veri);
      if (basarili) {
        setSubeler((eski) => [...eski, veri]);
        return true;
      }
      return false;
    }
    setSubeler((eski) => [...eski, veri]);
    return true;
  };

  const subeGuncelle = async (subeId: string, guncelVeri: Partial<GelAlSubesi>): Promise<boolean> => {
    if (canliFirebaseAktifMi()) {
      const basarili = await belgeKaydet('gel_al_subeleri', subeId, guncelVeri);
      if (basarili) {
        setSubeler((eski) => eski.map((s) => (s.id === subeId || s.kimlik === subeId ? { ...s, ...guncelVeri } : s)));
        return true;
      }
      return false;
    }
    setSubeler((eski) => eski.map((s) => (s.id === subeId || s.kimlik === subeId ? { ...s, ...guncelVeri } : s)));
    return true;
  };

  const subeSil = async (subeId: string): Promise<boolean> => {
    const temizId = String(subeId || '').trim();
    if (!temizId) return false;

    if (canliFirebaseAktifMi()) {
      try {
        await subeyeBagliStoklariSil(temizId);
      } catch (hata) {
        console.error('Şubeye bağlı stoklar silinirken hata:', hata);
        return false;
      }
      const basarili = await belgeSil('gel_al_subeleri', temizId);
      if (basarili) {
        setSubeler((eski) => eski.filter((s) => s.id !== temizId && s.kimlik !== temizId));
        return true;
      }
      return false;
    }

    setSubeler((eski) => eski.filter((s) => s.id !== temizId && s.kimlik !== temizId));
    return true;
  };

  return { subeler, yukleniyor, subeEkle, subeGuncelle, subeSil };
}
