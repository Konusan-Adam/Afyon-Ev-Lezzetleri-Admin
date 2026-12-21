import type { MutfakTipi, YemekTipi } from '@/src/veritabani/VeriTipleri';
import type {
  BotKarsilamaKaydi,
  SeoAyarlari,
  UrunSeoKaydi,
} from '@/src/MalzemeCekmeceleri/Seo/seoTipleri';
import {
  turkceSlugOlustur,
  varsayilanSeoAyarlari,
} from '@/src/MalzemeCekmeceleri/Seo/seoYardimcisi';

interface SeoSunucuBellek {
  ayarlar: SeoAyarlari;
  urunler: YemekTipi[];
  mutfaklar: MutfakTipi[];
  kayitlar: UrunSeoKaydi[];
  botKayitlari: BotKarsilamaKaydi[];
  sonEsitlemeZamani: string | null;
}

const bellek: SeoSunucuBellek = {
  ayarlar: varsayilanSeoAyarlari(),
  urunler: [],
  mutfaklar: [],
  kayitlar: [],
  botKayitlari: [],
  sonEsitlemeZamani: null,
};

const BOT_IMZALARI: { desen: RegExp; ad: string }[] = [
  { desen: /Google-InspectionTool/i, ad: 'Google Denetçi Bot' },
  { desen: /Googlebot/i, ad: 'Googlebot' },
  { desen: /Bingbot/i, ad: 'Bingbot' },
  { desen: /GPTBot/i, ad: 'ChatGPT (GPTBot)' },
  { desen: /OAI-SearchBot/i, ad: 'OpenAI SearchBot' },
  { desen: /PerplexityBot/i, ad: 'PerplexityBot' },
  { desen: /ClaudeBot|anthropic-ai/i, ad: 'ClaudeBot' },
  { desen: /YandexBot/i, ad: 'YandexBot' },
  { desen: /DuckDuckBot/i, ad: 'DuckDuckBot' },
  { desen: /WhatsApp/i, ad: 'WhatsApp Önizleme' },
  { desen: /facebookexternalhit|Facebot/i, ad: 'Facebook / Instagram' },
  { desen: /Twitterbot/i, ad: 'X (Twitter) Bot' },
  { desen: /Applebot/i, ad: 'Applebot' },
];

export function botAdiniCoz(userAgent: string | undefined): string {
  const ua = String(userAgent || '').trim();
  if (!ua) return 'Bilinmeyen Tarayıcı';
  for (const kural of BOT_IMZALARI) {
    if (kural.desen.test(ua)) return kural.ad;
  }
  if (/bot|crawl|spider|slurp|preview/i.test(ua)) {
    return 'Arama / İndeks Botu';
  }
  return 'Ziyaretçi / Doğrudan Kontrol';
}

export function botKarsilamayiKaydet(param: {
  userAgent?: string;
  yol: string;
  urunSlug?: string;
}): void {
  const botAdi = botAdiniCoz(param.userAgent);
  const kayit: BotKarsilamaKaydi = {
    id: `bk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    botAdi,
    yol: param.yol,
    urunSlug: param.urunSlug,
    tarih: new Date().toISOString(),
  };
  bellek.botKayitlari.unshift(kayit);
  if (bellek.botKayitlari.length > 100) {
    bellek.botKayitlari.length = 100;
  }
}

export function botKarsilamaKayitlariniAl(): BotKarsilamaKaydi[] {
  return bellek.botKayitlari;
}

export function seoBelleginiGuncelle(veri: {
  ayarlar?: Partial<SeoAyarlari>;
  urunler?: YemekTipi[];
  mutfaklar?: MutfakTipi[];
  kayitlar?: UrunSeoKaydi[];
}): { urunSayisi: number; kayitSayisi: number; sonEsitlemeZamani: string } {
  if (veri.ayarlar && typeof veri.ayarlar === 'object') {
    bellek.ayarlar = {
      ...varsayilanSeoAyarlari(),
      ...bellek.ayarlar,
      ...veri.ayarlar,
    };
  }
  if (Array.isArray(veri.urunler)) {
    bellek.urunler = veri.urunler
      .filter((u) => u && typeof u === 'object' && typeof u.id === 'string' && typeof u.baslik === 'string')
      .slice(0, 1000);
  }
  if (Array.isArray(veri.mutfaklar)) {
    bellek.mutfaklar = veri.mutfaklar
      .filter((m) => m && typeof m === 'object' && typeof m.id === 'string')
      .slice(0, 300);
  }
  if (Array.isArray(veri.kayitlar)) {
    bellek.kayitlar = veri.kayitlar
      .filter((k) => k && typeof k === 'object' && typeof k.urun_id === 'string')
      .slice(0, 1000);
  }
  bellek.sonEsitlemeZamani = new Date().toISOString();

  return {
    urunSayisi: bellek.urunler.length,
    kayitSayisi: bellek.kayitlar.length,
    sonEsitlemeZamani: bellek.sonEsitlemeZamani,
  };
}

export function tekUrunBellegeEkle(kayit: UrunSeoKaydi): void {
  const indeks = bellek.kayitlar.findIndex((k) => k.urun_id === kayit.urun_id);
  if (indeks >= 0) {
    bellek.kayitlar[indeks] = kayit;
  } else {
    bellek.kayitlar.unshift(kayit);
  }
}

export function seoBelleginiAl(): SeoSunucuBellek {
  return bellek;
}

export function slugIleUrunBul(slug: string): {
  urun: YemekTipi;
  mutfak?: MutfakTipi;
  kayit: UrunSeoKaydi | null;
} | null {
  const aranan = turkceSlugOlustur(slug);
  if (!aranan) return null;

  const dogrudanKayit = bellek.kayitlar.find(
    (k) => turkceSlugOlustur(k.slug) === aranan || k.urun_id === slug
  );
  if (dogrudanKayit) {
    const urun = bellek.urunler.find((u) => u.id === dogrudanKayit.urun_id);
    if (urun) {
      const mutfak = bellek.mutfaklar.find((m) => m.id === urun.mutfak_id);
      return { urun, mutfak, kayit: dogrudanKayit };
    }
  }

  for (const urun of bellek.urunler) {
    const urunSlug = turkceSlugOlustur(`${urun.baslik}-${urun.id.slice(0, 6)}`);
    const yalinSlug = turkceSlugOlustur(urun.baslik);
    if (urunSlug === aranan || yalinSlug === aranan || urun.id === slug) {
      const mutfak = bellek.mutfaklar.find((m) => m.id === urun.mutfak_id);
      const kayit = bellek.kayitlar.find((k) => k.urun_id === urun.id) || null;
      return { urun, mutfak, kayit };
    }
  }

  return null;
}
