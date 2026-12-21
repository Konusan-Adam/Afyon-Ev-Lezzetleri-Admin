import express from 'express';
import gorselSunucu from './src/SunucuIsleri/GorselSunucu';
import arsivSunucu from './src/SunucuIsleri/ArsivSunucu';
import yapayZekaSunucu from './src/SunucuIsleri/YapayZekaSunucu';
import paytrSunucu from './src/SunucuIsleri/PaytrSunucu';
import zamanDamgasiSunucu from './src/SunucuIsleri/ZamanDamgasiSunucu';
import apkIndirmeSunucu from './src/SunucuIsleri/ApkIndirmeSunucu';
import yonetimKimlikSunucu from './src/SunucuIsleri/YonetimKimlikSunucu';
import trafikIzlemeSunucu, { trafikKayitAraKatmani } from './src/SunucuIsleri/TrafikIzlemeSunucu';
import { seoApiRouter, seoGenelRouter } from './src/SunucuIsleri/SeoSunucu';

const app = express();

function izinliOriginMi(origin: string | undefined, hostHeader: string | undefined): boolean {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    if (hostHeader && parsed.host === hostHeader) return true;
    if (origin === 'https://appassets.androidplatform.net') return true;
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') return true;
    if (
      parsed.hostname === 'afyonevlezzetleri.com.tr' ||
      parsed.hostname.endsWith('.afyonevlezzetleri.com.tr')
    ) {
      return true;
    }
    const ekOriginler = (process.env.PAYTR_IZINLI_ORIGINLER || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (ekOriginler.includes(origin)) return true;
    const appUrl = (process.env.APP_URL || '').trim();
    if (appUrl) {
      const appOrigin = new URL(appUrl).origin;
      if (origin === appOrigin) return true;
    }
  } catch {
    return false;
  }
  return false;
}

// Güvenli Origin Bazlı CORS ve Preflight Başlıkları
app.use((req, res, next) => {
  if (req.path === '/api/trafik/bildir') {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  }

  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
  const hostHeader = typeof req.headers['x-forwarded-host'] === 'string'
    ? req.headers['x-forwarded-host']
    : req.headers.host;

  if (izinliOriginMi(origin, hostHeader)) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Vary', 'Origin');
  }
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use('/api/arsivle', express.json({ limit: '50mb' }));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ limit: '15mb', extended: true }));

// Modüler Rotalar
app.use('/api', yonetimKimlikSunucu);
app.use('/api', gorselSunucu);
app.use('/api', arsivSunucu);
app.use('/api', yapayZekaSunucu);
app.use('/api', paytrSunucu);
app.use('/api', zamanDamgasiSunucu);
app.use('/api', apkIndirmeSunucu);
app.use('/api', trafikIzlemeSunucu);
app.use('/api', seoApiRouter);
app.use('/', seoGenelRouter);
app.use(trafikKayitAraKatmani);

// Vite middleware entegrasyonu (dev ortamı) ve statik dosya sunumu (prodüksiyon ortamı)
if (process.env.NODE_ENV !== 'production') {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: {
      middlewareMode: true,
      hmr: false,
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const path = await import('path');
  const fs = await import('fs');
  const distYolu = path.resolve('dist');
  if (fs.existsSync(distYolu)) {
    app.use(express.static(distYolu));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distYolu, 'index.html'));
    });
  }
}

function bayrakDegeriAl(bayrak: string): string | undefined {
  const sira = process.argv.indexOf(bayrak);
  return sira !== -1 && process.argv[sira + 1] ? process.argv[sira + 1] : undefined;
}

const cliPort = bayrakDegeriAl('--port');
const cliHost = bayrakDegeriAl('--host');

// AI Studio ortamında dev sunucusu port 3000 üzerinde dinlemelidir
const PORT = Number(cliPort) || (process.env.NODE_ENV === 'production' && process.env.PORT ? Number(process.env.PORT) : 3000);
const HOST = cliHost || '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`[Afyon Ev Lezzetleri]: Sunucu ${HOST}:${PORT} adresinde dinlemeye başladı.`);
});
