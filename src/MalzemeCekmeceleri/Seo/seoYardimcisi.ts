import type { MutfakTipi, YemekTipi } from '@/src/veritabani/VeriTipleri';
import type { SeoAyarlari, SeoPuanSonucu, UrunSeoKaydi } from './seoTipleri';

const TURKCE_KARAKTER_HARITASI: Record<string, string> = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  İ: 'i',
  I: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
};

export function turkceSlugOlustur(metin: string): string {
  const donusmus = String(metin || '')
    .split('')
    .map((harf) => TURKCE_KARAKTER_HARITASI[harf] ?? harf)
    .join('')
    .toLowerCase();

  return donusmus
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function guvenliUrlDogrula(
  hamUrl: string | undefined,
  varsayilan = 'https://afyonevlezzetleri.com.tr'
): string {
  const temiz = String(hamUrl || '').trim();
  if (!temiz) return varsayilan;
  try {
    const url = new URL(temiz);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return varsayilan;
    }
    return url.toString().replace(/\/+$/, '');
  } catch {
    return varsayilan;
  }
}

export function guvenliGorselUrlAl(
  hamUrl: string | undefined,
  siteUrl: string
): string {
  const temiz = String(hamUrl || '').trim();
  if (!temiz) return `${guvenliUrlDogrula(siteUrl)}/marka_logosu.jpg`;
  if (temiz.startsWith('/')) {
    return `${guvenliUrlDogrula(siteUrl)}${temiz}`;
  }
  try {
    const url = new URL(temiz);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return url.toString();
    }
  } catch {
    return `${guvenliUrlDogrula(siteUrl)}/marka_logosu.jpg`;
  }
  return `${guvenliUrlDogrula(siteUrl)}/marka_logosu.jpg`;
}

export function varsayilanSeoAyarlari(siteUrl?: string): SeoAyarlari {
  const varsayilanAlan = guvenliUrlDogrula(siteUrl, 'https://afyonevlezzetleri.com.tr');
  return {
    site_url: varsayilanAlan,
    marka_adi: 'Afyon Ev Lezzetleri',
    sehir_etiketi: 'Afyonkarahisar',
    varsayilan_gorsel_url: `${varsayilanAlan}/marka_logosu.jpg`,
    indexnow_anahtari: '',
    google_search_console_meta: '',
    otomatik_ai_aktif: true,
    otomatik_bot_davet_aktif: true,
    bot_karsilama_metni:
      'Afyonkarahisar yöresel mutfaklarında günlük taze hazırlanan geleneksel yemek, hamur işi ve tatlı sipariş platformu.',
  };
}

export function seoPuanHesapla(
  urun: YemekTipi,
  kayit?: UrunSeoKaydi | null
): SeoPuanSonucu {
  if (!kayit) {
    return {
      puan: 0,
      durum: 'eksik',
      eksikler: ['SEO başlığı', 'Açıklama', 'Anahtar kelime', 'Hikaye', 'SSS'],
    };
  }

  let puan = 0;
  const eksikler: string[] = [];

  const baslikLen = kayit.seo_baslik.trim().length;
  if (baslikLen >= 30 && baslikLen <= 65) {
    puan += 25;
  } else if (baslikLen > 0) {
    puan += 12;
    eksikler.push('Başlık uzunluğu (30–60)');
  } else {
    eksikler.push('SEO başlığı');
  }

  const aciklamaLen = kayit.seo_aciklama.trim().length;
  if (aciklamaLen >= 110 && aciklamaLen <= 165) {
    puan += 25;
  } else if (aciklamaLen > 0) {
    puan += 12;
    eksikler.push('Açıklama uzunluğu (120–160)');
  } else {
    eksikler.push('SEO açıklaması');
  }

  if (kayit.slug && kayit.slug.trim().length >= 3) {
    puan += 10;
  } else {
    eksikler.push('URL kısa adı');
  }

  if (Array.isArray(kayit.anahtar_kelimeler) && kayit.anahtar_kelimeler.length >= 4) {
    puan += 10;
  } else {
    eksikler.push('En az 4 anahtar kelime');
  }

  if (kayit.hikaye && kayit.hikaye.trim().length >= 60) {
    puan += 10;
  } else {
    eksikler.push('Şef hikayesi');
  }

  if (Array.isArray(kayit.sss) && kayit.sss.length >= 2) {
    puan += 10;
  } else {
    eksikler.push('En az 2 SSS');
  }

  if (kayit.gorsel_alt && kayit.gorsel_alt.trim().length >= 10) {
    puan += 5;
  } else {
    eksikler.push('Görsel alt metni');
  }

  if (urun.gorsel_url && urun.gorsel_url.trim().length > 0) {
    puan += 5;
  } else {
    eksikler.push('Ürün görseli');
  }

  if (kayit.kilitli_mi) {
    return { puan: Math.min(100, puan), durum: 'kilitli', eksikler };
  }
  if (kayit.son_bot_bildirim_tarihi) {
    return { puan: Math.min(100, puan), durum: 'bildirildi', eksikler };
  }
  if (puan >= 70) {
    return { puan: Math.min(100, puan), durum: 'hazir', eksikler };
  }
  return { puan: Math.min(100, puan), durum: 'eksik', eksikler };
}

