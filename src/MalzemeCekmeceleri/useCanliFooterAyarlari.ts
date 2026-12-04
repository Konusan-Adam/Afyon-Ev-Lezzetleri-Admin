import { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { firebaseVeritabani } from '@/src/veritabani/FirebaseIstemcisi';
import { firestoreYetkiHatasiBildir, IslemTipi } from '@/src/veritabani/FirebaseHataYoneticisi';
import {
  FooterAyar,
  VARSAYILAN_FOOTER_AYARI,
  footerAyarBirlestir,
  footerAyariniGetir,
  footerAyariniKaydet,
} from '@/src/VitrinOdasi/MasaustuAltBilgi/footerVeritabani';

const FOOTER_BELGE_YOLU = 'genel_ayarlar/footer_ayarlari';

function tanimsizlariTemizle(deger: unknown): unknown {
  if (deger === null || typeof deger !== 'object') return deger;
  if (Array.isArray(deger)) return deger.map(tanimsizlariTemizle);
  const sonuc: Record<string, unknown> = {};
  for (const anahtar of Object.keys(deger as Record<string, unknown>)) {
    const icerik = (deger as Record<string, unknown>)[anahtar];
    if (icerik !== undefined) {
      sonuc[anahtar] = tanimsizlariTemizle(icerik);
    }
  }
  return sonuc;
}

export function useCanliFooterAyarlari() {
  const [ayar, setAyar] = useState<FooterAyar>(() => footerAyariniGetir());
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [firestoreBagli, setFirestoreBagli] = useState<boolean>(false);

  useEffect(() => {
    let aktif = true;
    const docRef = doc(firebaseVeritabani, 'genel_ayarlar', 'footer_ayarlari');

    const abonelikDurdur = onSnapshot(
      docRef,
      (snap) => {
        if (!aktif) return;
        setFirestoreBagli(true);
        if (snap.exists()) {
          const birlesik = footerAyarBirlestir(snap.data() as Partial<FooterAyar>);
          setAyar(birlesik);
          footerAyariniKaydet(birlesik);
        } else {
          const baslangic = footerAyarBirlestir(VARSAYILAN_FOOTER_AYARI);
          setAyar(baslangic);
        }
        setYukleniyor(false);
      },
      (hata) => {
        console.warn('Footer ayarları canlı dinleme hatası:', hata);
        firestoreYetkiHatasiBildir(hata, IslemTipi.GET, FOOTER_BELGE_YOLU);
        if (aktif) setYukleniyor(false);
      }
    );

    const yerelDinleyici = (e: Event) => {
      const ozel = e as CustomEvent<FooterAyar>;
      if (ozel.detail && aktif) {
        setAyar(footerAyarBirlestir(ozel.detail));
      }
    };

    window.addEventListener('afyon_footer_guncellendi', yerelDinleyici);

    return () => {
      aktif = false;
      abonelikDurdur();
      window.removeEventListener('afyon_footer_guncellendi', yerelDinleyici);
    };
  }, []);

  const footerAyariniFirestoreKaydet = async (yeniAyar: FooterAyar): Promise<boolean> => {
    const docRef = doc(firebaseVeritabani, 'genel_ayarlar', 'footer_ayarlari');
    const guncelPaket = footerAyarBirlestir({
      ...yeniAyar,
      guncellenme_tarihi: new Date().toISOString(),
    });
    const temizPaket = tanimsizlariTemizle(guncelPaket) as Record<string, unknown>;

    setAyar(guncelPaket);
    footerAyariniKaydet(guncelPaket);

    try {
      await setDoc(docRef, temizPaket, { merge: true });
      return true;
    } catch (hata) {
      console.error('Footer ayarları Firestore kaydetme hatası:', hata);
      firestoreYetkiHatasiBildir(hata, IslemTipi.WRITE, FOOTER_BELGE_YOLU);
      return false;
    }
  };

  return {
    ayar,
    yukleniyor,
    firestoreBagli,
    footerAyariniFirestoreKaydet,
  };
}
