import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Save,
  Radio,
  Lock,
  Unlock,
  ExternalLink,
  Monitor,
  Smartphone,
  Share2,
  Code2,
} from 'lucide-react';
import type {
  SeoAyarlari,
  SeoSssOgesi,
  SeoUrunBirlesimi,
  UrunSeoKaydi,
} from '@/src/MalzemeCekmeceleri/Seo/seoTipleri';
import {
  guvenliGorselUrlAl,
  guvenliUrlDogrula,
  seoDurumEtiketi,
  seoPuanHesapla,
  turkceSlugOlustur,
  urunJsonLdOlustur,
} from '@/src/MalzemeCekmeceleri/Seo/seoYardimcisi';

type OnizlemeModu = 'google_masaustu' | 'google_mobil' | 'sosyal_kart' | 'json_ld';

interface SeoOnizlemeVeDuzenlePaneliProps {
  seciliOge: SeoUrunBirlesimi | null;
  ayarlar: SeoAyarlari;
  aiYukleniyor: boolean;
  kaydetYukleniyor: boolean;
  botYukleniyor: boolean;
  onAiUret: (oge: SeoUrunBirlesimi) => void;
  onKaydet: (oge: SeoUrunBirlesimi, kayit: UrunSeoKaydi) => void;
  onBotBildir: (oge: SeoUrunBirlesimi, kayit: UrunSeoKaydi) => void;
}

const ONIZLEME_SEKMELERI: {
  id: OnizlemeModu;
  etiket: string;
  ikon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'google_masaustu', etiket: 'Google Masaüstü', ikon: Monitor },
  { id: 'google_mobil', etiket: 'Google Mobil', ikon: Smartphone },
  { id: 'sosyal_kart', etiket: 'WhatsApp / Sosyal', ikon: Share2 },
  { id: 'json_ld', etiket: 'JSON-LD Şema', ikon: Code2 },
];

