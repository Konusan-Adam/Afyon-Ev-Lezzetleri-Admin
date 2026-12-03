import { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { firebaseVeritabani } from '@/src/veritabani/FirebaseIstemcisi';
import { firestoreYetkiHatasiBildir, IslemTipi } from '@/src/veritabani/FirebaseHataYoneticisi';

export type VurguTipi = 'uyari' | 'bilgi' | 'acil';

export interface SistemUyariBandiAyari {
  id?: string;
  aktif_mi: boolean;
  metin: string;
  vurgu_tipi: VurguTipi;
  guncellenme_tarihi?: string;
}

export const VARSAYILAN_UYARI_BANDI: SistemUyariBandiAyari = {
  aktif_mi: false,
  metin: '⚠️ CANLI TEST YAYINI: Sitemiz şu anda test aşamasındadır. Gerçek sipariş kabul edilmemektedir.',
  vurgu_tipi: 'uyari',
};

const YEREL_UYARI_ANAHTARI = 'afyon_sistem_uyari_bandi';

function yerelAyarOku(): SistemUyariBandiAyari {
  try {
    const ham = localStorage.getItem(YEREL_UYARI_ANAHTARI);
    if (ham) {
      return { ...VARSAYILAN_UYARI_BANDI, ...JSON.parse(ham) };
    }
  } catch {}
  return VARSAYILAN_UYARI_BANDI;
}

export function useCanliSistemUyariBandi() {
  const [ayar, setAyar] = useState<SistemUyariBandiAyari>(() => yerelAyarOku());
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    let aktif = true;
    const docRef = doc(firebaseVeritabani, 'genel_ayarlar', 'sistem_uyari_bandi');

    const abonelikDurdur = onSnapshot(
      docRef,
      (snap) => {
        if (!aktif) return;
        if (snap.exists()) {
          const veri = snap.data();
          const birlesik: SistemUyariBandiAyari = {
            id: snap.id,
            aktif_mi: typeof veri.aktif_mi === 'boolean' ? veri.aktif_mi : VARSAYILAN_UYARI_BANDI.aktif_mi,
            metin: typeof veri.metin === 'string' && veri.metin ? veri.metin : VARSAYILAN_UYARI_BANDI.metin,
            vurgu_tipi: ['uyari', 'bilgi', 'acil'].includes(veri.vurgu_tipi) ? veri.vurgu_tipi : 'uyari',
            guncellenme_tarihi: veri.guncellenme_tarihi || new Date().toISOString(),
          };
          setAyar(birlesik);
          try {
            localStorage.setItem(YEREL_UYARI_ANAHTARI, JSON.stringify(birlesik));
          } catch {}
        } else {
          setAyar(VARSAYILAN_UYARI_BANDI);
        }
        setYukleniyor(false);
      },
      (hata) => {
        console.warn('Sistem uyarı bandı canlı dinleme hatası:', hata);
        firestoreYetkiHatasiBildir(hata, IslemTipi.GET, 'genel_ayarlar/sistem_uyari_bandi');
        if (aktif) setYukleniyor(false);
      }
    );

    return () => {
      aktif = false;
      abonelikDurdur();
    };
  }, []);

  const ayariKaydet = async (yeniVeri: Partial<SistemUyariBandiAyari>): Promise<boolean> => {
    const docRef = doc(firebaseVeritabani, 'genel_ayarlar', 'sistem_uyari_bandi');
    const guncelPaket = {
      aktif_mi: yeniVeri.aktif_mi ?? ayar.aktif_mi,
      metin: (yeniVeri.metin ?? ayar.metin).trim() || VARSAYILAN_UYARI_BANDI.metin,
      vurgu_tipi: yeniVeri.vurgu_tipi ?? ayar.vurgu_tipi,
      guncellenme_tarihi: new Date().toISOString(),
    };

    setAyar((onceki) => ({ ...onceki, ...guncelPaket }));
    try {
      localStorage.setItem(YEREL_UYARI_ANAHTARI, JSON.stringify(guncelPaket));
    } catch {}

    try {
      await setDoc(docRef, guncelPaket, { merge: true });
      return true;
    } catch (hata) {
      console.error('Sistem uyarı bandı kaydetme hatası:', hata);
      firestoreYetkiHatasiBildir(hata, IslemTipi.WRITE, 'genel_ayarlar/sistem_uyari_bandi');
      return false;
    }
  };

  return {
    ayar,
    yukleniyor,
    ayariKaydet,
  };
}
