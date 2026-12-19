import { initializeApp, getApps, getApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';
import { mariaDbFcmTokenKaydet } from './MariaDbServisi';
import {
  masaustuBildirimGonder,
  patronZilSesiCal,
} from '@/src/MalzemeCekmeceleri/PatronBildirimServisi';

// Firebase Cloud Messaging (FCM) Yapılandırma Bilgileri
const FCM_AYARLARI = {
  apiKey: 'AIzaSyA51ZkBX48fqkZMVeFzojgDIOXkgdVZRW0',
  authDomain: 'afyon-ev-lezzetleri-54dfc.firebaseapp.com',
  projectId: 'afyon-ev-lezzetleri-54dfc',
  storageBucket: 'afyon-ev-lezzetleri-54dfc.firebasestorage.app',
  messagingSenderId: '110249498303',
  appId: '1:110249498303:web:5d3f8e5a99397d4daf980a',
};

export const FCM_VAPID_ANAHTARI =
  'BBqRZpgpMude63aOxOUOBOIQX0HDpmEau4vmGeirFT7pHjZ9GQmXWKAZ8uFpM1sRuAL2CfU1keXV8lu6hKjuNiU';

const MUTFAK_ROLLERI = new Set(['mutfak', 'ev_mutfagi', 'ticari_restoran', 'asci']);
const SUBE_ROLLERI = new Set(['sube', 'gel_al', 'sube_muduru', 'sube_admin', 'sube_yetkilisi']);
const KURYE_VE_YONETIM_ROLLERI = new Set(['kurye', 'super_admin', 'admin', 'yonetici', 'patron']);

let fcmUygulamasi: any = null;
let fcmMesajlasma: any = null;
let onPlanDinleyiciAktif = false;
let sonKayitImzasi = '';

function fcmUygulamasiniAl() {
  if (fcmUygulamasi) return fcmUygulamasi;
  const mevcutUygulamalar = getApps();
  fcmUygulamasi = mevcutUygulamalar.length > 0 ? getApp() : initializeApp(FCM_AYARLARI);
  return fcmUygulamasi;
}

export function kendiAlanAdimizMi(): boolean {
  if (typeof window === 'undefined') return false;
  const alanAdi = window.location.hostname.toLowerCase();
  return (
    alanAdi.includes('afyonevlezzetleri.com.tr') ||
    alanAdi.includes('pazarafyon.com.tr') ||
    alanAdi === 'localhost' ||
    alanAdi === '127.0.0.1' ||
    alanAdi === 'appassets.androidplatform.net' ||
    alanAdi.endsWith('.run.app') ||
    alanAdi.endsWith('.aistudio.build') ||
    alanAdi.endsWith('.vercel.app')
  );
}

export interface FcmKullaniciBilgisi {
  id?: string;
  kimlik?: string;
  rol?: string;
  mutfak_id?: string;
  sube_id?: string;
  telefon?: string;
}

export function fcmHedefBilgisiniCoz(kullanici: FcmKullaniciBilgisi): {
  hedefTablo: 'mutfaklar' | 'gel_al_subeleri' | 'kullanicilar';
  hedefId: string;
} {
  const rol = String(kullanici.rol || '').trim().toLowerCase();
  const kullaniciId = String(kullanici.id || kullanici.kimlik || '').trim();
  const mutfakId = String(kullanici.mutfak_id || '').trim();
  const subeId = String(kullanici.sube_id || '').trim();

  if (MUTFAK_ROLLERI.has(rol)) {
    return { hedefTablo: 'mutfaklar', hedefId: mutfakId || kullaniciId };
  }
  if (SUBE_ROLLERI.has(rol)) {
    return { hedefTablo: 'gel_al_subeleri', hedefId: subeId || kullaniciId };
  }
  if (KURYE_VE_YONETIM_ROLLERI.has(rol)) {
    return { hedefTablo: 'kullanicilar', hedefId: kullaniciId };
  }
  if (mutfakId) {
    return { hedefTablo: 'mutfaklar', hedefId: mutfakId };
  }
  if (subeId) {
    return { hedefTablo: 'gel_al_subeleri', hedefId: subeId };
  }
  return { hedefTablo: 'kullanicilar', hedefId: kullaniciId };
}

/**
 * Mutfak, Şube, Kurye veya Admin giriş yaptığında bildirim izni ister,
 * FCM token'ı alır ve PHP API islem=fcm_token_kaydet ucuna kaydeder.
 */
export async function fcmIzinVeTokenKaydet(kullanici?: FcmKullaniciBilgisi | null): Promise<string | null> {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
    return null;
  }

  if (!kendiAlanAdimizMi()) {
    return null;
  }

  try {
    const destekleniyorMu = await isSupported().catch(() => false);
    if (!destekleniyorMu) {
      return null;
    }

    let izin = Notification.permission;
    if (izin === 'default') {
      izin = await Notification.requestPermission();
    }
    if (izin !== 'granted') {
      return null;
    }

    const swKayit = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/firebase-cloud-messaging-push-scope',
    });

    const app = fcmUygulamasiniAl();
    const messaging = fcmMesajlasma || (fcmMesajlasma = getMessaging(app));

    const token = await getToken(messaging, {
      vapidKey: FCM_VAPID_ANAHTARI,
      serviceWorkerRegistration: swKayit,
    });

    if (!token) return null;

    // Kullanıcı rolüne göre hedef tablo ve ID tespiti
    if (kullanici) {
      const { hedefTablo, hedefId } = fcmHedefBilgisiniCoz(kullanici);
      const imza = `${hedefTablo}:${hedefId}:${token}`;

      if (hedefId && sonKayitImzasi !== imza) {
        const kaydedildi = await mariaDbFcmTokenKaydet({
          koleksiyon: hedefTablo,
          hedef_tablo: hedefTablo,
          hedef_id: hedefId,
          fcm_token: token,
        }).catch(() => false);

        if (kaydedildi) {
          sonKayitImzasi = imza;
        }
      }
    }

    try {
      localStorage.setItem('afyon_aktif_fcm_token', token);
    } catch {}

    return token;
  } catch (hata) {
    console.warn('FCM izin ve token alma uyarısı:', hata);
    return null;
  }
}

