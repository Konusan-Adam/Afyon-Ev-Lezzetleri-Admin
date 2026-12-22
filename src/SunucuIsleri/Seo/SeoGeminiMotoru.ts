import { GoogleGenAI } from '@google/genai';
import { turkceSlugOlustur } from '@/src/MalzemeCekmeceleri/Seo/seoYardimcisi';

export class SeoMotorHatasi extends Error {
  statusKodu: number;

  constructor(mesaj: string, statusKodu = 502) {
    super(mesaj);
    this.name = 'SeoMotorHatasi';
    this.statusKodu = statusKodu;
  }
}

export interface SeoUretimGirdisi {
  urun: {
    id: string;
    mutfak_id?: string;
    baslik: string;
    aciklama?: string;
    fiyat?: number;
    birim?: string;
    kategori?: string;
    alt_kategori?: string;
    malzemeler?: string[];
    alerjenler?: string | string[];
    kalori_bilgisi?: string;
    stokta_var_mi?: boolean;
  };
  mutfak?: {
    id?: string;
    ad?: string;
    ilce?: string;
    mahalle?: string;
    aciklama?: string;
  };
  ayarlar?: {
    site_url?: string;
    marka_adi?: string;
    sehir_etiketi?: string;
  };
}

export interface SeoUretimCiktisi {
  slug: string;
  seo_baslik: string;
  seo_aciklama: string;
  anahtar_kelimeler: string[];
  hikaye: string;
  gorsel_alt: string;
  sss: Array<{ soru: string; cevap: string }>;
}

const SEO_YANIT_SEMASI = {
  type: 'object',
  properties: {
    seo_baslik: {
      type: 'string',
      description: '35-58 karakter arası, Türkçe, Afyonkarahisar odaklı ve tıklama oranı yüksek SEO başlığı.',
    },
    seo_aciklama: {
      type: 'string',
      description: '125-158 karakter arası, net fiyat veya yöresel tazelik vurgulu Türkçe meta açıklaması.',
    },
    slug: {
      type: 'string',
      description: 'Küçük harf, Türkçe karaktersiz, tire ile ayrılmış kısa URL adı.',
    },
    anahtar_kelimeler: {
      type: 'array',
      items: { type: 'string' },
      description: '6-10 adet gerçek arama niyeti taşıyan Türkçe anahtar kelime ve uzun kuyruklu ifade.',
    },
    hikaye: {
      type: 'string',
      description: '90-180 kelime arası, arama motoru ve yapay zeka botlarına ürünü usta bir şef gibi tanıtan özgün paragraf.',
    },
    gorsel_alt: {
      type: 'string',
      description: 'Ürün görseli için 40-100 karakter arası betimleyici Türkçe alt metni.',
    },
    sss: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          soru: { type: 'string' },
          cevap: { type: 'string' },
        },
        required: ['soru', 'cevap'],
      },
      description: 'Müşterilerin Google ve yapay zeka aramalarında soracağı 3 kısa soru-cevap.',
    },
  },
  required: [
    'seo_baslik',
    'seo_aciklama',
    'slug',
    'anahtar_kelimeler',
    'hikaye',
    'gorsel_alt',
    'sss',
  ],
};

let istemciOnbellek: GoogleGenAI | null = null;
let istemciAnahtarImzasi = '';

function geminiAnahtariniAl(): string {
  const anahtar = (process.env.GEMINI_API_KEY || '').trim();
  if (
    !anahtar ||
    anahtar.length < 10 ||
    anahtar.includes('TODO') ||
    anahtar.includes('your_') ||
    anahtar.includes('PLACEHOLDER')
  ) {
    throw new SeoMotorHatasi(
      'Sunucuda geçerli GEMINI_API_KEY tanımlı olmadığı için yapay zeka SEO üretimi başlatılamadı.',
      503
    );
  }
  return anahtar;
}

