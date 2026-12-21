import crypto from 'node:crypto';
import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  istekJetonunuCikar,
  yonetimJetonuDogrula,
  yonetimYetkisiGerekli,
} from './Guvenlik/YonetimOturumDogrulayici';
import {
  botKarsilamaKayitlariniAl,
  botKarsilamayiKaydet,
  seoBelleginiAl,
  seoBelleginiGuncelle,
  slugIleUrunBul,
  tekUrunBellegeEkle,
} from './Seo/SeoBellekDeposu';
import { geminiIleSeoUret, SeoMotorHatasi } from './Seo/SeoGeminiMotoru';
import {
  llmsTxtUret,
  robotsTxtUret,
  sitemapXmlUret,
  urunBotHtmlUret,
} from './Seo/SeoBotSayfasiUretici';
import { indexNowBildirimGonder } from './Seo/SeoIndexNowServisi';
import {
  guvenliUrlDogrula,
  urunJsonLdOlustur,
} from '@/src/MalzemeCekmeceleri/Seo/seoYardimcisi';
import type { UrunSeoKaydi } from '@/src/MalzemeCekmeceleri/Seo/seoTipleri';

export const seoApiRouter = Router();
export const seoGenelRouter = Router();

function webhookVeyaYonetimYetkisi(req: Request, res: Response, next: NextFunction) {
  const { jeton } = istekJetonunuCikar(req);
  if (yonetimJetonuDogrula(jeton)) {
    return next();
  }

  const gizli = (process.env.SEO_WEBHOOK_ANAHTARI || process.env.API_GIZLI_ANAHTARI || '').trim();
  const gelenAnahtar = String(req.headers['x-seo-anahtar'] || req.headers['x-api-key'] || '').trim();
  if (gizli.length >= 16 && gelenAnahtar.length === gizli.length) {
    const a = Buffer.from(gizli, 'utf8');
    const b = Buffer.from(gelenAnahtar, 'utf8');
    if (crypto.timingSafeEqual(a, b)) {
      return next();
    }
  }

  return res.status(401).json({
    basarili: false,
    mesaj: 'Yetkisiz işlem: Yönetici oturumu veya geçerli webhook anahtarı gereklidir.',
  });
}

// Yönetici korumalı: Tek ürün için Gemini SEO üretimi
seoApiRouter.post('/seo/uret', yonetimYetkisiGerekli, async (req, res) => {
  try {
    const { urun, mutfak, ayarlar } = req.body || {};
    const uretilen = await geminiIleSeoUret({ urun, mutfak, ayarlar });
    return res.json({
      basarili: true,
      seo: uretilen,
    });
  } catch (err: unknown) {
    const status = err instanceof SeoMotorHatasi ? err.statusKodu : 500;
    const mesaj =
      err instanceof Error ? err.message : 'SEO üretimi sırasında beklenmeyen bir hata oluştu.';
    return res.status(status).json({
      basarili: false,
      mesaj,
    });
  }
});

