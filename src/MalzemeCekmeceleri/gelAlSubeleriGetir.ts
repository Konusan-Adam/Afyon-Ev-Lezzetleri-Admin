import { useState, useEffect } from 'react';
import { GelAlSubesi, SubeStokTipi } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonuCanliDinle, belgeKaydet, belgeSil } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { mariaDbSorgula } from '@/src/veritabani/MariaDbServisi';

async function subeyeBagliStoklariSil(subeId: string): Promise<void> {
  const temizSubeId = String(subeId || '').trim();
  if (!temizSubeId) return;

  const bagliStoklar = await mariaDbSorgula<SubeStokTipi>({
    koleksiyon: 'sube_stoklari',
    alan: 'sube_id',
    deger: temizSubeId,
    maks: 1000,
  });
  if (!Array.isArray(bagliStoklar) || bagliStoklar.length === 0) return;

  for (const stok of bagliStoklar) {
    if (stok?.id) {
      await belgeSil('sube_stoklari', stok.id);
    }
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

    if (canliFirebaseAktifMi()) {
      dinlemeDurdur = koleksiyonuCanliDinle<GelAlSubesi>(
        'gel_al_subeleri',
        (guncelSubeler) => {
          if (!iptal) {
            setSubeler(Array.isArray(guncelSubeler) ? guncelSubeler : []);
            setYukleniyor(false);
          }
        },
        () => {
          if (!iptal) {
            setSubeler([]);
            setYukleniyor(false);
          }
        }
      );
    } else {
      setSubeler([]);
      setYukleniyor(false);
    }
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
