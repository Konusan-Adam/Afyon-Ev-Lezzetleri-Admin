import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Radio,
  Lock,
  Unlock,
  ExternalLink,
  Monitor,
  Smartphone,
  Share2,
  Code2,
  Bot,
  Pencil,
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
  malzemeleriDiziyeCevir,
  seoDurumEtiketi,
  seoPuanHesapla,
  turkceSlugOlustur,
  urunJsonLdOlustur,
} from '@/src/MalzemeCekmeceleri/Seo/seoYardimcisi';
import { SeoManuelDuzenleFormu } from './SeoManuelDuzenleFormu';

type OnizlemeModu =
  | 'google_masaustu'
  | 'google_mobil'
  | 'sosyal_kart'
  | 'bot_sayfasi'
  | 'json_ld';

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
  { id: 'bot_sayfasi', etiket: 'Bot Şef Sayfası', ikon: Bot },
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
  const [duzenlemeAcik, setDuzenlemeAcik] = useState(false);

  const [seoBaslik, setSeoBaslik] = useState('');
  const [seoAciklama, setSeoAciklama] = useState('');
  const [slug, setSlug] = useState('');
  const [anahtarMetni, setAnahtarMetni] = useState('');
  const [hikaye, setHikaye] = useState('');
  const [gorselAlt, setGorselAlt] = useState('');
  const [sssListesi, setSssListesi] = useState<SeoSssOgesi[]>([]);
  const [kilitliMi, setKilitliMi] = useState(false);

  useEffect(() => {
    setDuzenlemeAcik(false);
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

  const taslakKayitOlustur = (yeniKilitDurumu = kilitliMi): UrunSeoKaydi | null => {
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
      mutfak_adi: ayarlar.marka_adi,
      slug:
        turkceSlugOlustur(slug) ||
        turkceSlugOlustur(`${seciliOge.urun.baslik}-${seciliOge.urun.id.slice(0, 6)}`),
      seo_baslik: seoBaslik.trim(),
      seo_aciklama: seoAciklama.trim(),
      anahtar_kelimeler: anahtarlar,
      hikaye: hikaye.trim(),
      gorsel_alt: gorselAlt.trim(),
      sss: sssListesi.filter((m) => m.soru.trim() && m.cevap.trim()),
      kaynak_imza: seciliOge.guncelImza,
      otomatik_durum: yeniKilitDurumu
        ? 'kilitli'
        : duzenlemeAcik
          ? 'duzenlendi'
          : seciliOge.kayit?.otomatik_durum || 'otomatik',
      kilitli_mi: yeniKilitDurumu,
    };
  };

  const taslakKayit = useMemo(
    () => taslakKayitOlustur(kilitliMi),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seciliOge, slug, seoBaslik, seoAciklama, anahtarMetni, hikaye, gorselAlt, sssListesi, kilitliMi, duzenlemeAcik]
  );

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
          Google ve yapay zeka botlarının ürünü nasıl gördüğünü incelemek için soldan bir ürün seçin.
        </p>
      </section>
    );
  }

  const siteUrl = guvenliUrlDogrula(ayarlar.site_url);
  const gorselUrl = guvenliGorselUrlAl(seciliOge.urun.gorsel_url, siteUrl);
  const tamUrl = `${siteUrl}/urun-seo/${taslakKayit.slug}`;
  const gosterilenBaslik =
    taslakKayit.seo_baslik || `${seciliOge.urun.baslik} | ${ayarlar.marka_adi}`;
  const gosterilenAciklama =
    taslakKayit.seo_aciklama ||
    seciliOge.urun.aciklama ||
    `${seciliOge.urun.baslik} - ${ayarlar.sehir_etiketi} günlük taze ev lezzeti.`;
  const durumEtiket = seoDurumEtiketi(canliPuan.durum);
  const malzemeler = malzemeleriDiziyeCevir(seciliOge.urun.malzemeler);
  const markaAdi = ayarlar.marka_adi;
  const konumBilgisi = [seciliOge.mutfak?.ilce, ayarlar.sehir_etiketi].filter(Boolean).join(', ');

  const kilidiDegistirVeKaydet = () => {
    const yeni = !kilitliMi;
    setKilitliMi(yeni);
    const guncelKayit = taslakKayitOlustur(yeni);
    if (guncelKayit) {
      onKaydet(seciliOge, guncelKayit);
    }
  };

  return (
    <div className="flex flex-col gap-4 min-w-0">
      {/* Üst Önizleme ve Denetim Kartı */}
      <section className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4 flex flex-col gap-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-white truncate">
              {seciliOge.urun.baslik}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5 tabular-nums">
              {markaAdi} · {konumBilgisi}
              {' · '}
              {Number(seciliOge.urun.fiyat || 0).toFixed(2)} TL
              {' · '}
              <span className={durumEtiket.renkSinifi}>{durumEtiket.metin}</span>
              {' · '}
              <span className="text-white font-semibold">{canliPuan.puan}/100</span>
              {seciliOge.otomatikGuncellemeGerekliMi ? (
                <span className="text-amber-300"> · Otopilot Sırasında</span>
              ) : (
                <span className="text-emerald-300"> · Senkron</span>
              )}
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
              <span>{aiYukleniyor ? 'Hazırlanıyor...' : 'Şimdi Yeniden Üret'}</span>
            </button>
            <button
              type="button"
              onClick={() => onBotBildir(seciliOge, taslakKayit)}
              disabled={botYukleniyor}
              className="h-9 px-3 rounded-xl bg-[#2B1230] hover:bg-[#3A1840] disabled:opacity-50 text-emerald-300 border border-[#3E1646] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{botYukleniyor ? 'Gönderiliyor...' : 'Botlara Haber Ver'}</span>
            </button>
            <button
              type="button"
              onClick={kilidiDegistirVeKaydet}
              disabled={kaydetYukleniyor}
              className={`h-9 px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                kilitliMi
                  ? 'bg-sky-950/60 text-sky-300 border-sky-700/60'
                  : 'bg-[#130713] text-gray-300 border-[#3E1646] hover:text-white'
              }`}
              title="Kilitleyen ürünlerde otopilot otomatik değişiklik yapmaz"
            >
              {kilitliMi ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              <span>{kilitliMi ? 'Kilidi Aç' : 'Kilitle'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDuzenlemeAcik((onceki) => !onceki)}
              className={`h-9 px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                duzenlemeAcik
                  ? 'bg-[#2B1230] text-amber-300 border-amber-500/50'
                  : 'bg-[#130713] text-gray-300 border-[#3E1646] hover:text-white'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{duzenlemeAcik ? 'Düzenlemeyi Gizle' : 'İstersen Elle Düzenle'}</span>
            </button>
          </div>
        </div>

        {/* Canlı Arama Motoru ve Bot Önizleme Sekmeleri */}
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
            <span>Canlı Bot Sayfası</span>
          </a>
        </div>

        {/* Canlı Önizleme Alanı */}
        <div className="rounded-xl bg-[#130713] border border-[#3E1646] p-4">
          {onizlemeModu === 'google_masaustu' && (
            <div className="bg-white text-[#202124] rounded-lg p-5 max-w-[660px] space-y-1.5">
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
                  referrerPolicy="no-referrer"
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
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover bg-black/30"
              />
              <div className="p-3.5 space-y-1">
                <div className="text-[11px] tracking-wide text-emerald-400">
                  {siteUrl.replace(/^https?:\/\//, '')}
                </div>
                <div className="text-sm font-bold leading-snug">{gosterilenBaslik}</div>
                <p className="text-xs text-gray-300 line-clamp-2">{gosterilenAciklama}</p>
              </div>
            </div>
          )}

          {onizlemeModu === 'bot_sayfasi' && (
            <div className="space-y-3 text-xs text-gray-200 max-w-2xl">
              <div className="text-[11px] text-amber-300 font-mono truncate">{tamUrl}</div>
              <h3 className="text-base font-bold text-white">{gosterilenBaslik}</h3>
              <p className="text-gray-300 leading-relaxed">
                {taslakKayit.hikaye || gosterilenAciklama}
              </p>
              <div className="text-[11px] text-gray-400 tabular-nums">
                Marka: {markaAdi} · Bölge: {konumBilgisi} · Fiyat:{' '}
                {Number(seciliOge.urun.fiyat || 0).toFixed(2)} TRY /{' '}
                {seciliOge.urun.birim || 'Porsiyon'}
                {malzemeler.length > 0 ? ` · Malzemeler: ${malzemeler.join(', ')}` : ''}
              </div>
              {taslakKayit.sss.length > 0 && (
                <div className="pt-2 border-t border-[#3E1646]/70 space-y-1.5">
                  <div className="text-[11px] font-semibold text-gray-400">Botlara Sunulan SSS</div>
                  {taslakKayit.sss.map((m, i) => (
                    <div key={i}>
                      <div className="font-semibold text-white">{m.soru}</div>
                      <div className="text-gray-400">{m.cevap}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {onizlemeModu === 'json_ld' && (
            <pre className="text-[11px] text-emerald-300 overflow-x-auto max-h-[280px] leading-relaxed whitespace-pre-wrap break-words">
              {JSON.stringify(jsonLd, null, 2)}
            </pre>
          )}
        </div>
      </section>

      {/* Salt-Okunur AI SEO Özeti (Varsayılan Görünüm) */}
      {!duzenlemeAcik ? (
        <section className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3E1646]/70 pb-2.5">
            <h3 className="text-sm font-bold text-white">
              Otopilotun Hazırladığı SEO Paketi Özeti
            </h3>
            <span className="text-[11px] text-gray-400 tabular-nums">
              {seciliOge.kayit?.son_ai_tarihi
                ? `Son AI güncellemesi: ${new Date(seciliOge.kayit.son_ai_tarihi).toLocaleString('tr-TR')}`
                : 'Otopilot sıraya aldı — otomatik üretilecek'}
            </span>
          </div>

          {!seciliOge.kayit ? (
            <p className="text-xs text-gray-300 leading-relaxed py-2">
              Bu ürün için yapay zeka henüz çalışmadı; otopilot açık olduğu sürece arka planda otomatik başlık, açıklama, şef hikayesi ve SSS hazırlayıp botlara haber verecektir. Dilerseniz yukarıdan{' '}
              <span className="text-amber-300 font-semibold">Şimdi Yeniden Üret</span>{' '}
              butonuyla hemen tetikleyebilirsiniz.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <div className="text-[11px] text-gray-400">
                    Google Başlığı ({taslakKayit.seo_baslik.length} karakter)
                  </div>
                  <div className="text-white font-semibold mt-0.5">{taslakKayit.seo_baslik}</div>
                </div>
                <div>
                  <div className="text-[11px] text-gray-400">Bot &amp; Kanonik Adresi</div>
                  <div className="text-amber-300 font-mono mt-0.5 truncate">/urun-seo/{taslakKayit.slug}</div>
                </div>
              </div>

              <div>
                <div className="text-[11px] text-gray-400">
                  Arama Motoru Açıklaması ({taslakKayit.seo_aciklama.length} karakter)
                </div>
                <div className="text-gray-200 mt-0.5 leading-relaxed">{taslakKayit.seo_aciklama}</div>
              </div>

              {taslakKayit.anahtar_kelimeler.length > 0 && (
                <div>
                  <div className="text-[11px] text-gray-400">Hedeflenen Arama Kelimeleri</div>
                  <div className="text-gray-200 mt-0.5">
                    {taslakKayit.anahtar_kelimeler.join(' · ')}
                  </div>
                </div>
              )}

              {taslakKayit.hikaye && (
                <div>
                  <div className="text-[11px] text-gray-400">Şefin Bot Karşılama Hikayesi</div>
                  <div className="text-gray-300 mt-0.5 leading-relaxed">{taslakKayit.hikaye}</div>
                </div>
              )}

              {taslakKayit.sss.length > 0 && (
                <div className="pt-2 border-t border-[#3E1646]/70 space-y-2">
                  <div className="text-[11px] text-gray-400">
                    Google SSS Zengin Sonuçları ({taslakKayit.sss.length} soru)
                  </div>
                  {taslakKayit.sss.map((m, i) => (
                    <div key={i} className="space-y-0.5">
                      <div className="text-white font-semibold">{m.soru}</div>
                      <div className="text-gray-400">{m.cevap}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      ) : (
        <SeoManuelDuzenleFormu
          seoBaslik={seoBaslik}
          seoAciklama={seoAciklama}
          slug={slug}
          anahtarMetni={anahtarMetni}
          gorselAlt={gorselAlt}
          hikaye={hikaye}
          sssListesi={sssListesi}
          kaydetYukleniyor={kaydetYukleniyor}
          onSeoBaslikDegistir={setSeoBaslik}
          onSeoAciklamaDegistir={setSeoAciklama}
          onSlugDegistir={setSlug}
          onAnahtarMetniDegistir={setAnahtarMetni}
          onGorselAltDegistir={setGorselAlt}
          onHikayeDegistir={setHikaye}
          onSssGuncelle={(indeks, alan, deger) =>
            setSssListesi((onceki) =>
              onceki.map((madde, i) => (i === indeks ? { ...madde, [alan]: deger } : madde))
            )
          }
          onSssEkle={() => setSssListesi((onceki) => [...onceki, { soru: '', cevap: '' }])}
          onSssSil={(indeks) => setSssListesi((onceki) => onceki.filter((_, i) => i !== indeks))}
          onKaydet={() => {
            if (taslakKayit) onKaydet(seciliOge, taslakKayit);
          }}
          onKapat={() => setDuzenlemeAcik(false)}
        />
      )}
    </div>
  );
};
