import express, { Router, type NextFunction, type Request, type Response } from 'express';
import { yonetimYetkisiGerekli } from './Guvenlik/YonetimOturumDogrulayici';
import {
  trafikKayitlariniTemizle,
  trafikOlayiKaydet,
  trafikRaporunuOlustur,
  type TrafikOlayTipi,
} from './Trafik/TrafikDeposu';

const router = Router();

function istekIpAl(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'Bilinmiyor';
}

function gecerliOlayMi(deger: unknown): TrafikOlayTipi {
  if (
    deger === 'nabiz' ||
    deger === 'sayfa' ||
    deger === 'tiklama' ||
    deger === 'arama' ||
    deger === 'sepet' ||
    deger === 'cikis'
  ) {
    return deger;
  }
  return 'giris';
}

// Harici Vitrin sitesinden gelen istekler için açık CORS preflight
router.options('/trafik/bildir', (_req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  return res.sendStatus(204);
});

// Ana Vitrin veya Yönetim istemcisinden gelen gerçek zamanlı giriş/nabız/sayfa/tıklama/çıkış bildirimi
router.post(
  '/trafik/bildir',
  express.text({ type: 'text/plain', limit: '16kb' }),
  (req, res) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');

    let govde: Record<string, unknown> = {};
    if (typeof req.body === 'string') {
      try {
        govde = JSON.parse(req.body);
      } catch {
        govde = {};
      }
    } else if (req.body && typeof req.body === 'object') {
      govde = req.body as Record<string, unknown>;
    }

    const kaynak = govde.kaynak === 'yonetim' ? 'yonetim' : 'vitrin';
    const etkilesimler = Array.isArray(govde.etkilesimler)
      ? govde.etkilesimler.filter((x): x is string => typeof x === 'string').slice(-25)
      : undefined;

    trafikOlayiKaydet({
      oturumId: typeof govde.oturumId === 'string' ? govde.oturumId : undefined,
      kaynak,
      olay: gecerliOlayMi(govde.olay),
      sayfa: typeof govde.sayfa === 'string' ? govde.sayfa : '/',
      geldigiYer: typeof govde.geldigiYer === 'string' ? govde.geldigiYer : undefined,
      ip: istekIpAl(req),
      userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '',
      ekran: typeof govde.ekran === 'string' ? govde.ekran : undefined,
      dil: typeof govde.dil === 'string' ? govde.dil : undefined,
      kullaniciEtiketi: typeof govde.kullaniciEtiketi === 'string' ? govde.kullaniciEtiketi : undefined,
      sonEtkilesim: typeof govde.sonEtkilesim === 'string' ? govde.sonEtkilesim : undefined,
      etkilesimler,
      tiklamaSayisi: typeof govde.tiklamaSayisi === 'number' ? govde.tiklamaSayisi : undefined,
    });

    return res.status(204).end();
  }
);

// İstemciye kendi gerçek IP ve tarayıcı bilgisini döndürür (paylaşımlı kayıtlar için)
router.get('/trafik/istemci-bilgisi', (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    basarili: true,
    ip: istekIpAl(req),
    userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '',
  });
});

// Patron Paneli için canlı trafik ve bot analiz raporu
router.get('/trafik/rapor', yonetimYetkisiGerekli, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.json({
    basarili: true,
    ...trafikRaporunuOlustur(),
  });
});

// İsteğe bağlı manuel sıfırlama
router.post('/trafik/temizle', yonetimYetkisiGerekli, (_req, res) => {
  trafikKayitlariniTemizle();
  return res.json({ basarili: true });
});

const STATIK_UZANTI_DESENI = /\.(js|mjs|cjs|ts|tsx|jsx|css|scss|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|map|json|apk|txt|xml|vue|svelte)$/i;

export function trafikKayitAraKatmani(req: Request, _res: Response, next: NextFunction): void {
  try {
    const yol = req.path || '/';
    const ip = istekIpAl(req);

    // İç sistem kontrollerini veya API çağrılarını ziyaretçi listesine kaydetme
    if (ip === '127.0.0.1' || ip === '::1' || yol.startsWith('/api/')) {
      return next();
    }

    // Geliştirme ortamı Vite kaynak kodları ve statik varlıkları ele
    const viteKaynakMi =
      yol.startsWith('/src/') ||
      yol.startsWith('/@') ||
      yol.startsWith('/node_modules/') ||
      yol.startsWith('/assets/') ||
      yol.includes('?import') ||
      yol.includes('&import');

    if (viteKaynakMi || STATIK_UZANTI_DESENI.test(yol)) {
      return next();
    }

    const kabulBasligi = String(req.headers.accept || '');
    const secFetchDest = String(req.headers['sec-fetch-dest'] || '');
    const gercekSayfaIstegiMi =
      kabulBasligi.includes('text/html') ||
      secFetchDest === 'document' ||
      yol === '/' ||
      (!yol.includes('.') && !req.xhr);

    if (req.method === 'GET' && gercekSayfaIstegiMi) {
      trafikOlayiKaydet({
        kaynak: 'yonetim',
        olay: 'giris',
        sayfa: yol,
        geldigiYer: typeof req.headers.referer === 'string' ? req.headers.referer : undefined,
        ip,
        userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '',
      });
    }
  } catch {
    // Trafik izleme asla ana isteği bloklamamalı
  }
  next();
}

export default router;
