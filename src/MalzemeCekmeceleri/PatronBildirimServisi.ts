import { useState, useEffect, useRef } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { 
  belgeKaydet, 
  belgeSil, 
  koleksiyonuCanliDinle 
} from '@/src/veritabani/FirebaseKoleksiyonServisi';

export type PatronBildirimTuru = 
  | 'yeni_musteri'
  | 'yeni_mutfak'
  | 'mutfak_afis_talebi'
  | 'yeni_kurye'
  | 'yeni_yemek'
  | 'iade_talebi'
  | 'hakedis_talebi'
  | 'yeni_siparis'
  | 'kacirilan_siparis'
  | 'eksik_belge'
  | 'siparis_durumu'
  | 'genel';

export interface PatronBildirimi {
  id: string;
  tur: PatronBildirimTuru;
  baslik: string;
  detay: string;
  tarihSaat: string;
  okundu_mu: boolean;
  ilgiliKimlik?: string;
  hedefSekme?: string;
  subeId?: string;
}

const YEREL_PATRON_BILDIRIMLERI_KEY = 'afyon_patron_canli_bildirimler_v1';
const SON_BILDIRIM_BUDAMA_KEY = 'afyon_son_bildirim_budama_ms';
const BILDIRIM_BUDAMA_BEKLEME_MS = 60 * 60 * 1000;
const MAKS_CANLI_BILDIRIM = 30;
let bildirimBudamaCalisiyor = false;

function eskiBildirimleriOtomatikBudamaYap(siraliBildirimler: PatronBildirimi[]): void {
  if (!canliFirebaseAktifMi() || bildirimBudamaCalisiyor) return;
  if (siraliBildirimler.length <= MAKS_CANLI_BILDIRIM) return;

  try {
    const sonBudama = Number(localStorage.getItem(SON_BILDIRIM_BUDAMA_KEY) || 0);
    if (Date.now() - sonBudama < BILDIRIM_BUDAMA_BEKLEME_MS) return;
    localStorage.setItem(SON_BILDIRIM_BUDAMA_KEY, String(Date.now()));
  } catch {}

  const fazlaliklar = siraliBildirimler
    .slice(MAKS_CANLI_BILDIRIM)
    .filter((b, indeks) => b?.id && (b.okundu_mu || indeks >= 15))
    .slice(0, 25);

  if (fazlaliklar.length === 0) return;

  bildirimBudamaCalisiyor = true;
  Promise.allSettled(fazlaliklar.map((b) => belgeSil('patron_bildirimleri', b.id)))
    .catch(() => {})
    .finally(() => {
      bildirimBudamaCalisiyor = false;
    });
}

import { sesMotorunuUyandir } from './Android/ZilSesiOynatici';

export const sesMotorunuBaslat = () => {
  sesMotorunuUyandir();
};

import { aktifZilSesiniCal } from './Android/AndroidKopruServisi';

// 🔔 Çift Tonlu Canlı Kasa / Bildirim Zili (Seçilen Melodi / Özel Ses)
export const patronZilSesiCal = (baslik?: string, detay?: string) => {
  if (typeof window === 'undefined') return;
  try {
    sesMotorunuBaslat();
    const arkaPlanda = typeof document !== 'undefined' && Boolean(document.hidden);
    aktifZilSesiniCal(baslik, detay, arkaPlanda);
  } catch (err) {
    console.warn('Patron bildirim zil sesi uyarısı:', err);
  }
};

/**
 * Masaüstü & İşletim Sistemi Bildirim İzni İsteme Fonksiyonu
 */
export const masaustuBildirimIzniIste = async (): Promise<boolean> => {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  try {
    sesMotorunuBaslat();
    if (Notification.permission === 'granted') return true;
    if (Notification.permission !== 'denied') {
      const izin = await Notification.requestPermission();
      return izin === 'granted';
    }
  } catch {}
  return false;
};

