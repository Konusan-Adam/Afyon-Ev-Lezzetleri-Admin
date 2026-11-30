import { useState, useEffect, useCallback } from 'react';
import { KomisyonAyarTipi } from '@/src/veritabani/VeriTipleri';
import { koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import {
  komisyonHesapla as safKomisyonHesapla,
  mutfakGirisUcretiBilgisiAl,
  MutfakFinansBilgisi,
} from './komisyonServisi';

export const useKomisyonYonetimi = () => {
  const [ayarlar, setAyarlar] = useState<KomisyonAyarTipi[]>([]);

  useEffect(() => {
    if (canliFirebaseAktifMi()) {
      return koleksiyonuCanliDinle<KomisyonAyarTipi>('komisyon_ayarlari', (guncel) => {
        setAyarlar(guncel);
      });
    }
  }, []);

  const komisyonHesapla = useCallback(
    (mutfakId: string, toplamTutar: number, mutfakBilgisi?: MutfakFinansBilgisi) =>
      safKomisyonHesapla(toplamTutar, ayarlar, mutfakId, mutfakBilgisi),
    [ayarlar]
  );

  const girisUcretiBilgisi = useCallback(
    (mutfakId: string, mutfakBilgisi?: MutfakFinansBilgisi) =>
      mutfakGirisUcretiBilgisiAl(ayarlar, mutfakId, mutfakBilgisi),
    [ayarlar]
  );

  return { ayarlar, komisyonHesapla, girisUcretiBilgisi };
};
