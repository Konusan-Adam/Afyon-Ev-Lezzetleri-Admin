import type { MutfakTipi, YemekTipi } from '@/src/veritabani/VeriTipleri';
import type { SeoAyarlari, UrunSeoKaydi } from '@/src/MalzemeCekmeceleri/Seo/seoTipleri';
import {
  turkceSlugOlustur,
  varsayilanSeoAyarlari,
} from '@/src/MalzemeCekmeceleri/Seo/seoYardimcisi';

interface SeoSunucuBellek {
  ayarlar: SeoAyarlari;
  urunler: YemekTipi[];
  mutfaklar: MutfakTipi[];
  kayitlar: UrunSeoKaydi[];
  sonEsitlemeZamani: string | null;
}

const bellek: SeoSunucuBellek = {
  ayarlar: varsayilanSeoAyarlari(),
  urunler: [],
  mutfaklar: [],
  kayitlar: [],
  sonEsitlemeZamani: null,
};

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