// Webhook / Otopilot: Mutfak veya api.php ürün eklediğinde arka planda üret + belleğe al + botlara haber ver
seoApiRouter.post('/seo/webhook-urun', webhookVeyaYonetimYetkisi, async (req, res) => {
  try {
    const bellek = seoBelleginiAl();
    const { urun, mutfak, ayarlar } = req.body || {};
    const hedefAyar = { ...bellek.ayarlar, ...(ayarlar || {}) };
    const uretilen = await geminiIleSeoUret({ urun, mutfak, ayarlar: hedefAyar });

    const simdi = new Date().toISOString();
    const kayit: UrunSeoKaydi = {
      id: String(urun.id),
      urun_id: String(urun.id),
      mutfak_id: String(urun.mutfak_id || ''),
      urun_baslik: String(urun.baslik || ''),
      mutfak_adi: hedefAyar.marka_adi,
      ...uretilen,
      otomatik_durum: 'otomatik',
      kilitli_mi: false,
      son_ai_tarihi: simdi,
      guncelleme_tarihi: simdi,
    };
    kayit.json_ld = urunJsonLdOlustur(urun, mutfak, kayit, hedefAyar);
    tekUrunBellegeEkle(kayit);

    let botSonuc = null;
    if (hedefAyar.otomatik_bot_davet_aktif && hedefAyar.indexnow_anahtari) {
      const siteUrl = guvenliUrlDogrula(hedefAyar.site_url);
      const url = `${siteUrl}/urun-seo/${encodeURIComponent(kayit.slug)}`;
      botSonuc = await indexNowBildirimGonder({
        siteUrl,
        anahtar: hedefAyar.indexnow_anahtari,
        urller: [url],
      });
      if (botSonuc.basarili) {
        kayit.son_bot_bildirim_tarihi = botSonuc.tarih;
        kayit.son_bot_durumu = `HTTP ${botSonuc.durumKodu}`;
      }
    }

    return res.json({
      basarili: true,
      seo: kayit,
      botBildirimi: botSonuc,
    });
  } catch (err: unknown) {
    const status = err instanceof SeoMotorHatasi ? err.statusKodu : 500;
    const mesaj =
      err instanceof Error ? err.message : 'Otomatik SEO işlemi sırasında hata oluştu.';
    return res.status(status).json({
      basarili: false,
      mesaj,
    });
  }
});

// Yönetici korumalı: IndexNow bot daveti
seoApiRouter.post('/seo/bot-bildir', yonetimYetkisiGerekli, async (req, res) => {
  try {
    const bellek = seoBelleginiAl();
    const { urller, site_url, indexnow_anahtari } = req.body || {};
    const sonuc = await indexNowBildirimGonder({
      siteUrl: typeof site_url === 'string' && site_url.trim() ? site_url : bellek.ayarlar.site_url,
      anahtar:
        typeof indexnow_anahtari === 'string' && indexnow_anahtari.trim()
          ? indexnow_anahtari
          : bellek.ayarlar.indexnow_anahtari,
      urller: Array.isArray(urller) ? urller : [],
    });
    return res.json(sonuc);
  } catch (err: unknown) {
    const mesaj = err instanceof Error ? err.message : 'Bot bildirimi gönderilemedi.';
    return res.status(500).json({
      basarili: false,
      toplamUrl: 0,
      kabulEdilenUrl: 0,
      durumKodu: 500,
      mesaj,
      tarih: new Date().toISOString(),
    });
  }
});

// Yönetici korumalı: Tarayıcıdaki güncel ürün/SEO verisini bot uçları için belleğe eşitle
seoApiRouter.post('/seo/onbellek-esitle', yonetimYetkisiGerekli, (req, res) => {
  const { ayarlar, urunler, mutfaklar, kayitlar } = req.body || {};
  const ozet = seoBelleginiGuncelle({ ayarlar, urunler, mutfaklar, kayitlar });
  return res.json({
    basarili: true,
    ...ozet,
  });
});

// Yönetici korumalı: Gerçek gelen bot karşılama kayıtlarını getir
seoApiRouter.get('/seo/bot-kayitlari', yonetimYetkisiGerekli, (_req, res) => {
  return res.json({
    basarili: true,
    kayitlar: botKarsilamaKayitlariniAl(),
  });
});

// Genel bot HTML karşılama sayfası (API aynası)
seoApiRouter.get('/seo/bot-sayfasi/:slug', (req, res) => {
  const bulunan = slugIleUrunBul(req.params.slug);
  botKarsilamayiKaydet({
    userAgent: req.headers['user-agent'],
    yol: req.originalUrl,
    urunSlug: req.params.slug,
  });
  if (!bulunan) {
    return res.status(404).type('text/html; charset=utf-8').send(
      '<!doctype html><html lang="tr"><head><meta charset="UTF-8" /><title>Ürün Bulunamadı</title></head><body><h1>Ürün bulunamadı</h1><p>Bu ürün sayfası henüz bot önbelleğine eşitlenmedi.</p></body></html>'
    );
  }
  const bellek = seoBelleginiAl();
  const html = urunBotHtmlUret({ ...bulunan, ayarlar: bellek.ayarlar });
  return res.type('text/html; charset=utf-8').send(html);
});