/**
 * Masaüstüne & Arka Plana Sesli Bildirim Kartı Gönderir
 * (Sekme arkadayken veya simge durumundayken Windows/Mac bildirim sesiyle çalar)
 */
export const masaustuBildirimGonder = (baslik: string, detay: string) => {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'BILDIRIM_GOSTER',
        baslik,
        detay,
        icon: '/favicon.png',
        tag: 'afyon-patron-' + Date.now(),
      });
      return;
    }

    const bildirim = new Notification(baslik, {
      body: detay,
      icon: '/favicon.png',
      tag: 'afyon-patron-' + Date.now(),
    });
    bildirim.onclick = () => {
      window.focus();
      bildirim.close();
    };
  } catch (hata) {
    console.warn('Masaüstü bildirim gönderme uyarısı:', hata);
  }
};

export const patronBildirimleriniGetir = (): PatronBildirimi[] => {
  try {
    const kayitli = localStorage.getItem(YEREL_PATRON_BILDIRIMLERI_KEY);
    if (kayitli) {
      return JSON.parse(kayitli);
    }
  } catch {}
  
  return [];
};

export const patronBildirimiEkle = (
  tur: PatronBildirimTuru,
  baslik: string,
  detay: string,
  ilgiliKimlik?: string,
  ekBilgi?: { hedefSekme?: string; subeId?: string }
): PatronBildirimi => {
  console.log('[Bildirim]: Ekleme yapılıyor', tur, baslik);
  const yeniBildirim: PatronBildirimi = {
    id: 'bildirim_' + Date.now().toString() + '_' + Math.random().toString(36).substring(2, 6),
    tur,
    baslik,
    detay,
    tarihSaat: new Date().toLocaleString('tr-TR'),
    okundu_mu: false,
    ilgiliKimlik,
    ...(ekBilgi?.hedefSekme ? { hedefSekme: ekBilgi.hedefSekme } : {}),
    ...(ekBilgi?.subeId ? { subeId: ekBilgi.subeId } : {}),
  };

  try {
    const mevcut = patronBildirimleriniGetir();
    mevcut.unshift(yeniBildirim);
    if (mevcut.length > 100) mevcut.pop();
    localStorage.setItem(YEREL_PATRON_BILDIRIMLERI_KEY, JSON.stringify(mevcut));

    // Canlı Firebase'e anında kaydet
    if (canliFirebaseAktifMi()) {
      belgeKaydet('patron_bildirimleri', yeniBildirim.id, yeniBildirim).catch(err => {
        console.warn('Firebase patron bildirim kayıt uyarısı:', err);
      });
    }

    // Sesli zil çal
    patronZilSesiCal(baslik, detay);

    // Masaüstü / Arka plana sesli işletim sistemi bildirimi fırlat
    masaustuBildirimGonder(baslik, detay);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('afyon_patron_yeni_bildirim', { detail: yeniBildirim }));
    }
  } catch (e) {
    console.error('Patron bildirimi kaydedilemedi:', e);
  }

  return yeniBildirim;
};

export const patronBildirimleriniOkunduIsaretle = (): void => {
  try {
    const mevcut = patronBildirimleriniGetir();
    const okunmamislar = mevcut.filter((b) => !b.okundu_mu);
    const guncel = mevcut.map((b) => ({ ...b, okundu_mu: true }));
    localStorage.setItem(YEREL_PATRON_BILDIRIMLERI_KEY, JSON.stringify(guncel));
    
    if (canliFirebaseAktifMi() && okunmamislar.length > 0) {
      okunmamislar.slice(0, 30).forEach((b) => {
        belgeKaydet('patron_bildirimleri', b.id, { okundu_mu: true }).catch(() => {});
      });
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('afyon_patron_yeni_bildirim', { detail: null }));
    }
  } catch {}
};