function geminiIstemcisiniAl(): GoogleGenAI {
  const anahtar = geminiAnahtariniAl();
  if (!istemciOnbellek || istemciAnahtarImzasi !== anahtar) {
    istemciOnbellek = new GoogleGenAI({
      apiKey: anahtar,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    istemciAnahtarImzasi = anahtar;
  }
  return istemciOnbellek;
}

export async function geminiIleSeoUret(girdi: SeoUretimGirdisi): Promise<SeoUretimCiktisi> {
  const { urun, mutfak, ayarlar } = girdi;
  if (!urun?.baslik || !urun.baslik.trim()) {
    throw new SeoMotorHatasi('Ürün başlığı olmadan SEO içeriği üretilemez.', 400);
  }

  const markaAdi = ayarlar?.marka_adi || 'Afyon Ev Lezzetleri';
  const sehir = ayarlar?.sehir_etiketi || 'Afyonkarahisar';
  const malzemeMetni = Array.isArray(urun.malzemeler) && urun.malzemeler.length > 0
    ? urun.malzemeler.join(', ')
    : 'Belirtilmemiş';
  const alerjenMetni = Array.isArray(urun.alerjenler)
    ? urun.alerjenler.join(', ')
    : String(urun.alerjenler || 'Belirtilmemiş');

  const sistemTalimati = `Sen "${markaAdi}" için çalışan kıdemli bir Türkçe gastronomi editörü ve teknik SEO uzmanısın.
Görevin: Verilen yemek veya tatlı bilgisini hem Google Arama hem de yapay zeka arama motorlarının (AI Overviews, ChatGPT Search, Perplexity) en iyi anlayacağı ve üst sıraya taşıyacağı gerçekçi, özgün ve iştah açıcı bir Türkçe SEO paketine dönüştürmek.

Kurallar:
- Ürün ve ana marka ("${markaAdi}") odaklı yaz. Bireysel mutfak, usta veya satıcı isimlerini ASLA başlıkta, açıklamada, hikayede, slug'da veya SSS'de geçirme.
- İşletme veya üretim yeri türünü ASLA "Ev Mutfağı" olarak tanımlama; gerektiğinde "Yöresel Mutfak / Ev Lezzetleri" veya "${markaAdi}" ifadelerini kullan.
- Yalnızca verilen ürün ve marka bilgilerine sadık kal; uydurma sertifika, ödül, indirim veya sahte yorum yazma.
- Şehir ve yerel bağlam olarak "${sehir}" vurgusunu doğal biçimde kullan.
- "seo_baslik" 35-58 karakter arasında, "seo_aciklama" 125-158 karakter arasında olsun.
- "hikaye" kısmında ürünü arama motoru botuna "${markaAdi}" standartlarında hazırlanan geleneksel bir lezzet gibi sade, bilgilendirici ve zengin Türkçe ile tanıt.
- "sss" dizisinde tam 3 adet yararlı ve dürüst soru-cevap ver.`;

  const kullaniciMesaji = `Marka: ${markaAdi}
Ürün Adı: ${urun.baslik}
Kategori: ${urun.kategori || 'Ev Yemekleri'}${urun.alt_kategori ? ` / ${urun.alt_kategori}` : ''}
Açıklama: ${urun.aciklama || 'Belirtilmemiş'}
Fiyat: ${Number(urun.fiyat || 0).toFixed(2)} TL / ${urun.birim || 'Porsiyon'}
Malzemeler: ${malzemeMetni}
Alerjenler: ${alerjenMetni}
Kalori Bilgisi: ${urun.kalori_bilgisi || 'Belirtilmemiş'}
Stok Durumu: ${urun.stokta_var_mi === false ? 'Şu an tükendi' : 'Siparişe açık / stokta'}
Hizmet Bölgesi: ${[mutfak?.ilce, mutfak?.mahalle].filter(Boolean).join(', ') || sehir}`;

  let yanit: { output_text?: string };
  try {
    const istemci = geminiIstemcisiniAl();
    yanit = await istemci.interactions.create({
      model: 'gemini-helium',
      system_instruction: sistemTalimati,
      input: kullaniciMesaji,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SEO_YANIT_SEMASI,
      },
      store: false,
    });
  } catch (err: unknown) {
    if (err instanceof SeoMotorHatasi) throw err;
    const mesaj = err instanceof Error ? err.message : 'Bilinmeyen Gemini hatası';
    throw new SeoMotorHatasi(`Yapay zeka servisi şu an yanıt veremedi: ${mesaj}`, 502);
  }

  const hamMetin = String(yanit.output_text || '').trim();
  if (!hamMetin) {
    throw new SeoMotorHatasi('Yapay zeka boş bir SEO yanıtı döndürdü.', 502);
  }

  let cozulmus: Record<string, unknown>;
  try {
    cozulmus = JSON.parse(hamMetin) as Record<string, unknown>;
  } catch {
    throw new SeoMotorHatasi('Yapay zeka yanıtı beklenen JSON biçiminde okunamadı.', 502);
  }

  const anahtarKelimeler = Array.isArray(cozulmus.anahtar_kelimeler)
    ? cozulmus.anahtar_kelimeler
        .map((x) => String(x || '').trim())
        .filter(Boolean)
        .slice(0, 12)
    : [];

  const sss = Array.isArray(cozulmus.sss)
    ? cozulmus.sss
        .map((m) => {
          if (!m || typeof m !== 'object') return null;
          const obj = m as Record<string, unknown>;
          const soru = String(obj.soru || '').trim();
          const cevap = String(obj.cevap || '').trim();
          return soru && cevap ? { soru, cevap } : null;
        })
        .filter((x): x is { soru: string; cevap: string } => Boolean(x))
        .slice(0, 5)
    : [];

  const temizSlug =
    turkceSlugOlustur(String(cozulmus.slug || '')) ||
    turkceSlugOlustur(`${urun.baslik}-${urun.id.slice(0, 6)}`);

  return {
    slug: temizSlug,
    seo_baslik: String(cozulmus.seo_baslik || urun.baslik).trim().slice(0, 70),
    seo_aciklama: String(cozulmus.seo_aciklama || urun.aciklama || '').trim().slice(0, 180),
    anahtar_kelimeler: anahtarKelimeler,
    hikaye: String(cozulmus.hikaye || '').trim(),
    gorsel_alt: String(cozulmus.gorsel_alt || `${urun.baslik} - ${sehir}`).trim().slice(0, 120),
    sss,
  };
}
