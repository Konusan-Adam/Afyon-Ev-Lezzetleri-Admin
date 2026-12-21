import type { MutfakTipi, YemekTipi } from '@/src/veritabani/VeriTipleri';
import type { SeoAyarlari, UrunSeoKaydi } from '@/src/MalzemeCekmeceleri/Seo/seoTipleri';
import {
  guvenliGorselUrlAl,
  guvenliUrlDogrula,
  malzemeleriDiziyeCevir,
  turkceSlugOlustur,
  urunJsonLdOlustur,
} from '@/src/MalzemeCekmeceleri/Seo/seoYardimcisi';

export function htmlKacis(metin: unknown): string {
  return String(metin ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function xmlKacis(metin: unknown): string {
  return htmlKacis(metin);
}

function jsonLdGuvenliDizgi(veri: Record<string, unknown>): string {
  return JSON.stringify(veri).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

export function urunBotHtmlUret(param: {
  urun: YemekTipi;
  mutfak?: MutfakTipi;
  kayit: UrunSeoKaydi | null;
  ayarlar: SeoAyarlari;
}): string {
  const { urun, mutfak, kayit, ayarlar } = param;
  const siteUrl = guvenliUrlDogrula(ayarlar.site_url);
  const slug = kayit?.slug || turkceSlugOlustur(`${urun.baslik}-${urun.id.slice(0, 6)}`);
  const kanonikUrl = `${siteUrl}/urun-seo/${encodeURIComponent(slug)}`;
  const gorselUrl = guvenliGorselUrlAl(urun.gorsel_url, siteUrl);
  const baslik = kayit?.seo_baslik || `${urun.baslik} | ${ayarlar.marka_adi}`;
  const aciklama =
    kayit?.seo_aciklama ||
    urun.aciklama ||
    `${urun.baslik} - ${ayarlar.sehir_etiketi} günlük taze ev lezzeti.`;
  const hikaye = kayit?.hikaye || urun.aciklama || aciklama;
  const gorselAlt = kayit?.gorsel_alt || `${urun.baslik} - ${ayarlar.sehir_etiketi}`;
  const markaAdi = ayarlar.marka_adi;
  const konum = [mutfak?.ilce, ayarlar.sehir_etiketi].filter(Boolean).join(', ');
  const stokta = urun.stokta_var_mi !== false && !urun.tukendi_mi;
  const malzemeler = malzemeleriDiziyeCevir(urun.malzemeler);
  const anahtarMetni = (kayit?.anahtar_kelimeler || []).join(', ');
  const jsonLd = kayit?.json_ld || urunJsonLdOlustur(urun, mutfak, kayit, ayarlar);

  const sssHtml =
    kayit?.sss && kayit.sss.length > 0
      ? `<section aria-label="Sık Sorulan Sorular" style="margin-top:24px;">
          <h2 style="font-size:20px;margin:0 0 12px;">Sık Sorulan Sorular</h2>
          ${kayit.sss
            .map(
              (m) => `<article style="margin-bottom:14px;padding-bottom:14px;border-bottom:1px solid #3E1646;">
                <h3 style="font-size:16px;margin:0 0 6px;color:#FBBF24;">${htmlKacis(m.soru)}</h3>
                <p style="margin:0;color:#E5E7EB;line-height:1.6;">${htmlKacis(m.cevap)}</p>
              </article>`
            )
            .join('')}
        </section>`
      : '';

  const malzemeHtml =
    malzemeler.length > 0
      ? `<section style="margin-top:20px;">
          <h2 style="font-size:18px;margin:0 0 8px;">Malzemeler</h2>
          <p style="margin:0;color:#D1D5DB;line-height:1.6;">${htmlKacis(malzemeler.join(', '))}</p>
        </section>`
      : '';

  return `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${htmlKacis(baslik)}</title>
    <meta name="description" content="${htmlKacis(aciklama)}" />
    ${anahtarMetni ? `<meta name="keywords" content="${htmlKacis(anahtarMetni)}" />` : ''}
    <link rel="canonical" href="${htmlKacis(kanonikUrl)}" />
    <meta property="og:type" content="product" />
    <meta property="og:locale" content="tr_TR" />
    <meta property="og:site_name" content="${htmlKacis(ayarlar.marka_adi)}" />
    <meta property="og:title" content="${htmlKacis(baslik)}" />
    <meta property="og:description" content="${htmlKacis(aciklama)}" />
    <meta property="og:url" content="${htmlKacis(kanonikUrl)}" />
    <meta property="og:image" content="${htmlKacis(gorselUrl)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${htmlKacis(baslik)}" />
    <meta name="twitter:description" content="${htmlKacis(aciklama)}" />
    <meta name="twitter:image" content="${htmlKacis(gorselUrl)}" />
    ${ayarlar.google_search_console_meta ? `<meta name="google-site-verification" content="${htmlKacis(ayarlar.google_search_console_meta)}" />` : ''}
    <script type="application/ld+json">${jsonLdGuvenliDizgi(jsonLd)}</script>
  </head>
  <body style="margin:0;font-family:system-ui,-apple-system,sans-serif;background:#0C020E;color:#F9FAFB;">
    <main style="max-width:760px;margin:0 auto;padding:32px 20px;">
      <p style="font-size:13px;color:#F59E0B;margin:0 0 8px;">${htmlKacis(ayarlar.marka_adi)} · ${htmlKacis(konum)}</p>
      <h1 style="font-size:32px;line-height:1.2;margin:0 0 12px;">${htmlKacis(urun.baslik)}</h1>
      <p style="font-size:17px;color:#D1D5DB;line-height:1.6;margin:0 0 20px;">${htmlKacis(aciklama)}</p>
      <img src="${htmlKacis(gorselUrl)}" alt="${htmlKacis(gorselAlt)}" style="width:100%;max-height:420px;object-fit:cover;border-radius:14px;border:1px solid #3E1646;" />
      <section style="margin-top:20px;padding:16px;border-radius:12px;background:#1A0A1D;border:1px solid #3E1646;">
        <p style="margin:0;font-size:15px;">
          <strong>Fiyat:</strong> ${htmlKacis(Number(urun.fiyat || 0).toFixed(2))} TL / ${htmlKacis(urun.birim || 'Porsiyon')}
          &nbsp;·&nbsp;
          <strong>Durum:</strong> ${stokta ? 'Siparişe açık' : 'Şu an tükendi'}
          &nbsp;·&nbsp;
          <strong>Marka:</strong> ${htmlKacis(markaAdi)}
          &nbsp;·&nbsp;
          <strong>Bölge:</strong> ${htmlKacis(konum)}
        </p>
      </section>
      <section style="margin-top:24px;">
        <h2 style="font-size:20px;margin:0 0 10px;">Lezzet Tanıtımı</h2>
        <p style="margin:0;color:#E5E7EB;line-height:1.7;">${htmlKacis(hikaye)}</p>
      </section>
      ${malzemeHtml}
      ${sssHtml}
      <footer style="margin-top:32px;padding-top:16px;border-top:1px solid #3E1646;font-size:13px;color:#9CA3AF;">
        <a href="${htmlKacis(siteUrl)}" style="color:#F59E0B;text-decoration:none;">${htmlKacis(ayarlar.marka_adi)} Ana Sayfasına Dön</a>
      </footer>
    </main>
  </body>
</html>`;
}

export function sitemapXmlUret(param: {
  ayarlar: SeoAyarlari;
  urunler: YemekTipi[];
  kayitlar: UrunSeoKaydi[];
}): string {
  const { ayarlar, urunler, kayitlar } = param;
  const siteUrl = guvenliUrlDogrula(ayarlar.site_url);
  const kayitHaritasi = new Map<string, UrunSeoKaydi>();
  for (const k of kayitlar) {
    kayitHaritasi.set(k.urun_id, k);
  }

  const bugun = new Date().toISOString().slice(0, 10);
  const satirlar: string[] = [
    `  <url>\n    <loc>${xmlKacis(siteUrl)}/</loc>\n    <lastmod>${bugun}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
  ];

  for (const urun of urunler) {
    const kayit = kayitHaritasi.get(urun.id);
    const slug = kayit?.slug || turkceSlugOlustur(`${urun.baslik}-${urun.id.slice(0, 6)}`);
    const sonTarih = (kayit?.guncelleme_tarihi || '').slice(0, 10) || bugun;
    satirlar.push(
      `  <url>\n    <loc>${xmlKacis(`${siteUrl}/urun-seo/${encodeURIComponent(slug)}`)}</loc>\n    <lastmod>${xmlKacis(sonTarih)}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>${kayit ? '0.9' : '0.7'}</priority>\n  </url>`
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${satirlar.join('\n')}\n</urlset>`;
}

export function robotsTxtUret(ayarlar: SeoAyarlari): string {
  const siteUrl = guvenliUrlDogrula(ayarlar.site_url);
  return `User-agent: *\nAllow: /\nAllow: /urun-seo/\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
}

export function llmsTxtUret(param: {
  ayarlar: SeoAyarlari;
  urunler: YemekTipi[];
  mutfaklar: MutfakTipi[];
  kayitlar: UrunSeoKaydi[];
}): string {
  const { ayarlar, urunler, mutfaklar, kayitlar } = param;
  const siteUrl = guvenliUrlDogrula(ayarlar.site_url);
  const kayitHaritasi = new Map<string, UrunSeoKaydi>();
  for (const k of kayitlar) {
    kayitHaritasi.set(k.urun_id, k);
  }
  const mutfakHaritasi = new Map<string, MutfakTipi>();
  for (const m of mutfaklar) {
    mutfakHaritasi.set(m.id, m);
  }

  const satirlar: string[] = [
    `# ${ayarlar.marka_adi}`,
    '',
    `> ${ayarlar.bot_karsilama_metni}`,
    '',
    `Şehir: ${ayarlar.sehir_etiketi}`,
    `Web Sitesi: ${siteUrl}`,
    `Site Haritası: ${siteUrl}/sitemap.xml`,
    '',
    '## Ürünler ve Yöresel Ev Lezzetleri',
    '',
  ];

  for (const urun of urunler.slice(0, 200)) {
    const kayit = kayitHaritasi.get(urun.id);
    const mutfak = mutfakHaritasi.get(urun.mutfak_id);
    const slug = kayit?.slug || turkceSlugOlustur(`${urun.baslik}-${urun.id.slice(0, 6)}`);
    const ozet = kayit?.seo_aciklama || urun.aciklama || `${urun.kategori || 'Ev yemeği'}`;
    const konumEtiketi = mutfak?.ilce || ayarlar.sehir_etiketi;
    satirlar.push(
      `- [${urun.baslik}](${siteUrl}/urun-seo/${encodeURIComponent(slug)}): ${Number(urun.fiyat || 0).toFixed(2)} TL (${ayarlar.marka_adi} · ${konumEtiketi}) — ${ozet}`
    );
  }

  return satirlar.join('\n');
}
