import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  belgeGetir,
  belgeKaydet,
  koleksiyonGetir,
} from '@/src/veritabani/VeritabaniServisi';
import type { MutfakTipi, YemekTipi } from '@/src/veritabani/VeriTipleri';
import { yetkiliFetch } from '@/src/MalzemeCekmeceleri/Kimlik/yonetimOturumHafizasi';
import type {
  BotBildirimSonucu,
  SeoAyarlari,
  SeoUrunBirlesimi,
  UrunSeoKaydi,
} from './seoTipleri';
import {
  malzemeleriDiziyeCevir,
  seoPuanHesapla,
  turkceSlugOlustur,
  urunJsonLdOlustur,
  varsayilanSeoAyarlari,
} from './seoYardimcisi';

export const SEO_KOLEKSIYON_ADI = 'urun_seo_kayitlari';
export const SEO_AYAR_KOLEKSIYON = 'genel_ayarlar';
export const SEO_AYAR_BELGE_ID = 'seo_ayarlari';

function seoKaydiDuzelt(ham: Record<string, unknown>, id: string): UrunSeoKaydi {
  const anahtarKelimeler = Array.isArray(ham.anahtar_kelimeler)
    ? ham.anahtar_kelimeler.map((x) => String(x || '').trim()).filter(Boolean)
    : typeof ham.anahtar_kelimeler === 'string'
      ? String(ham.anahtar_kelimeler)
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
      : [];

  const sss = Array.isArray(ham.sss)
    ? ham.sss
        .map((m) => {
          if (!m || typeof m !== 'object') return null;
          const obj = m as Record<string, unknown>;
          const soru = String(obj.soru || '').trim();
          const cevap = String(obj.cevap || '').trim();
          return soru && cevap ? { soru, cevap } : null;
        })
        .filter((x): x is { soru: string; cevap: string } => Boolean(x))
    : [];

  const otomatikHam = String(ham.otomatik_durum || 'otomatik');
  const otomatik_durum: UrunSeoKaydi['otomatik_durum'] =
    otomatikHam === 'kilitli' || otomatikHam === 'duzenlendi' ? otomatikHam : 'otomatik';

  return {
    id: String(ham.id || id),
    urun_id: String(ham.urun_id || ham.id || id),
    mutfak_id: String(ham.mutfak_id || ''),
    urun_baslik: ham.urun_baslik ? String(ham.urun_baslik) : undefined,
    mutfak_adi: ham.mutfak_adi ? String(ham.mutfak_adi) : undefined,
    slug: String(ham.slug || ''),
    seo_baslik: String(ham.seo_baslik || ''),
    seo_aciklama: String(ham.seo_aciklama || ''),
    anahtar_kelimeler: anahtarKelimeler,
    hikaye: String(ham.hikaye || ''),
    gorsel_alt: String(ham.gorsel_alt || ''),
    sss,
    json_ld:
      ham.json_ld && typeof ham.json_ld === 'object'
        ? (ham.json_ld as Record<string, unknown>)
        : undefined,
    otomatik_durum,
    kilitli_mi: Boolean(ham.kilitli_mi || otomatik_durum === 'kilitli'),
    puan: typeof ham.puan === 'number' ? ham.puan : undefined,
    son_ai_tarihi: ham.son_ai_tarihi ? String(ham.son_ai_tarihi) : undefined,
    son_bot_bildirim_tarihi: ham.son_bot_bildirim_tarihi
      ? String(ham.son_bot_bildirim_tarihi)
      : undefined,
    son_bot_durumu: ham.son_bot_durumu ? String(ham.son_bot_durumu) : undefined,
    guncelleme_tarihi: ham.guncelleme_tarihi ? String(ham.guncelleme_tarihi) : undefined,
  };
}

export async function seoOnbelleginiEsitle(param: {
  ayarlar: SeoAyarlari;
  urunler: YemekTipi[];
  mutfaklar: MutfakTipi[];
  kayitlar: UrunSeoKaydi[];
}): Promise<boolean> {
  try {
    const yanit = await yetkiliFetch('/api/seo/onbellek-esitle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(param),
    });
    return yanit.ok;
  } catch {
    return false;
  }
}

