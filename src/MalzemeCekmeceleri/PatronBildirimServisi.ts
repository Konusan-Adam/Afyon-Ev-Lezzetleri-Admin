import { useState, useEffect } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import { 
  belgeKaydet, 
  belgeSil, 
  koleksiyonuCanliDinle 
} from '@/src/veritabani/VeritabaniServisi';
import {
  alarmKimliginiKaydet,
  alarmKimlikleriniTopluKaydet,
} from './Bildirim/kaliciBildirimHafizasi';
import { turkiyeTarihSaatBicimlendir } from '@/src/MalzemeCekmeceleri/Yardimcilar/turkiyeTarihYardimcisi';

export type PatronBildirimTuru = 
  | 'yeni_musteri'
  | 'yeni_mutfak'
  | 'yeni_is_ortagi_basvurusu'
  | 'yeni_mutfak_kuponu'
  | 'mutfak_afis_talebi'
  | 'yeni_kurye'
  | 'yeni_yemek'
  | 'iade_talebi'
  | 'hakedis_talebi'
  | 'yeni_siparis'
  | 'toplu_ihale'
  | 'toplu_siparis'
  | 'kacirilan_siparis'
  | 'eksik_belge'
  | 'siparis_durumu'
  | 'yeni_degerlendirme'
  | 'sistem_hatasi'
  | 'genel';

export interface PatronBildirimi {
  id: string;
  tur: PatronBildirimTuru;
  baslik: string;
  detay: string;
  tarihSaat: string;
  olusturma_tarihi?: string;
  okundu_mu: boolean;
  ilgiliKimlik?: string;
  talep_kodu?: string;
  hedefSekme?: string;
  subeId?: string;
}

function bildirimZamanMetniOlustur(ham: Record<string, any>): string {
  const iso = String(ham.olusturma_tarihi || ham.tarih || '').trim();
  if (iso) {
    return turkiyeTarihSaatBicimlendir(iso, undefined, iso);
  }
  const hazir = String(ham.tarihSaat || '').trim();
  if (hazir) return turkiyeTarihSaatBicimlendir(hazir, undefined, hazir);
  return turkiyeTarihSaatBicimlendir(new Date());
}

export function patronBildirimiNormalizeEt(ham: any): PatronBildirimi | null {
  if (!ham || typeof ham !== 'object') return null;
  const id = String(ham.id || '').trim();
  if (!id) return null;
  return {
    ...ham,
    id,
    tur: (ham.tur || 'genel') as PatronBildirimTuru,
    baslik: String(ham.baslik || 'Yeni Bildirim'),
    detay: String(ham.detay || ham.mesaj || ''),
    tarihSaat: bildirimZamanMetniOlustur(ham),
    okundu_mu: Boolean(ham.okundu_mu),
  };
}

const YEREL_PATRON_BILDIRIMLERI_KEY = 'afyon_patron_canli_bildirimler_v1';
const SON_BILDIRIM_BUDAMA_KEY = 'afyon_son_bildirim_budama_ms';
const BILDIRIM_BUDAMA_BEKLEME_MS = 60 * 60 * 1000;
const MAKS_CANLI_BILDIRIM = 30;
const TEKRAR_ENGEL_MS = 4000;
let bildirimBudamaCalisiyor = false;

