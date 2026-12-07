import https from 'node:https';
import {
  guvenliHedefUrlDogrula,
  yonetimJetonuDogrula,
} from '../src/SunucuIsleri/Guvenlik/YonetimOturumDogrulayici';

export default async function handler(req: any, res: any) {
  const origin = typeof req.headers?.origin === 'string' ? req.headers.origin : '';
  const host = typeof req.headers?.host === 'string' ? req.headers.host : '';
  if (origin && host) {
    try {
      const u = new URL(origin);
      if (u.host === host || u.hostname === 'localhost' || origin === 'https://appassets.androidplatform.net') {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
      }
    } catch {}
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Api-Key');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ basarili: false, mesaj: 'Yalnızca POST istekleri kabul edilir.' });
  }

  const authBaslik = typeof req.headers?.authorization === 'string' ? req.headers.authorization : '';
  const jeton = authBaslik.startsWith('Bearer ') ? authBaslik.slice(7).trim() : '';
  if (!yonetimJetonuDogrula(jeton)) {
    return res.status(401).json({ basarili: false, mesaj: 'Yetkisiz işlem: Geçerli yönetici oturumu gereklidir.' });
  }

  const { hedefUrl, apiKey, veriPaketi } = req.body || {};
  if (!hedefUrl || typeof hedefUrl !== 'string') {
    return res.status(400).json({ basarili: false, mesaj: 'Geçersiz hedef URL adresi girildi.' });
  }

  const dogrulama = await guvenliHedefUrlDogrula(hedefUrl.trim());
  if (!dogrulama.gecerli || !dogrulama.url) {
    return res.status(403).json({ basarili: false, mesaj: dogrulama.hata || 'Hedef URL engellendi.' });
  }

  try {
    const govdeMetni = JSON.stringify(veriPaketi || {});
    const basliklar: Record<string, string | number> = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(govdeMetni),
      'User-Agent': 'AfyonEvLezzetleri-Vercel-Yedekleyici/1.0',
    };
    if (apiKey && typeof apiKey === 'string' && apiKey.trim()) {
      basliklar['X-Api-Key'] = apiKey.trim();
    }

    const sunucuIstegi = https.request(
      dogrulama.url,
      {
        method: 'POST',
        headers: basliklar,
        timeout: 25000,
      },
      (sunucuYaniti) => {
        let gelenVeri = '';
        sunucuYaniti.on('data', (p) => {
          if (gelenVeri.length < 4096) gelenVeri += p;
        });
        sunucuYaniti.on('end', () => {
          const basariliMi =
            sunucuYaniti.statusCode !== undefined &&
            sunucuYaniti.statusCode >= 200 &&
            sunucuYaniti.statusCode < 300;
          if (basariliMi) {
            return res.status(200).json({
              basarili: true,
              mesaj: 'Yedek paketi sunucuya başarıyla ulaştı!',
              sunucuYaniti: gelenVeri.substring(0, 500),
            });
          }
          return res.status(sunucuYaniti.statusCode || 500).json({
            basarili: false,
            mesaj: `Yedekleme sunucusu HTTP ${sunucuYaniti.statusCode} döndürdü: ${gelenVeri.substring(0, 300)}`,
          });
        });
      }
    );

    sunucuIstegi.on('timeout', () => {
      sunucuIstegi.destroy();
      if (!res.headersSent) {
        return res.status(504).json({ basarili: false, mesaj: 'Yedekleme sunucusu zaman aşımına uğradı.' });
      }
    });

    sunucuIstegi.on('error', (err) => {
      if (!res.headersSent) {
        return res.status(502).json({ basarili: false, mesaj: `Sunucuya bağlanılamadı: ${err.message}` });
      }
    });

    sunucuIstegi.write(govdeMetni);
    sunucuIstegi.end();
  } catch (error: any) {
    return res.status(500).json({ basarili: false, mesaj: `İstek hatası: ${error.message}` });
  }
}
