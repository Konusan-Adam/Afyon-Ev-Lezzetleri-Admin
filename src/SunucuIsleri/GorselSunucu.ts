import { Router } from 'express';
import https from 'node:https';
import path from 'node:path';
import FormData from 'form-data';
import { yonetimYetkisiGerekli } from './Guvenlik/YonetimOturumDogrulayici';

const router = Router();
const IZINLI_KLASORLER = new Set(['yemekler', 'kategoriler', 'afisler', 'mutfaklar', 'belgeler']);
const MAKSIMUM_GORSEL_BOYUT_BAYT = 10 * 1024 * 1024;
const GUVENLI_ALT_YOL_DESENI = /^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_.-]+)+\.(webp|png|jpe?g|gif|avif)$/i;

// Görsel Yükleme için Yetkilendirilmiş Sunucu Köprüsü
router.post('/gorsel-yukle', yonetimYetkisiGerekli, async (req, res) => {
  const { resimBase64, dosyaAdi, klasor = 'yemekler' } = req.body || {};

  if (!resimBase64 || typeof resimBase64 !== 'string') {
    return res.status(400).json({ basarili: false, hata: 'Resim verisi eksik veya geçersiz.' });
  }

  const guvenliKlasor = IZINLI_KLASORLER.has(String(klasor)) ? String(klasor) : 'yemekler';

  try {
    const safBase64 = resimBase64.includes(',') ? resimBase64.split(',')[1] : resimBase64;
    const resimTampon = Buffer.from(safBase64, 'base64');
    if (!resimTampon.length || resimTampon.length > MAKSIMUM_GORSEL_BOYUT_BAYT) {
      return res.status(400).json({ basarili: false, hata: 'Görsel boyutu geçersiz veya 10 MB sınırını aşıyor.' });
    }

    const temelAd = path.basename(String(dosyaAdi || `afyon_${guvenliKlasor}_${Date.now()}.webp`))
      .replace(/[^a-zA-Z0-9_.-]/g, '_');
    const nihaiDosyaAdi = temelAd || `afyon_${guvenliKlasor}_${Date.now()}.webp`;

    const form = new FormData();
    form.append('dosya', resimTampon, {
      filename: nihaiDosyaAdi,
      contentType: 'image/webp',
    });
    form.append('klasor', guvenliKlasor);

    const formHeaders = form.getHeaders();

    form.getLength((err, length) => {
      if (!err && length) {
        formHeaders['Content-Length'] = length;
      }

      const sunucuIstegi = https.request(
        'https://yedek.pazarafyon.com.tr/yukle.php',
        {
          method: 'POST',
          headers: formHeaders,
          timeout: 25000,
        },
        (sunucuYaniti) => {
          let gelenVeri = '';
          sunucuYaniti.on('data', (parca) => {
            if (gelenVeri.length < 16384) gelenVeri += parca;
          });
          sunucuYaniti.on('end', () => {
            try {
              const ayrilmisYanit = JSON.parse(gelenVeri);
              const basariliMi =
                ayrilmisYanit &&
                (ayrilmisYanit.basarili === true || ayrilmisYanit.durum === 'basarili') &&
                typeof ayrilmisYanit.url === 'string';
              if (basariliMi) {
                const altYol =
                  ayrilmisYanit.url.replace(/^https?:\/\/yedek\.pazarafyon\.com\.tr\/uploads\//, '') ||
                  `${guvenliKlasor}/${nihaiDosyaAdi}`;
                return res.json({
                  basarili: true,
                  url: ayrilmisYanit.url,
                  yerelUrl: `/api/uploads/${altYol}`,
                  klasor: ayrilmisYanit.klasor || guvenliKlasor,
                  dosyaAdi: ayrilmisYanit.dosyaAdi || nihaiDosyaAdi,
                  mesaj: ayrilmisYanit.mesaj || 'Görsel sunucuya başarıyla yüklendi.',
                });
              }
              return res.status(500).json({
                basarili: false,
                hata: ayrilmisYanit?.hata || 'Sunucu görseli kaydetmedi.',
              });
            } catch {
              return res.status(500).json({
                basarili: false,
                hata: 'Sunucudan geçersiz yanıt alındı.',
              });
            }
          });
        }
      );

      sunucuIstegi.on('error', (istekHatasi) => {
        console.error('[Sunucu İstek Hatası]:', istekHatasi.message);
        if (!res.headersSent) {
          return res.status(502).json({
            basarili: false,
            hata: 'Görsel sunucusuna bağlanılamadı.',
          });
        }
      });

      form.pipe(sunucuIstegi);
    });
  } catch (genelHata: any) {
    console.error('[Görsel Köprü Hatası]:', genelHata);
    return res.status(500).json({ basarili: false, hata: genelHata.message });
  }
});

// Yüklenen Görselleri Güvenli Sunma Köprüsü
router.get('/uploads/*', (req, res) => {
  const hamAltYol = String((req.params as Record<string, string>)[0] || '').trim();
  if (
    !hamAltYol ||
    hamAltYol.includes('..') ||
    hamAltYol.includes('%') ||
    hamAltYol.includes('//') ||
    !GUVENLI_ALT_YOL_DESENI.test(hamAltYol)
  ) {
    return res.status(400).send('Geçersiz dosya adı.');
  }

  const hedefGorselUrl = new URL(`https://yedek.pazarafyon.com.tr/uploads/${hamAltYol}`);
  if (hedefGorselUrl.hostname !== 'yedek.pazarafyon.com.tr') {
    return res.status(400).send('Geçersiz hedef.');
  }

  const istek = https.get(hedefGorselUrl, { timeout: 15000 }, (yanit) => {
    if (yanit.statusCode === 200) {
      res.setHeader('Content-Type', yanit.headers['content-type'] || 'image/webp');
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
      yanit.pipe(res);
    } else {
      res.status(yanit.statusCode || 404).send('Görsel bulunamadı.');
    }
  });

  istek.on('error', (err) => {
    console.error('[Görsel Getirme Hatası]:', err.message);
    if (!res.headersSent) {
      res.status(502).send('Görsele ulaşılamadı.');
    }
  });
});

export default router;
