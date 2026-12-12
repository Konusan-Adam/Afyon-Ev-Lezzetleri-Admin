import { useEffect, useRef } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { firebaseVeritabani, canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { apkSunucuAdresiniAl, yetkiliFetch } from '@/src/MalzemeCekmeceleri/Kimlik/yonetimOturumHafizasi';
import { istemciCihazBilgisiniAl, yonetimOturumKimligiAl } from './istemciCihazCozumle';
import { aramaGirdisiniCozumle, tiklananElemanEtiketiniCozumle } from './tiklamaHedefiCozumle';

interface YonetimTrafikIzleyiciParametreleri {
  sayfaBasligi: string;
  kullaniciEtiketi?: string;
}

const NABIZ_ARALIGI_MS = 60_000;
const ETKILESIM_PAKET_BEKLEME_MS = 6_500;

function tanimsizlariTemizle(obj: Record<string, unknown>): Record<string, unknown> {
  const temiz: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) temiz[k] = v;
  }
  return temiz;
}

export function useYonetimTrafikIzleyici({
  sayfaBasligi,
  kullaniciEtiketi,
}: YonetimTrafikIzleyiciParametreleri): void {
  const oturumIdRef = useRef<string>(yonetimOturumKimligiAl());
  const ilkGirisMsRef = useRef<number>(Date.now());
  const sayfaSayisiRef = useRef<number>(0);
  const istekSayisiRef = useRef<number>(0);
  const tiklamaSayisiRef = useRef<number>(0);
  const gezilenSayfalarRef = useRef<string[]>([]);
  const sonEtkilesimlerRef = useRef<string[]>([]);
  const bekleyenEtkilesimlerRef = useRef<string[]>([]);
  const sonEtkilesimMetniRef = useRef<string>('');
  const sonSayfaRef = useRef<string>('');
  const gercekIpRef = useRef<string>('İstemci');
  const guncelBilgiRef = useRef({ sayfaBasligi, kullaniciEtiketi });
  const paketZamanlayiciRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sonTiklamaZamaniRef = useRef<{ metin: string; ms: number }>({ metin: '', ms: 0 });
  const sonFirebaseYazmaMsRef = useRef<number>(0);

  guncelBilgiRef.current = { sayfaBasligi, kullaniciEtiketi };

  const olayiKaydetHafizada = (
    tip: 'giris' | 'sayfa' | 'tiklama' | 'arama' | 'cikis',
    hedefMetin: string,
    ozelSayfa?: string
  ) => {
    const simdi = Date.now();
    const sayfa = (ozelSayfa || guncelBilgiRef.current.sayfaBasligi || '/admin').replace(/\|/g, ' ').slice(0, 80);
    const temizHedef = hedefMetin.replace(/\|/g, ' ').slice(0, 90);
    const satir = `${simdi}|${tip}|${sayfa}|${temizHedef}`.slice(0, 210);

    sonEtkilesimMetniRef.current = temizHedef;
    sonEtkilesimlerRef.current = [...sonEtkilesimlerRef.current.slice(-24), satir];
    bekleyenEtkilesimlerRef.current = [...bekleyenEtkilesimlerRef.current.slice(-24), satir];
  };

  const bildirimiGonder = (
    olay: 'giris' | 'sayfa' | 'tiklama' | 'arama' | 'nabiz' | 'cikis',
    beaconKullan = false
  ) => {
    if (paketZamanlayiciRef.current) {
      clearTimeout(paketZamanlayiciRef.current);
      paketZamanlayiciRef.current = null;
    }

    const simdi = Date.now();
    const hedefSayfa = (guncelBilgiRef.current.sayfaBasligi || '/admin').slice(0, 160);
    const cihazBilgisi = istemciCihazBilgisiniAl();

    istekSayisiRef.current += 1;
    if (olay === 'giris' || olay === 'sayfa') {
      if (sonSayfaRef.current !== hedefSayfa) {
        sayfaSayisiRef.current += 1;
        sonSayfaRef.current = hedefSayfa;
        if (gezilenSayfalarRef.current[gezilenSayfalarRef.current.length - 1] !== hedefSayfa) {
          gezilenSayfalarRef.current = [...gezilenSayfalarRef.current.slice(-9), hedefSayfa];
        }
        olayiKaydetHafizada(olay, `${hedefSayfa} sayfasına geçildi`, hedefSayfa);
      }
    }
    if (olay === 'cikis') {
      olayiKaydetHafizada('cikis', 'Oturumdan çıkış yaptı / sekme kapandı', hedefSayfa);
    }
    if (gezilenSayfalarRef.current.length === 0) {
      gezilenSayfalarRef.current = [hedefSayfa];
      sayfaSayisiRef.current = 1;
      sonSayfaRef.current = hedefSayfa;
    }

    const gonderilecekEtkilesimler = bekleyenEtkilesimlerRef.current;
    bekleyenEtkilesimlerRef.current = [];

    const geldigiYer =
      typeof document !== 'undefined' && document.referrer
        ? document.referrer.slice(0, 180)
        : 'Doğrudan';

    const sunucuYuku = JSON.stringify({
      oturumId: oturumIdRef.current,
      kaynak: 'yonetim',
      olay,
      sayfa: hedefSayfa,
      geldigiYer,
      ekran: cihazBilgisi.ekran,
      dil: cihazBilgisi.dil,
      kullaniciEtiketi: guncelBilgiRef.current.kullaniciEtiketi?.slice(0, 100),
      sonEtkilesim: sonEtkilesimMetniRef.current || undefined,
      etkilesimler: gonderilecekEtkilesimler.length > 0 ? gonderilecekEtkilesimler : undefined,
      tiklamaSayisi: tiklamaSayisiRef.current,
    });

    const taban = apkSunucuAdresiniAl() || '';
    const sunucuUc = `${taban}/api/trafik/bildir`;

    if (beaconKullan && typeof navigator !== 'undefined' && navigator.sendBeacon) {
      try {
        navigator.sendBeacon(sunucuUc, new Blob([sunucuYuku], { type: 'text/plain' }));
      } catch {}
    } else {
      fetch(sunucuUc, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: sunucuYuku,
        keepalive: olay === 'cikis',
      }).catch(() => {});
    }

    const firebaseYazabilirMi =
      canliFirebaseAktifMi() &&
      (olay === 'giris' || olay === 'cikis' || simdi - sonFirebaseYazmaMsRef.current >= 30_000);

    if (firebaseYazabilirMi) {
      sonFirebaseYazmaMsRef.current = simdi;
      const belge = tanimsizlariTemizle({
        oturumId: oturumIdRef.current,
        kaynak: 'yonetim',
        tur: cihazBilgisi.tur,
        botAdi: cihazBilgisi.botAdi,
        durum: olay === 'cikis' ? 'cikti' : 'aktif',
        ip: gercekIpRef.current,
        cihaz: cihazBilgisi.cihaz,
        tarayici: cihazBilgisi.tarayici,
        isletimSistemi: cihazBilgisi.isletimSistemi,
        ekran: cihazBilgisi.ekran,
        dil: cihazBilgisi.dil,
        sonSayfa: hedefSayfa,
        gezilenSayfalar: gezilenSayfalarRef.current,
        sonEtkilesim: sonEtkilesimMetniRef.current || `${hedefSayfa} görüntülendi`,
        sonEtkilesimler: sonEtkilesimlerRef.current.slice(-25),
        tiklamaSayisi: tiklamaSayisiRef.current,
        geldigiYer,
        kullaniciEtiketi: guncelBilgiRef.current.kullaniciEtiketi?.slice(0, 100),
        userAgent: cihazBilgisi.userAgent,
        ilkGirisMs: ilkGirisMsRef.current,
        sonGorulmeMs: simdi,
        cikisMs: olay === 'cikis' ? simdi : undefined,
        sayfaSayisi: Math.max(1, sayfaSayisiRef.current),
        istekSayisi: Math.max(1, istekSayisiRef.current),
      });

      setDoc(doc(firebaseVeritabani, 'canli_trafik', oturumIdRef.current), belge, { merge: true }).catch(() => {});
    }
  };

  const paketGonderiminiPlanla = () => {
    if (paketZamanlayiciRef.current) return;
    paketZamanlayiciRef.current = setTimeout(() => {
      paketZamanlayiciRef.current = null;
      if (bekleyenEtkilesimlerRef.current.length > 0) {
        bildirimiGonder('tiklama');
      }
    }, ETKILESIM_PAKET_BEKLEME_MS);
  };

  useEffect(() => {
    let aktif = true;

    (async () => {
      try {
        const yanit = await yetkiliFetch('/api/trafik/istemci-bilgisi');
        if (yanit.ok) {
          const veri = await yanit.json();
          if (aktif && veri?.ip) {
            gercekIpRef.current = String(veri.ip).slice(0, 64);
          }
        }
      } catch {}
      if (aktif) {
        bildirimiGonder('giris');
      }
    })();

    const tiklamaYakala = (e: MouseEvent) => {
      const etiket = tiklananElemanEtiketiniCozumle(e.target);
      if (!etiket) return;
      const simdi = Date.now();
      if (
        sonTiklamaZamaniRef.current.metin === etiket &&
        simdi - sonTiklamaZamaniRef.current.ms < 1200
      ) {
        return;
      }
      sonTiklamaZamaniRef.current = { metin: etiket, ms: simdi };
      tiklamaSayisiRef.current += 1;
      olayiKaydetHafizada('tiklama', etiket);
      paketGonderiminiPlanla();
    };

    const aramaYakala = (e: Event) => {
      const aramaMetni = aramaGirdisiniCozumle(e.target);
      if (!aramaMetni) return;
      olayiKaydetHafizada('arama', aramaMetni);
      paketGonderiminiPlanla();
    };

    const nabiz = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        bildirimiGonder('nabiz');
      }
    }, NABIZ_ARALIGI_MS);

    const cikisIsle = () => bildirimiGonder('cikis', true);
    const gorunurlukDegisti = () => {
      if (document.visibilityState === 'visible') {
        bildirimiGonder('nabiz');
      } else if (bekleyenEtkilesimlerRef.current.length > 0) {
        bildirimiGonder('tiklama');
      }
    };

    document.addEventListener('click', tiklamaYakala, { capture: true, passive: true });
    document.addEventListener('change', aramaYakala, { capture: true, passive: true });
    window.addEventListener('pagehide', cikisIsle);
    window.addEventListener('beforeunload', cikisIsle);
    document.addEventListener('visibilitychange', gorunurlukDegisti);

    return () => {
      aktif = false;
      clearInterval(nabiz);
      if (paketZamanlayiciRef.current) clearTimeout(paketZamanlayiciRef.current);
      document.removeEventListener('click', tiklamaYakala, { capture: true });
      document.removeEventListener('change', aramaYakala, { capture: true });
      window.removeEventListener('pagehide', cikisIsle);
      window.removeEventListener('beforeunload', cikisIsle);
      document.removeEventListener('visibilitychange', gorunurlukDegisti);
    };
  }, []);

  useEffect(() => {
    if (!sonSayfaRef.current) return;
    if (sonSayfaRef.current !== sayfaBasligi) {
      bildirimiGonder('sayfa');
    }
  }, [sayfaBasligi]);
}