/**
 * Uygulama açıkken (ön planda veya arka planda) gelen FCM push bildirimlerini
 * yakalar ve yüksek öncelikli sesli alarmı (patronZilSesiCal) tetikler.
 */
export function fcmOnPlanDinleyicisiniBaslat(): () => void {
  if (typeof window === 'undefined' || onPlanDinleyiciAktif) {
    return () => {};
  }
  onPlanDinleyiciAktif = true;
  let iptal = false;
  let aboneliktenCik = () => {};

  const uyariTetikle = (baslik: string, detay: string, veri?: Record<string, any>, bildirimGoster = false) => {
    patronZilSesiCal(baslik, detay);
    if (bildirimGoster) {
      const etiket = veri?.bildirim_id
        ? String(veri.bildirim_id)
        : veri?.siparis_id
        ? `siparis-${String(veri.siparis_id)}`
        : undefined;
      masaustuBildirimGonder(baslik, detay, etiket);
    }
    window.dispatchEvent(
      new CustomEvent('afyon_fcm_bildirim_geldi', {
        detail: { baslik, detay, veri },
      })
    );
  };

  // 1. Service Worker'dan gelen arka plan FCM mesajlarını dinle
  const servisIscisiMesajDinleyici = (event: MessageEvent) => {
    if (event.data && event.data.type === 'YENI_FCM_BILDIRIMI') {
      const baslik = event.data.baslik || '🚨 Yeni Sipariş / Bildirim';
      const detay = event.data.detay || '';
      uyariTetikle(baslik, detay, event.data.veri, false);
    }
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', servisIscisiMesajDinleyici);
  }

  // 2. Firebase Messaging ön plan onMessage dinleyicisi
  isSupported()
    .then((destekleniyor) => {
      if (!destekleniyor || iptal) return;
      const app = fcmUygulamasiniAl();
      const messaging = fcmMesajlasma || (fcmMesajlasma = getMessaging(app));

      aboneliktenCik = onMessage(messaging, (payload) => {
        const baslik = payload.notification?.title || payload.data?.title || '🚨 Yeni Sipariş / Bildirim';
        const detay = payload.notification?.body || payload.data?.body || '';
        uyariTetikle(baslik, detay, payload.data, true);
      });
    })
    .catch(() => {});

  return () => {
    iptal = true;
    onPlanDinleyiciAktif = false;
    aboneliktenCik();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.removeEventListener('message', servisIscisiMesajDinleyici);
    }
  };
}