export async function seoKaydiKaydet(
  urun: YemekTipi,
  mutfak: MutfakTipi | undefined,
  kayit: UrunSeoKaydi,
  ayarlar: SeoAyarlari
): Promise<UrunSeoKaydi> {
  const simdi = new Date().toISOString();
  const temizSlug =
    turkceSlugOlustur(kayit.slug) ||
    turkceSlugOlustur(`${urun.baslik}-${urun.id.slice(0, 6)}`);

  const hazirKayit: UrunSeoKaydi = {
    ...kayit,
    id: urun.id,
    urun_id: urun.id,
    mutfak_id: urun.mutfak_id || kayit.mutfak_id || '',
    urun_baslik: urun.baslik,
    mutfak_adi: mutfak?.mutfak_adi || mutfak?.ad || kayit.mutfak_adi,
    slug: temizSlug,
    guncelleme_tarihi: simdi,
  };
  hazirKayit.json_ld = urunJsonLdOlustur(urun, mutfak, hazirKayit, ayarlar);
  hazirKayit.puan = seoPuanHesapla(urun, hazirKayit).puan;

  await belgeKaydet(SEO_KOLEKSIYON_ADI, urun.id, hazirKayit);
  return hazirKayit;
}

export async function seoAyarlariniKaydet(ayarlar: SeoAyarlari): Promise<SeoAyarlari> {
  const guncel: SeoAyarlari = {
    ...ayarlar,
    guncelleme_tarihi: new Date().toISOString(),
  };
  await belgeKaydet(SEO_AYAR_KOLEKSIYON, SEO_AYAR_BELGE_ID, guncel);
  return guncel;
}

export async function aiIleUrunSeoUret(
  urun: YemekTipi,
  mutfak: MutfakTipi | undefined,
  ayarlar: SeoAyarlari
): Promise<UrunSeoKaydi> {
  const yanit = await yetkiliFetch('/api/seo/uret', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      urun: {
        id: urun.id,
        mutfak_id: urun.mutfak_id,
        baslik: urun.baslik,
        aciklama: urun.aciklama || '',
        fiyat: Number(urun.fiyat || 0),
        birim: urun.birim || 'Porsiyon',
        kategori: urun.kategori || 'Ev Yemekleri',
        alt_kategori: urun.alt_kategori || '',
        malzemeler: malzemeleriDiziyeCevir(urun.malzemeler),
        alerjenler: urun.alerjenler || '',
        kalori_bilgisi: urun.kalori_bilgisi || '',
        gorsel_url: urun.gorsel_url || '',
        stokta_var_mi: urun.stokta_var_mi !== false && !urun.tukendi_mi,
      },
      mutfak: mutfak
        ? {
            id: mutfak.id,
            ad: mutfak.mutfak_adi || mutfak.ad,
            ilce: mutfak.ilce || ayarlar.sehir_etiketi,
            mahalle: mutfak.mahalle || '',
            aciklama: mutfak.aciklama || '',
          }
        : undefined,
      ayarlar: {
        site_url: ayarlar.site_url,
        marka_adi: ayarlar.marka_adi,
        sehir_etiketi: ayarlar.sehir_etiketi,
      },
    }),
  });

  const veri = await yanit.json().catch(() => null);
  if (!yanit.ok || !veri?.basarili || !veri?.seo) {
    throw new Error(
      veri?.mesaj || 'Yapay zeka SEO üretimi tamamlanamadı. Lütfen tekrar deneyin.'
    );
  }

  const uretilen = seoKaydiDuzelt(
    {
      ...veri.seo,
      id: urun.id,
      urun_id: urun.id,
      mutfak_id: urun.mutfak_id,
      otomatik_durum: 'otomatik',
      kilitli_mi: false,
      son_ai_tarihi: new Date().toISOString(),
    },
    urun.id
  );

  return uretilen;
}

export async function botlaraHaberVerApi(
  urller: string[],
  ayarlar: SeoAyarlari
): Promise<BotBildirimSonucu> {
  const yanit = await yetkiliFetch('/api/seo/bot-bildir', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      urller,
      site_url: ayarlar.site_url,
      indexnow_anahtari: ayarlar.indexnow_anahtari,
    }),
  });

  const veri = await yanit.json().catch(() => null);
  if (!yanit.ok || !veri) {
    throw new Error(
      veri?.mesaj || 'Botlara bildirim gönderilirken bir hata oluştu.'
    );
  }
  return veri as BotBildirimSonucu;
}