export const tekPatronBildirimiOkunduIsaretle = (id: string): void => {
  try {
    const mevcut = patronBildirimleriniGetir();
    const guncel = mevcut.map(b => (b.id === id ? { ...b, okundu_mu: true } : b));
    localStorage.setItem(YEREL_PATRON_BILDIRIMLERI_KEY, JSON.stringify(guncel));

    if (canliFirebaseAktifMi()) {
      belgeKaydet('patron_bildirimleri', id, { okundu_mu: true }).catch(() => {});
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('afyon_patron_yeni_bildirim', { detail: null }));
    }
  } catch {}
};

export const patronBildirimiSil = (id: string): void => {
  try {
    const mevcut = patronBildirimleriniGetir();
    const guncel = mevcut.filter(b => b.id !== id);
    localStorage.setItem(YEREL_PATRON_BILDIRIMLERI_KEY, JSON.stringify(guncel));

    if (canliFirebaseAktifMi()) {
      belgeSil('patron_bildirimleri', id).catch(() => {});
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('afyon_patron_yeni_bildirim', { detail: null }));
    }
  } catch {}
};

// Canlı Patron Bildirimlerini Dinleyen React Hook'u
export function usePatronBildirimleri() {
  const [bildirimler, setBildirimler] = useState<PatronBildirimi[]>(patronBildirimleriniGetir());
  const bilinenIdlerRef = useRef<Set<string>>(new Set(patronBildirimleriniGetir().map(b => b.id)));
  const ilkYuklemeBittiRef = useRef<boolean>(false);

  useEffect(() => {
    let aktif = true;

    // 1. Canlı Firebase dinle
    let abonelikDurdur = () => {};
    if (canliFirebaseAktifMi()) {
      abonelikDurdur = koleksiyonuCanliDinle<PatronBildirimi>(
        'patron_bildirimleri',
        (fbBildirimler) => {
          if (!aktif) return;
          if (fbBildirimler && Array.isArray(fbBildirimler)) {
            const sirali = [...fbBildirimler].sort((a, b) => (b.id > a.id ? 1 : -1));

            // İlk yükleme sonrası gelen GERÇEK YENİ bildirim varsa zil çal ve masaüstüne bildir
            if (ilkYuklemeBittiRef.current) {
              const yeniOlanlar = sirali.filter(b => !bilinenIdlerRef.current.has(b.id) && !b.okundu_mu);
              if (yeniOlanlar.length > 0) {
                const enSon = yeniOlanlar[0];
                patronZilSesiCal(enSon?.baslik, enSon?.detay);
                if (enSon) {
                  masaustuBildirimGonder(enSon.baslik, enSon.detay);
                }
              }
            } else {
              ilkYuklemeBittiRef.current = true;
            }

            sirali.forEach(b => bilinenIdlerRef.current.add(b.id));
            const tutulacak = sirali.slice(0, 50);
            setBildirimler(tutulacak);
            try {
              localStorage.setItem(YEREL_PATRON_BILDIRIMLERI_KEY, JSON.stringify(tutulacak));
            } catch {}
            eskiBildirimleriOtomatikBudamaYap(sirali);
          } else {
            ilkYuklemeBittiRef.current = true;
          }
        },
        () => {
          ilkYuklemeBittiRef.current = true;
        }
      );
    } else {
      ilkYuklemeBittiRef.current = true;
    }

    // 2. Global pencere içi olayı dinle
    const yerelGuncelle = () => {
      const guncel = patronBildirimleriniGetir();
      setBildirimler(guncel);
    };
    window.addEventListener('afyon_patron_yeni_bildirim', yerelGuncelle);

    return () => {
      aktif = false;
      abonelikDurdur();
      window.removeEventListener('afyon_patron_yeni_bildirim', yerelGuncelle);
    };
  }, []);

  const okunmamisSayisi = bildirimler.filter(b => !b.okundu_mu).length;

  return {
    bildirimler,
    okunmamisSayisi,
    okunduIsaretle: patronBildirimleriniOkunduIsaretle,
    tekOkunduIsaretle: tekPatronBildirimiOkunduIsaretle,
    bildirimSil: patronBildirimiSil,
    zilSesiCal: patronZilSesiCal
  };
}
