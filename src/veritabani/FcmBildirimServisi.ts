import { initializeApp, getApps, getApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';
import { mariaDbFcmTokenKaydet } from './MariaDbServisi';
import { patronZilSesiCal } from '@/src/MalzemeCekmeceleri/PatronBildirimServisi';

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

let fcmUygulamasi: any = null;
let fcmMesajlasma: any = null;
let onPlanDinleyiciAktif = false;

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
      const rol = String(kullanici.rol || '').toLowerCase();
      let hedefTablo = 'kullanicilar';
      let hedefId = String(kullanici.id || kullanici.kimlik || '');

      if (rol === 'mutfak' || kullanici.mutfak_id) {
        hedefTablo = 'mutfaklar';
        hedefId = String(kullanici.mutfak_id || kullanici.id || kullanici.kimlik || '');
      } else if (rol === 'sube' || rol === 'gel_al' || kullanici.sube_id) {
        hedefTablo = 'gel_al_subeleri';
        hedefId = String(kullanici.sube_id || kullanici.id || kullanici.kimlik || '');
      } else {
        hedefTablo = 'kullanicilar';
      }

      if (hedefId) {
        await mariaDbFcmTokenKaydet({
          koleksiyon: hedefTablo as 'gel_al_subeleri' | 'kullanicilar' | 'mutfaklar',
          hedef_tablo: hedefTablo as 'gel_al_subeleri' | 'kullanicilar' | 'mutfaklar',
          hedef_id: hedefId,
          fcm_token: token,
        }).catch(() => {});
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

  let aboneliktenCik = () => {};

  // 1. Service Worker'dan gelen mesajları dinle
  const servisIscisiMesajDinleyici = (event: MessageEvent) => {
    if (event.data && event.data.type === 'YENI_FCM_BILDIRIMI') {
      const baslik = event.data.baslik || '🚨 Yeni Sipariş / Bildirim';
      const detay = event.data.detay || '';
      patronZilSesiCal();

      window.dispatchEvent(
        new CustomEvent('afyon_fcm_bildirim_geldi', {
          detail: { baslik, detay, veri: event.data.veri },
        })
      );
    }
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', servisIscisiMesajDinleyici);
  }

  // 2. Firebase Messaging onMessage dinleyicisi
  isSupported()
    .then((destekleniyor) => {
      if (!destekleniyor) return;
      const app = fcmUygulamasiniAl();
      const messaging = fcmMesajlasma || (fcmMesajlasma = getMessaging(app));

      aboneliktenCik = onMessage(messaging, (payload) => {
        const baslik = payload.notification?.title || payload.data?.title || '🚨 Yeni Sipariş / Bildirim';
        const detay = payload.notification?.body || payload.data?.body || '';

        patronZilSesiCal();

        if (Notification.permission === 'granted') {
          try {
            new Notification(baslik, {
              body: detay,
              icon: '/favicon.png',
              badge: '/favicon.png',
            });
          } catch {}
        }

        window.dispatchEvent(
          new CustomEvent('afyon_fcm_bildirim_geldi', {
            detail: { baslik, detay, veri: payload.data },
          })
        );
      });
    })
    .catch(() => {});

  return () => {
    onPlanDinleyiciAktif = false;
    aboneliktenCik();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.removeEventListener('message', servisIscisiMesajDinleyici);
    }
  };
}
