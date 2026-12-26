import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { geriTusuKorumasiniBaslat } from './MalzemeCekmeceleri/GeriTusuKorumasi';
import { arkaPlanCanliTutucuBaslat } from './MalzemeCekmeceleri/ArkaPlanCanliTutucu';
import { HataSiniri } from './VitrinOdasi/Bilesenler/HataSiniri';
import { fcmOnPlanDinleyicisiniBaslat } from './veritabani/FcmBildirimServisi';
import { kureselHataDinleyicisiniBaslat } from './MalzemeCekmeceleri/HataSalteri/hataBildirimServisi';

// Service Worker kaydı (Arka plan masaüstü sesli bildirimler ve PWA için)
if (typeof window !== 'undefined') {
  kureselHataDinleyicisiniBaslat();
  geriTusuKorumasiniBaslat();
  arkaPlanCanliTutucuBaslat();
  fcmOnPlanDinleyicisiniBaslat();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Service Worker kayıt uyarısı:', err);
      });
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HataSiniri>
      <App />
    </HataSiniri>
  </StrictMode>
);