export function malzemeleriDiziyeCevir(deger: YemekTipi['malzemeler']): string[] {
  if (Array.isArray(deger)) {
    return deger.map((x) => String(x || '').trim()).filter(Boolean);
  }
  if (typeof deger === 'string') {
    return deger
      .split(/[,;\n]+/)
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return [];
}

export function seoImzaOlustur(
  urun: YemekTipi,
  mutfak?: MutfakTipi
): string {
  const malzemeler = malzemeleriDiziyeCevir(urun.malzemeler).join(',');
  const stokta = urun.stokta_var_mi !== false && !urun.tukendi_mi ? '1' : '0';
  const parcalar = [
    String(urun.baslik || '').trim(),
    String(urun.aciklama || '').trim(),
    Number(urun.fiyat || 0).toFixed(2),
    String(urun.birim || 'Porsiyon').trim(),
    String(urun.kategori || '').trim(),
    String(urun.alt_kategori || '').trim(),
    malzemeler,
    stokta,
    String(mutfak?.ilce || '').trim(),
    'marka_v3',
  ];
  return parcalar.join('|');
}

export function urunJsonLdOlustur(
  urun: YemekTipi,
  mutfak: MutfakTipi | undefined,
  kayit: UrunSeoKaydi | null,
  ayar: SeoAyarlari
): Record<string, unknown> {
  const siteUrl = guvenliUrlDogrula(ayar.site_url);
  const slug = kayit?.slug || turkceSlugOlustur(`${urun.baslik}-${urun.id.slice(0, 6)}`);
  const kanonikUrl = `${siteUrl}/urun-seo/${slug}`;
  const gorselUrl = guvenliGorselUrlAl(urun.gorsel_url, siteUrl);
  const markaAdi = ayar.marka_adi;
  const stokta = urun.stokta_var_mi !== false && !urun.tukendi_mi;
  const malzemeler = malzemeleriDiziyeCevir(urun.malzemeler);

  const grafik: Record<string, unknown>[] = [
    {
      '@type': 'Product',
      '@id': `${kanonikUrl}#urun`,
      name: kayit?.seo_baslik || urun.baslik,
      description: kayit?.seo_aciklama || urun.aciklama || `${urun.baslik} - ${ayar.sehir_etiketi} ev yemeği`,
      image: [gorselUrl],
      category: urun.kategori || 'Ev Yemekleri',
      brand: {
        '@type': 'Brand',
        name: markaAdi,
      },
      offers: {
        '@type': 'Offer',
        url: kanonikUrl,
        priceCurrency: 'TRY',
        price: Number(urun.fiyat || 0).toFixed(2),
        availability: stokta
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        seller: {
          '@type': 'Organization',
          name: ayar.marka_adi,
        },
      },
      ...(Number(urun.puan) > 0
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: Number(urun.puan).toFixed(1),
              reviewCount: Math.max(1, Number(mutfak?.degerlendirme_sayisi || 1)),
            },
          }
        : {}),
    },
    {
      '@type': 'MenuItem',
      name: urun.baslik,
      description: kayit?.hikaye || kayit?.seo_aciklama || urun.aciklama || '',
      image: gorselUrl,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'TRY',
        price: Number(urun.fiyat || 0).toFixed(2),
      },
      ...(malzemeler.length > 0 ? { suitableForDiet: undefined, recipeIngredient: malzemeler } : {}),
    },
    {
      '@type': 'LocalBusiness',
      additionalType: 'https://schema.org/FoodEstablishment',
      name: markaAdi,
      description: 'Yöresel Mutfak / Ev Lezzetleri',
      address: {
        '@type': 'PostalAddress',
        addressLocality: mutfak?.ilce || ayar.sehir_etiketi,
        addressRegion: ayar.sehir_etiketi,
        addressCountry: 'TR',
      },
      url: siteUrl,
    },
  ];

  if (kayit?.sss && kayit.sss.length > 0) {
    grafik.push({
      '@type': 'FAQPage',
      mainEntity: kayit.sss.map((madde) => ({
        '@type': 'Question',
        name: madde.soru,
        acceptedAnswer: {
          '@type': 'Answer',
          text: madde.cevap,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': grafik,
  };
}

export function rastgeleIndexNowAnahtariUret(): string {
  const karakterler = 'abcdef0123456789';
  let sonuc = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const dizi = new Uint8Array(32);
    crypto.getRandomValues(dizi);
    for (let i = 0; i < dizi.length; i += 1) {
      sonuc += karakterler[dizi[i] % karakterler.length];
    }
    return sonuc;
  }
  for (let i = 0; i < 32; i += 1) {
    sonuc += karakterler[Math.floor(Math.random() * karakterler.length)];
  }
  return sonuc;
}

export function seoDurumEtiketi(durum: SeoPuanSonucu['durum']): {
  metin: string;
  renkSinifi: string;
} {
  switch (durum) {
    case 'kilitli':
      return { metin: 'Kilitli', renkSinifi: 'text-sky-300' };
    case 'bildirildi':
      return { metin: 'Botlara Bildirildi', renkSinifi: 'text-emerald-300' };
    case 'hazir':
      return { metin: 'Hazır', renkSinifi: 'text-amber-300' };
    default:
      return { metin: 'Eksik', renkSinifi: 'text-rose-300' };
  }
}