export const SeoOnizlemeVeDuzenlePaneli: React.FC<SeoOnizlemeVeDuzenlePaneliProps> = ({
  seciliOge,
  ayarlar,
  aiYukleniyor,
  kaydetYukleniyor,
  botYukleniyor,
  onAiUret,
  onKaydet,
  onBotBildir,
}) => {
  const [onizlemeModu, setOnizlemeModu] = useState<OnizlemeModu>('google_masaustu');
  const [seoBaslik, setSeoBaslik] = useState('');
  const [seoAciklama, setSeoAciklama] = useState('');
  const [slug, setSlug] = useState('');
  const [anahtarMetni, setAnahtarMetni] = useState('');
  const [hikaye, setHikaye] = useState('');
  const [gorselAlt, setGorselAlt] = useState('');
  const [sssListesi, setSssListesi] = useState<SeoSssOgesi[]>([]);
  const [kilitliMi, setKilitliMi] = useState(false);

  useEffect(() => {
    if (!seciliOge) return;
    const { urun, kayit } = seciliOge;
    setSeoBaslik(kayit?.seo_baslik || '');
    setSeoAciklama(kayit?.seo_aciklama || '');
    setSlug(kayit?.slug || turkceSlugOlustur(`${urun.baslik}-${urun.id.slice(0, 6)}`));
    setAnahtarMetni((kayit?.anahtar_kelimeler || []).join(', '));
    setHikaye(kayit?.hikaye || '');
    setGorselAlt(kayit?.gorsel_alt || '');
    setSssListesi(kayit?.sss || []);
    setKilitliMi(Boolean(kayit?.kilitli_mi));
  }, [seciliOge?.urun.id, seciliOge?.kayit?.guncelleme_tarihi, seciliOge?.kayit?.son_ai_tarihi]);

  const taslakKayit = useMemo<UrunSeoKaydi | null>(() => {
    if (!seciliOge) return null;
    const anahtarlar = anahtarMetni
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      ...(seciliOge.kayit || {}),
      id: seciliOge.urun.id,
      urun_id: seciliOge.urun.id,
      mutfak_id: seciliOge.urun.mutfak_id,
      urun_baslik: seciliOge.urun.baslik,
      mutfak_adi: seciliOge.mutfak?.mutfak_adi || seciliOge.mutfak?.ad,
      slug: turkceSlugOlustur(slug) || turkceSlugOlustur(`${seciliOge.urun.baslik}-${seciliOge.urun.id.slice(0, 6)}`),
      seo_baslik: seoBaslik.trim(),
      seo_aciklama: seoAciklama.trim(),
      anahtar_kelimeler: anahtarlar,
      hikaye: hikaye.trim(),
      gorsel_alt: gorselAlt.trim(),
      sss: sssListesi.filter((m) => m.soru.trim() && m.cevap.trim()),
      otomatik_durum: kilitliMi ? 'kilitli' : 'duzenlendi',
      kilitli_mi: kilitliMi,
    };
  }, [seciliOge, slug, seoBaslik, seoAciklama, anahtarMetni, hikaye, gorselAlt, sssListesi, kilitliMi]);

  const canliPuan = useMemo(() => {
    if (!seciliOge || !taslakKayit) return null;
    return seoPuanHesapla(seciliOge.urun, taslakKayit);
  }, [seciliOge, taslakKayit]);

  const jsonLd = useMemo(() => {
    if (!seciliOge || !taslakKayit) return null;
    return urunJsonLdOlustur(seciliOge.urun, seciliOge.mutfak, taslakKayit, ayarlar);
  }, [seciliOge, taslakKayit, ayarlar]);

  if (!seciliOge || !taslakKayit || !canliPuan) {
    return (
      <section className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-8 text-center">
        <p className="text-sm text-gray-300">
          Arama motoru önizlemesini görmek ve düzenlemek için soldan bir ürün seçin.
        </p>
      </section>
    );
  }

  const siteUrl = guvenliUrlDogrula(ayarlar.site_url);
  const gorselUrl = guvenliGorselUrlAl(seciliOge.urun.gorsel_url, siteUrl);
  const tamUrl = `${siteUrl}/urun-seo/${taslakKayit.slug}`;
  const gosterilenBaslik = taslakKayit.seo_baslik || `${seciliOge.urun.baslik} | ${ayarlar.marka_adi}`;
  const gosterilenAciklama =
    taslakKayit.seo_aciklama ||
    seciliOge.urun.aciklama ||
    `${seciliOge.urun.baslik} - ${ayarlar.sehir_etiketi} günlük taze ev lezzeti.`;
  const durumEtiket = seoDurumEtiketi(canliPuan.durum);

  const sssGuncelle = (indeks: number, alan: 'soru' | 'cevap', deger: string) => {
    setSssListesi((onceki) =>
      onceki.map((madde, i) => (i === indeks ? { ...madde, [alan]: deger } : madde))
    );
  };

  const sssEkle = () => {
    setSssListesi((onceki) => [...onceki, { soru: '', cevap: '' }]);
  };

  const sssSil = (indeks: number) => {
    setSssListesi((onceki) => onceki.filter((_, i) => i !== indeks));
  };

  return (
    <div className="flex flex-col gap-4 min-w-0">
      {/* Üst Eylem Çubuğu */}
      <section className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-white truncate">
              {seciliOge.urun.baslik}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5 tabular-nums">
              {seciliOge.mutfak?.mutfak_adi || seciliOge.mutfak?.ad || ayarlar.marka_adi}
              {' · '}
              {Number(seciliOge.urun.fiyat || 0).toFixed(2)} TL
              {' · '}
              <span className={durumEtiket.renkSinifi}>{durumEtiket.metin}</span>
              {' · '}
              <span className="text-white font-semibold">{canliPuan.puan}/100</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onAiUret(seciliOge)}
              disabled={aiYukleniyor || kilitliMi}
              className="h-9 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-purple-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiYukleniyor ? 'Üretiliyor...' : 'AI ile Üret'}</span>
            </button>
            <button
              type="button"
              onClick={() => onKaydet(seciliOge, taslakKayit)}
              disabled={kaydetYukleniyor}
              className="h-9 px-3 rounded-xl bg-[#2B1230] hover:bg-[#3A1840] disabled:opacity-50 text-white border border-[#3E1646] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{kaydetYukleniyor ? 'Kaydediliyor...' : 'Kaydet'}</span>
            </button>
            <button
              type="button"
              onClick={() => onBotBildir(seciliOge, taslakKayit)}
              disabled={botYukleniyor}
              className="h-9 px-3 rounded-xl bg-[#2B1230] hover:bg-[#3A1840] disabled:opacity-50 text-emerald-300 border border-[#3E1646] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{botYukleniyor ? 'Gönderiliyor...' : 'Botlara Bildir'}</span>
            </button>
            <button
              type="button"
              onClick={() => setKilitliMi((onceki) => !onceki)}
              className={`h-9 px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                kilitliMi
                  ? 'bg-sky-950/60 text-sky-300 border-sky-700/60'
                  : 'bg-[#130713] text-gray-300 border-[#3E1646] hover:text-white'
              }`}
            >
              {kilitliMi ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              <span>{kilitliMi ? 'Kilidi Aç' : 'Kilitle'}</span>
            </button>
          </div>
        </div>

        {/* Canlı Önizleme Sekmeleri */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-[#3E1646]/70 pt-3">
          {ONIZLEME_SEKMELERI.map((sekme) => {
            const Ikon = sekme.ikon;
            const aktif = onizlemeModu === sekme.id;
            return (
              <button
                key={sekme.id}
                type="button"
                onClick={() => setOnizlemeModu(sekme.id)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  aktif
                    ? 'bg-amber-500 text-purple-950'
                    : 'bg-[#130713] text-gray-300 border border-[#3E1646] hover:text-white'
                }`}
              >
                <Ikon className="w-3.5 h-3.5" />
                <span>{sekme.etiket}</span>
              </button>
            );
          })}
          <a
            href={`/api/seo/bot-sayfasi/${encodeURIComponent(taslakKayit.slug)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 bg-[#130713] text-amber-300 border border-[#3E1646] hover:text-amber-200 ml-auto"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Bot Sayfasını Gör</span>
          </a>
        </div>

        {/* Önizleme Sahnesi */}
        <div className="rounded-xl bg-[#130713] border border-[#3E1646] p-4">
          {onizlemeModu === 'google_masaustu' && (
            <div className="bg-white text-[#202124] rounded-lg p-5 max-w-[640px] space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-[#4d5156]">
                <img
                  src="/marka_logosu.jpg"
                  alt=""
                  className="w-5 h-5 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <div className="font-medium text-[#202124] leading-tight">
                    {ayarlar.marka_adi}
                  </div>
                  <div className="text-[11px] text-[#4d5156] truncate">{tamUrl}</div>
                </div>
              </div>
              <div className="text-[19px] leading-snug text-[#1a0dab] font-normal">
                {gosterilenBaslik}
              </div>
              <p className="text-[13px] leading-relaxed text-[#4d5156]">
                {gosterilenAciklama}
              </p>
              <div className="text-[12px] text-[#5f6368] pt-1 tabular-nums">
                {Number(seciliOge.urun.fiyat || 0).toFixed(2)} TL
                {' · '}
                {seciliOge.urun.stokta_var_mi !== false && !seciliOge.urun.tukendi_mi
                  ? 'Stokta'
                  : 'Tükendi'}
                {Number(seciliOge.urun.puan) > 0
                  ? ` · Puan: ${Number(seciliOge.urun.puan).toFixed(1)}/5`
                  : ''}
              </div>
            </div>
          )}

          {onizlemeModu === 'google_mobil' && (
            <div className="bg-white text-[#202124] rounded-xl p-4 max-w-[360px] mx-auto space-y-2 border border-gray-200">
              <div className="flex items-center gap-2 text-[11px] text-[#4d5156]">
                <img
                  src="/marka_logosu.jpg"
                  alt=""
                  className="w-4 h-4 rounded-full object-cover"
                />
                <span className="truncate font-medium text-[#202124]">{ayarlar.marka_adi}</span>
              </div>
              <div className="flex gap-3 items-start">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[15px] leading-snug text-[#1a0dab] font-medium">
                    {gosterilenBaslik}
                  </div>
                  <p className="text-[12px] leading-snug text-[#4d5156] line-clamp-3">
                    {gosterilenAciklama}
                  </p>
                </div>
                <img
                  src={gorselUrl}
                  alt={taslakKayit.gorsel_alt || seciliOge.urun.baslik}
                  className="w-16 h-16 rounded-lg object-cover shrink-0 bg-gray-100"
                />
              </div>
            </div>
          )}

          {onizlemeModu === 'sosyal_kart' && (
            <div className="max-w-[420px] rounded-xl overflow-hidden bg-[#1E262E] border border-[#2F3B47] text-white">
              <img
                src={gorselUrl}
                alt={taslakKayit.gorsel_alt || seciliOge.urun.baslik}
                className="w-full h-44 object-cover bg-black/30"
              />
              <div className="p-3.5 space-y-1">
                <div className="text-[11px] uppercase tracking-wide text-emerald-400">
                  {siteUrl.replace(/^https?:\/\//, '')}
                </div>
                <div className="text-sm font-bold leading-snug">{gosterilenBaslik}</div>
                <p className="text-xs text-gray-300 line-clamp-2">{gosterilenAciklama}</p>
              </div>
            </div>
          )}

          {onizlemeModu === 'json_ld' && (
            <pre className="text-[11px] text-emerald-300 overflow-x-auto max-h-[280px] leading-relaxed whitespace-pre-wrap break-words">
              {JSON.stringify(jsonLd, null, 2)}
            </pre>
          )}
        </div>
      </section>

      {/* Düzenleme Formu */}
      <section className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4 grid grid-cols-1 gap-3.5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-gray-300 flex items-center justify-between">
              <span>SEO Başlığı</span>
              <span className="text-[11px] text-gray-400 tabular-nums">{seoBaslik.length}/60</span>
            </span>
            <input
              type="text"
              value={seoBaslik}
              onChange={(e) => setSeoBaslik(e.target.value)}
              placeholder="Örn: Afyon Ev Yapımı Bükme | Günlük Taze Sipariş"
              className="h-10 px-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white focus:outline-none focus:border-amber-500/70"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-gray-300">URL Kısa Adı (Slug)</span>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="afyon-ev-yapimi-bukme"
              className="h-10 px-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white focus:outline-none focus:border-amber-500/70"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-gray-300 flex items-center justify-between">
            <span>Arama Motoru Açıklaması (Meta Description)</span>
            <span className="text-[11px] text-gray-400 tabular-nums">{seoAciklama.length}/160</span>
          </span>
          <textarea
            rows={2}
            value={seoAciklama}
            onChange={(e) => setSeoAciklama(e.target.value)}
            placeholder="Google ve yapay zeka aramalarında görünecek öz ve iştah açıcı açıklama..."
            className="p-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white focus:outline-none focus:border-amber-500/70 resize-y"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-gray-300">
              Anahtar Kelimeler (virgülle ayırın)
            </span>
            <input
              type="text"
              value={anahtarMetni}
              onChange={(e) => setAnahtarMetni(e.target.value)}
              placeholder="afyon bükme, ev yapımı bükme, afyonkarahisar yemek siparişi"
              className="h-10 px-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white focus:outline-none focus:border-amber-500/70"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-gray-300">Görsel Alt Metni</span>
            <input
              type="text"
              value={gorselAlt}
              onChange={(e) => setGorselAlt(e.target.value)}
              placeholder="Afyonkarahisar yöresel fırında taze bükme"
              className="h-10 px-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white focus:outline-none focus:border-amber-500/70"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-gray-300">
            Şefin Bot Karşılama Hikayesi
          </span>
          <textarea
            rows={4}
            value={hikaye}
            onChange={(e) => setHikaye(e.target.value)}
            placeholder="Botlar kapıya geldiğinde ürünü bir usta şef gibi tanıtacak özgün metin..."
            className="p-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white leading-relaxed focus:outline-none focus:border-amber-500/70 resize-y"
          />
        </label>

        {/* SSS Alanı */}
        <div className="space-y-2 border-t border-[#3E1646]/70 pt-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-300">
              Sık Sorulan Sorular (FAQPage Şeması)
            </span>
            <button
              type="button"
              onClick={sssEkle}
              className="h-7 px-2.5 rounded-lg bg-[#27102B] hover:bg-[#34153A] text-amber-300 text-[11px] font-bold border border-[#3E1646] cursor-pointer"
            >
              + Soru Ekle
            </button>
          </div>
          {sssListesi.length === 0 ? (
            <p className="text-[11px] text-gray-400">
              Henüz soru eklenmedi. AI ile Üret derseniz otomatik 3 soru-cevap hazırlanır.
            </p>
          ) : (
            <div className="space-y-2">
              {sssListesi.map((madde, indeks) => (
                <div
                  key={indeks}
                  className="p-3 rounded-xl bg-[#130713] border border-[#3E1646] space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={madde.soru}
                      onChange={(e) => sssGuncelle(indeks, 'soru', e.target.value)}
                      placeholder="Soru..."
                      className="flex-1 h-9 px-2.5 rounded-lg bg-[#1A0A1D] border border-[#3E1646] text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => sssSil(indeks)}
                      className="h-9 px-2.5 rounded-lg text-[11px] text-rose-300 hover:bg-rose-950/50 cursor-pointer"
                    >
                      Sil
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={madde.cevap}
                    onChange={(e) => sssGuncelle(indeks, 'cevap', e.target.value)}
                    placeholder="Cevap..."
                    className="w-full p-2.5 rounded-lg bg-[#1A0A1D] border border-[#3E1646] text-xs text-gray-200 resize-y"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
