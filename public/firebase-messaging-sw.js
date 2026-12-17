/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/11.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.0.0/firebase-messaging-compat.js');

// Afyon Ev Lezzetleri — Firebase Cloud Messaging (FCM) Arka Plan Bildirim Servisi
const firebaseConfig = {
  apiKey: "AIzaSyA51ZkBX48fqkZMVeFzojgDIOXkgdVZRW0",
  authDomain: "afyon-ev-lezzetleri-54dfc.firebaseapp.com",
  projectId: "afyon-ev-lezzetleri-54dfc",
  storageBucket: "afyon-ev-lezzetleri-54dfc.firebasestorage.app",
  messagingSenderId: "110249498303",
  appId: "1:110249498303:web:5d3f8e5a99397d4daf980a"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const baslik = payload.notification?.title || payload.data?.title || '🚨 Yeni Sipariş / Kritik Bildirim';
  const detay = payload.notification?.body || payload.data?.body || 'Afyon Ev Lezzetleri yeni sipariş veya işlem bildirimi.';

  const bildirimSecenekleri = {
    body: detay,
    icon: '/favicon.png',
    badge: '/favicon.png',
    vibrate: [400, 150, 400, 150, 600],
    tag: payload.data?.siparis_id || ('afyon-' + Date.now()),
    renotify: true,
    requireInteraction: true,
    silent: false,
    data: {
      url: payload.data?.url || '/',
      ...(payload.data || {})
    }
  };

  return Promise.all([
    self.registration.showNotification(baslik, bildirimSecenekleri),
    // Açık pencerelere (tab/window) bildirim gönder ki sesli alarm çalabilsin
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      clients.forEach((client) => {
        client.postMessage({
          type: 'YENI_FCM_BILDIRIMI',
          baslik,
          detay,
          veri: payload.data
        });
      });
    })
  ]);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const hedefUrl = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(hedefUrl);
      }
    })
  );
});
