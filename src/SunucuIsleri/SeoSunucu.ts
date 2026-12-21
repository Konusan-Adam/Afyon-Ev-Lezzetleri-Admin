import { Router } from 'express';
import { yonetimYetkisiGerekli } from './Guvenlik/YonetimOturumDogrulayici';
import {
  seoBelleginiAl,
  seoBelleginiGuncelle,
  slugIleUrunBul,
} from './Seo/SeoBellekDeposu';
import { geminiIleSeoUret, SeoMotorHatasi } from './Seo/SeoGeminiMotoru';
import {
  llmsTxtUret,
  robotsTxtUret,
  sitemapXmlUret,
  urunBotHtmlUret,
} from './Seo/SeoBotSayfasiUretici';
import { indexNowBildirimGonder } from './Seo/SeoIndexNowServisi';

export const seoApiRouter = Router();
export const seoGenelRouter = Router();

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

// Genel bot HTML karşılama sayfası (API aynası)
seoApiRouter.get('/seo/bot-sayfasi/:slug', (req, res) => {
  const bulunan = slugIleUrunBul(req.params.slug);
  if (!bulunan) {
    return res.status(404).type('text/html; charset=utf-8').send(
      '<!doctype html><html lang="tr"><head><meta charset="UTF-8" /><title>Ürün Bulunamadı</title></head><body><h1>Ürün bulunamadı</h1><p>Bu ürün sayfası henüz bot önbelleğine eşitlenmedi.</p></body></html>'
    );
  }
  const bellek = seoBelleginiAl();
  const html = urunBotHtmlUret({ ...bulunan, ayarlar: bellek.ayarlar });
  return res.type('text/html; charset=utf-8').send(html);
});

seoApiRouter.get('/seo/sitemap.xml', (_req, res) => {
  const bellek = seoBelleginiAl();
  return res.type('application/xml; charset=utf-8').send(
    sitemapXmlUret({
      ayarlar: bellek.ayarlar,
      urunler: bellek.urunler,
      kayitlar: bellek.kayitlar,
    })
  );
});

seoApiRouter.get('/seo/llms.txt', (_req, res) => {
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
seoGenelRouter.get('/sitemap.xml', (_req, res) => {
  const bellek = seoBelleginiAl();
  return res.type('application/xml; charset=utf-8').send(
    sitemapXmlUret({
      ayarlar: bellek.ayarlar,
      urunler: bellek.urunler,
      kayitlar: bellek.kayitlar,
    })
  );
});

seoGenelRouter.get('/robots.txt', (_req, res) => {
  const bellek = seoBelleginiAl();
  return res.type('text/plain; charset=utf-8').send(robotsTxtUret(bellek.ayarlar));
});

seoGenelRouter.get('/llms.txt', (_req, res) => {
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