seoApiRouter.get('/seo/sitemap.xml', (req, res) => {
  botKarsilamayiKaydet({
    userAgent: req.headers['user-agent'],
    yol: req.originalUrl,
  });
  const bellek = seoBelleginiAl();
  return res.type('application/xml; charset=utf-8').send(
    sitemapXmlUret({
      ayarlar: bellek.ayarlar,
      urunler: bellek.urunler,
      kayitlar: bellek.kayitlar,
    })
  );
});

seoApiRouter.get('/seo/llms.txt', (req, res) => {
  botKarsilamayiKaydet({
    userAgent: req.headers['user-agent'],
    yol: req.originalUrl,
  });
  const bellek = seoBelleginiAl();
  return res.type('text/plain; charset=utf-8').send(
    llmsTxtUret({
      ayarlar: bellek.ayarlar,
      urunler: bellek.urunler,
      mutfaklar: bellek.mutfaklar,
      kayitlar: bellek.kayitlar,
    })
  );
});

// Kök dizindeki genel bot rotaları
seoGenelRouter.get('/sitemap.xml', (req, res) => {
  botKarsilamayiKaydet({
    userAgent: req.headers['user-agent'],
    yol: '/sitemap.xml',
  });
  const bellek = seoBelleginiAl();
  return res.type('application/xml; charset=utf-8').send(
    sitemapXmlUret({
      ayarlar: bellek.ayarlar,
      urunler: bellek.urunler,
      kayitlar: bellek.kayitlar,
    })
  );
});

seoGenelRouter.get('/robots.txt', (req, res) => {
  botKarsilamayiKaydet({
    userAgent: req.headers['user-agent'],
    yol: '/robots.txt',
  });
  const bellek = seoBelleginiAl();
  return res.type('text/plain; charset=utf-8').send(robotsTxtUret(bellek.ayarlar));
});

seoGenelRouter.get('/llms.txt', (req, res) => {
  botKarsilamayiKaydet({
    userAgent: req.headers['user-agent'],
    yol: '/llms.txt',
  });
  const bellek = seoBelleginiAl();
  return res.type('text/plain; charset=utf-8').send(
    llmsTxtUret({
      ayarlar: bellek.ayarlar,
      urunler: bellek.urunler,
      mutfaklar: bellek.mutfaklar,
      kayitlar: bellek.kayitlar,
    })
  );
});

seoGenelRouter.get('/indexnow-anahtari.txt', (_req, res) => {
  const anahtar = seoBelleginiAl().ayarlar.indexnow_anahtari.trim();
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(anahtar)) {
    return res.status(404).type('text/plain; charset=utf-8').send('IndexNow anahtari tanimli degil.');
  }
  return res.type('text/plain; charset=utf-8').send(anahtar);
});

seoGenelRouter.get('/urun-seo/:slug', (req, res) => {
  botKarsilamayiKaydet({
    userAgent: req.headers['user-agent'],
    yol: `/urun-seo/${req.params.slug}`,
    urunSlug: req.params.slug,
  });
  const bulunan = slugIleUrunBul(req.params.slug);
  if (!bulunan) {
    return res.status(404).type('text/html; charset=utf-8').send(
      '<!doctype html><html lang="tr"><head><meta charset="UTF-8" /><title>Ürün Bulunamadı</title></head><body><h1>Ürün bulunamadı</h1><p>Bu ürün henüz SEO bot merkezine eşitlenmedi.</p></body></html>'
    );
  }
  const bellek = seoBelleginiAl();
  const html = urunBotHtmlUret({ ...bulunan, ayarlar: bellek.ayarlar });
  return res.type('text/html; charset=utf-8').send(html);
});

export default seoApiRouter;
