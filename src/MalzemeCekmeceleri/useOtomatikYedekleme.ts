import { useEffect, useRef } from 'react';
import {
  bulutYedeklemeAyarlariniGetir,
  bulutaYedekGonder,
  yedeklemeAyarlariniGetir,
  YedeklemeAyarlari,
} from './yedeklemeServisi';

const KILIT_ANAHTARI = 'afyon_otomatik_yedek_kilit_ms';
const KILIT_SURESI_MS = 2 * 60 * 1000;
const KONTROL_ARALIGI_MS = 5 * 60 * 1000;

function periyotMsGetir(periyot?: YedeklemeAyarlari['otomatikPeriyot']): number {
  if (periyot === 'saatlik') return 60 * 60 * 1000;
  if (periyot === 'haftalik') return 7 * 24 * 60 * 60 * 1000;
  return 24 * 60 * 60 * 1000;
}

export function useOtomatikYedekleme(aktifMi = true): void {
  const calisiyorRef = useRef(false);

  useEffect(() => {
    if (!aktifMi || typeof window === 'undefined') return;
    let durduruldu = false;

    const yedekKontrolVeCalistir = async () => {
      if (durduruldu || calisiyorRef.current) return;

      const ayarlar = await bulutYedeklemeAyarlariniGetir().catch(() => yedeklemeAyarlariniGetir());
      if (durduruldu || !ayarlar.otomatikYedekleme) return;

      const temizUrl = String(ayarlar.hedefUrl || '').trim();
      if (!temizUrl.startsWith('https://')) return;

      const simdi = Date.now();
      const sonDamga = Number(ayarlar.sonYedeklemeZamaniDamgasi || 0);
      const gerekliAralik = periyotMsGetir(ayarlar.otomatikPeriyot);
      if (sonDamga > 0 && simdi - sonDamga < gerekliAralik) return;

      try {
        const kilitDamga = Number(localStorage.getItem(KILIT_ANAHTARI) || 0);
        if (kilitDamga > 0 && simdi - kilitDamga < KILIT_SURESI_MS) return;
        localStorage.setItem(KILIT_ANAHTARI, String(simdi));
      } catch {
        // Depolama kilidi okunamazsa devam et
      }

      calisiyorRef.current = true;
      try {
        await bulutaYedekGonder(temizUrl, ayarlar.apiKey);
      } catch {
        // Sessiz arka plan denemesi; bir sonraki döngüde tekrar dener
      } finally {
        calisiyorRef.current = false;
        try {
          localStorage.removeItem(KILIT_ANAHTARI);
        } catch {}
      }
    };

    const ilkZamanlayici = window.setTimeout(() => {
      void yedekKontrolVeCalistir();
    }, 8000);

    const aralikZamanlayici = window.setInterval(() => {
      void yedekKontrolVeCalistir();
    }, KONTROL_ARALIGI_MS);

    const ayarDegistiDinleyici = () => {
      void yedekKontrolVeCalistir();
    };
    window.addEventListener('afyon_yedekleme_ayarlari_guncellendi', ayarDegistiDinleyici);

    return () => {
      durduruldu = true;
      window.clearTimeout(ilkZamanlayici);
      window.clearInterval(aralikZamanlayici);
      window.removeEventListener('afyon_yedekleme_ayarlari_guncellendi', ayarDegistiDinleyici);
    };
  }, [aktifMi]);
}