export function useCanliSeoMerkezi() {
  const [urunler, setUrunler] = useState<YemekTipi[]>([]);
  const [mutfaklar, setMutfaklar] = useState<MutfakTipi[]>([]);
  const [seoHaritasi, setSeoHaritasi] = useState<Record<string, UrunSeoKaydi>>({});
  const [ayarlar, setAyarlar] = useState<SeoAyarlari>(() => varsayilanSeoAyarlari());
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState<string | null>(null);
  const [tabloUyarisi, setTabloUyarisi] = useState<string | null>(null);

  const verileriYukle = useCallback(async () => {
    setYukleniyor(true);
    setHata(null);
    setTabloUyarisi(null);

    try {
      const [yemekListesi, mutfakListesi] = await Promise.all([
        koleksiyonGetir('yemekler'),
        koleksiyonGetir('mutfaklar'),
      ]);

      const temizUrunler = (Array.isArray(yemekListesi) ? yemekListesi : []) as YemekTipi[];
      const temizMutfaklar = (Array.isArray(mutfakListesi) ? mutfakListesi : []) as MutfakTipi[];

      setUrunler(temizUrunler);
      setMutfaklar(temizMutfaklar);

      let yuklenenAyarlar = varsayilanSeoAyarlari();
      try {
        const ayarBelgesi = await belgeGetir(SEO_AYAR_KOLEKSIYON, SEO_AYAR_BELGE_ID);
        if (ayarBelgesi && typeof ayarBelgesi === 'object') {
          yuklenenAyarlar = {
            ...varsayilanSeoAyarlari(),
            ...(ayarBelgesi as Partial<SeoAyarlari>),
          };
        }
      } catch {
        // Varsayılan ayarlarla devam et
      }
      setAyarlar(yuklenenAyarlar);

      const harita: Record<string, UrunSeoKaydi> = {};
      try {
        const kayitListesi = await koleksiyonGetir(SEO_KOLEKSIYON_ADI);
        if (Array.isArray(kayitListesi)) {
          for (const ham of kayitListesi) {
            if (ham && typeof ham === 'object') {
              const obj = ham as Record<string, unknown>;
              const kimlik = String(obj.urun_id || obj.id || '').trim();
              if (kimlik) {
                harita[kimlik] = seoKaydiDuzelt(obj, kimlik);
              }
            }
          }
        }
      } catch (seoErr: unknown) {
        const mesaj = seoErr instanceof Error ? seoErr.message : String(seoErr || '');
        if (mesaj) {
          setTabloUyarisi(
            'urun_seo_kayitlari tablosu henüz api.php üzerinde tanımlanmamış olabilir. "Ajan Komutları" sekmesindeki SQL/PHP komutunu uygulayarak kalıcı kaydı etkinleştirebilirsiniz.'
          );
        }
      }
      setSeoHaritasi(harita);

      // Sunucu bot sayfaları ve sitemap.xml için önbelleği sessizce eşitle
      void seoOnbelleginiEsitle({
        ayarlar: yuklenenAyarlar,
        urunler: temizUrunler,
        mutfaklar: temizMutfaklar,
        kayitlar: Object.values(harita),
      });
    } catch (err: unknown) {
      setHata(err instanceof Error ? err.message : 'SEO verileri yüklenemedi.');
    } finally {
      setYukleniyor(false);
    }
  }, []);

  useEffect(() => {
    void verileriYukle();
  }, [verileriYukle]);

  const mutfakHaritasi = useMemo(() => {
    const map: Record<string, MutfakTipi> = {};
    for (const m of mutfaklar) {
      if (m?.id) map[m.id] = m;
    }
    return map;
  }, [mutfaklar]);

  const urunBirlesimleri = useMemo<SeoUrunBirlesimi[]>(() => {
    return urunler.map((urun) => {
      const mutfak = mutfakHaritasi[urun.mutfak_id];
      const kayit = seoHaritasi[urun.id] || null;
      const puanSonucu = seoPuanHesapla(urun, kayit);
      return { urun, mutfak, kayit, puanSonucu };
    });
  }, [urunler, mutfakHaritasi, seoHaritasi]);

  const yerelKaydiGuncelle = useCallback(
    (kayit: UrunSeoKaydi) => {
      setSeoHaritasi((onceki) => {
        const yeniHarita = { ...onceki, [kayit.urun_id]: kayit };
        void seoOnbelleginiEsitle({
          ayarlar,
          urunler,
          mutfaklar,
          kayitlar: Object.values(yeniHarita),
        });
        return yeniHarita;
      });
    },
    [ayarlar, urunler, mutfaklar]
  );

  const yerelAyarlariGuncelle = useCallback(
    (yeniAyar: SeoAyarlari) => {
      setAyarlar(yeniAyar);
      void seoOnbelleginiEsitle({
        ayarlar: yeniAyar,
        urunler,
        mutfaklar,
        kayitlar: Object.values(seoHaritasi),
      });
    },
    [urunler, mutfaklar, seoHaritasi]
  );

  return {
    urunler,
    mutfaklar,
    seoHaritasi,
    urunBirlesimleri,
    ayarlar,
    yukleniyor,
    hata,
    tabloUyarisi,
    yenile: verileriYukle,
    yerelKaydiGuncelle,
    yerelAyarlariGuncelle,
  };
}