// Birden fazla bileşende (YonetimPaneli + PatronBildirimKutusu) aynı anda açıldığında
// çift zil/çift bildirim oluşmasını engelleyen modül düzeyi hafıza
let ilkBildirimYuklemesiTamamlandi = false;
let sonCalinanImza = '';
let sonCalinanZamanMs = 0;
let sonBildirimImza = '';
let sonBildirimZamanMs = 0;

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
export const patronZilSesiCal = (baslik?: string, detay?: string, zorlaCal = false) => {
  if (typeof window === 'undefined') return;
  try {
    const imza = `${baslik || ''}|${detay || ''}`;
    const simdi = Date.now();
    if (!zorlaCal && imza === sonCalinanImza && simdi - sonCalinanZamanMs < TEKRAR_ENGEL_MS) {
      return;
    }
    sonCalinanImza = imza;
    sonCalinanZamanMs = simdi;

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
export const masaustuBildirimGonder = (baslik: string, detay: string, etiket?: string) => {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    const tag = etiket ? `afyon-patron-${etiket}` : `afyon-patron-${baslik}`;
    const imza = etiket ? `tag:${tag}` : `${baslik}|${detay}`;
    const simdi = Date.now();
    if (imza === sonBildirimImza && simdi - sonBildirimZamanMs < TEKRAR_ENGEL_MS) {
      return;
    }
    sonBildirimImza = imza;
    sonBildirimZamanMs = simdi;

    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'BILDIRIM_GOSTER',
        baslik,
        detay,
        icon: '/favicon.png',
        tag,
      });
      return;
    }

    const bildirim = new Notification(baslik, {
      body: detay,
      icon: '/favicon.png',
      tag,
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
      const dizi = JSON.parse(kayitli);
      if (Array.isArray(dizi)) {
        return dizi
          .map(patronBildirimiNormalizeEt)
          .filter((b): b is PatronBildirimi => Boolean(b));
      }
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
    tarihSaat: turkiyeTarihSaatBicimlendir(new Date()),
    okundu_mu: false,
    ilgiliKimlik,
    ...(ekBilgi?.hedefSekme ? { hedefSekme: ekBilgi.hedefSekme } : {}),
    ...(ekBilgi?.subeId ? { subeId: ekBilgi.subeId } : {}),
  };

  try {
    // Canlı dinleyicinin aynı bildirimi geri okuyup ikinci kez zil çalmasını engelle
    alarmKimliginiKaydet(`bildirim:${yeniBildirim.id}`);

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
    masaustuBildirimGonder(baslik, detay, yeniBildirim.id);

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
  const [bildirimler, setBildirimler] = useState<PatronBildirimi[]>(() => {
    const baslangic = patronBildirimleriniGetir();
    alarmKimlikleriniTopluKaydet(baslangic.filter((b) => b?.id).map((b) => `bildirim:${b.id}`));
    return baslangic;
  });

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
            const sirali = fbBildirimler
              .map(patronBildirimiNormalizeEt)
              .filter((b): b is PatronBildirimi => Boolean(b))
              .sort((a, b) => (b.id > a.id ? 1 : -1));

            // İlk yükleme sonrası gelen GERÇEK YENİ bildirim varsa tek sefer zil çal ve masaüstüne bildir
            if (ilkBildirimYuklemesiTamamlandi) {
              const yeniOlanlar: PatronBildirimi[] = [];
              for (const b of sirali) {
                if (!b?.id) continue;
                const yeniMi = alarmKimliginiKaydet(`bildirim:${b.id}`);
                if (yeniMi && !b.okundu_mu) {
                  yeniOlanlar.push(b);
                }
              }
              if (yeniOlanlar.length > 0) {
                const enSon = yeniOlanlar[0];
                patronZilSesiCal(enSon?.baslik, enSon?.detay);
                if (enSon) {
                  masaustuBildirimGonder(enSon.baslik, enSon.detay, enSon.id);
                }
              }
            } else {
              alarmKimlikleriniTopluKaydet(sirali.filter((b) => b?.id).map((b) => `bildirim:${b.id}`));
              ilkBildirimYuklemesiTamamlandi = true;
            }

            const tutulacak = sirali.slice(0, 50);
            setBildirimler(tutulacak);
            try {
              localStorage.setItem(YEREL_PATRON_BILDIRIMLERI_KEY, JSON.stringify(tutulacak));
            } catch {}
            eskiBildirimleriOtomatikBudamaYap(sirali);
          } else {
            ilkBildirimYuklemesiTamamlandi = true;
          }
        },
        () => {
          ilkBildirimYuklemesiTamamlandi = true;
        }
      );
    } else {
      ilkBildirimYuklemesiTamamlandi = true;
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
