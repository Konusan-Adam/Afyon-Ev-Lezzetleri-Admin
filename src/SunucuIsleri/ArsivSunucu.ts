import { Router } from 'express';
import https from 'node:https';
import {
  guvenliHedefUrlDogrula,
  yonetimYetkisiGerekli,
} from './Guvenlik/YonetimOturumDogrulayici';

const router = Router();

// Arşivleme için Güvenli, Yetkilendirilmiş Sunucu-Sunucuya Köprü Rotası
router.post('/arsivle', yonetimYetkisiGerekli, async (req, res) => {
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
      'User-Agent': 'AfyonEvLezzetleri-Yedekleyici/1.0',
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
            return res.json({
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
        return res.status(504).json({
          basarili: false,
          mesaj: 'Yedekleme sunucusu 25 saniye içinde yanıt vermedi (Zaman aşımı).',
        });
      }
    });

    sunucuIstegi.on('error', (err) => {
      console.error('[Yedekleme Köprü Hatası]:', err.message);
      if (!res.headersSent) {
        return res.status(502).json({ basarili: false, mesaj: `Sunucuya bağlanılamadı: ${err.message}` });
      }
    });

    sunucuIstegi.write(govdeMetni);
    sunucuIstegi.end();
  } catch (error: any) {
    console.error('[Yedekleme Proxy Hatası]:', error);
    return res.status(500).json({ basarili: false, mesaj: `İstek hazırlanamadı: ${error.message}` });
  }
});

export default router;
