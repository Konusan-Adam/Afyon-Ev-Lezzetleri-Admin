import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  aiIleUrunSeoUret,
  botlaraHaberVerApi,
  seoAyarlariniKaydet,
  seoKaydiKaydet,
  useCanliSeoMerkezi,
} from '@/src/MalzemeCekmeceleri/Seo/seoServisi';
import type {
  SeoAyarlari,
  SeoDurumu,
  SeoUrunBirlesimi,
  UrunSeoKaydi,
} from '@/src/MalzemeCekmeceleri/Seo/seoTipleri';
import { guvenliUrlDogrula, turkceSlugOlustur } from '@/src/MalzemeCekmeceleri/Seo/seoYardimcisi';
import { SeoUrunListesiKarti } from './SeoUrunListesiKarti';
import { SeoOnizlemeVeDuzenlePaneli } from './SeoOnizlemeVeDuzenlePaneli';
import { SeoAyarlarKarti } from './SeoAyarlarKarti';
import { SeoAjanKomutlariKarti } from './SeoAjanKomutlariKarti';

type SeoAltSekme = 'urunler' | 'ayarlar' | 'komutlar';

const ALT_SEKMELER: { id: SeoAltSekme; etiket: string }[] = [
  { id: 'urunler', etiket: 'Ürünler & Önizleme' },
  { id: 'ayarlar', etiket: 'Ayarlar & Bot Daveti' },
  { id: 'komutlar', etiket: 'Ajan Komutları' },
];

export const SeoMerkezi: React.FC = () => {
  const {
    urunBirlesimleri,
    ayarlar,
    yukleniyor,
    hata,
    tabloUyarisi,
    yenile,
    yerelKaydiGuncelle,
    yerelAyarlariGuncelle,
  } = useCanliSeoMerkezi();

  const [altSekme, setAltSekme] = useState<SeoAltSekme>('urunler');
  const [seciliUrunId, setSeciliUrunId] = useState<string | null>(null);
  const [arama, setArama] = useState('');
  const [filtre, setFiltre] = useState<'tumu' | SeoDurumu>('tumu');
  const [aiYukleniyor, setAiYukleniyor] = useState(false);
  const [kaydetYukleniyor, setKaydetYukleniyor] = useState(false);
  const [botYukleniyor, setBotYukleniyor] = useState(false);
  const [topluIslemYukleniyor, setTopluIslemYukleniyor] = useState(false);
  const [ayarKaydediliyor, setAyarKaydediliyor] = useState(false);
  const [bildirim, setBildirim] = useState<{ tip: 'basari' | 'hata'; metin: string } | null>(null);

  useEffect(() => {
    if (!seciliUrunId && urunBirlesimleri.length > 0) {
      setSeciliUrunId(urunBirlesimleri[0].urun.id);
    }
  }, [seciliUrunId, urunBirlesimleri]);

  const seciliOge = useMemo(
    () => urunBirlesimleri.find((o) => o.urun.id === seciliUrunId) || null,
    [urunBirlesimleri, seciliUrunId]
  );

  const istatistikler = useMemo(() => {
    const toplam = urunBirlesimleri.length;
    const hazir = urunBirlesimleri.filter((o) => o.puanSonucu.durum === 'hazir').length;
    const bildirildi = urunBirlesimleri.filter((o) => o.puanSonucu.durum === 'bildirildi').length;
    const eksik = urunBirlesimleri.filter((o) => o.puanSonucu.durum === 'eksik').length;
    const ortPuan =
      toplam > 0
        ? Math.round(
            urunBirlesimleri.reduce((t, o) => t + o.puanSonucu.puan, 0) / toplam
          )
        : 0;
    return { toplam, hazir, bildirildi, eksik, ortPuan };
  }, [urunBirlesimleri]);

  const tekUrunAiUret = async (oge: SeoUrunBirlesimi) => {
    setAiYukleniyor(true);
    setBildirim(null);
    try {
      const uretilen = await aiIleUrunSeoUret(oge.urun, oge.mutfak, ayarlar);
      const kayitli = await seoKaydiKaydet(oge.urun, oge.mutfak, uretilen, ayarlar).catch(
        () => uretilen
      );
      yerelKaydiGuncelle(kayitli);

      let mesaj = `"${oge.urun.baslik}" için yapay zeka SEO paketi hazırlandı.`;
      if (ayarlar.otomatik_bot_davet_aktif && ayarlar.indexnow_anahtari) {
        const siteUrl = guvenliUrlDogrula(ayarlar.site_url);
        const url = `${siteUrl}/urun-seo/${encodeURIComponent(kayitli.slug)}`;
        const botSonuc = await botlaraHaberVerApi([url], ayarlar).catch(() => null);
        if (botSonuc?.basarili) {
          const bildirilen = {
            ...kayitli,
            son_bot_bildirim_tarihi: botSonuc.tarih,
            son_bot_durumu: `HTTP ${botSonuc.durumKodu}`,
          };
          yerelKaydiGuncelle(bildirilen);
          await seoKaydiKaydet(oge.urun, oge.mutfak, bildirilen, ayarlar).catch(() => {});
          mesaj += ' Botlara otomatik haber verildi.';
        }
      }
      setBildirim({ tip: 'basari', metin: mesaj });
    } catch (err: unknown) {
      setBildirim({
        tip: 'hata',
        metin: err instanceof Error ? err.message : 'AI SEO üretimi başarısız oldu.',
      });
    } finally {
      setAiYukleniyor(false);
    }
  };

  const tekUrunKaydet = async (oge: SeoUrunBirlesimi, kayit: UrunSeoKaydi) => {
    setKaydetYukleniyor(true);
    setBildirim(null);
    try {
      const kayitli = await seoKaydiKaydet(oge.urun, oge.mutfak, kayit, ayarlar);
      yerelKaydiGuncelle(kayitli);
      setBildirim({ tip: 'basari', metin: `"${oge.urun.baslik}" SEO ayarları kaydedildi.` });
    } catch (err: unknown) {
      yerelKaydiGuncelle(kayit);
      setBildirim({
        tip: 'hata',
        metin:
          err instanceof Error
            ? `Canlı veritabanına yazılamadı (${err.message}). Önizleme güncellendi; api.php tablosunu kontrol edin.`
            : 'SEO kaydı kaydedilemedi.',
      });
    } finally {
      setKaydetYukleniyor(false);
    }
  };

  const tekUrunBotBildir = async (oge: SeoUrunBirlesimi, kayit: UrunSeoKaydi) => {
    setBotYukleniyor(true);
    setBildirim(null);
    try {
      const siteUrl = guvenliUrlDogrula(ayarlar.site_url);
      const url = `${siteUrl}/urun-seo/${encodeURIComponent(kayit.slug)}`;
      const sonuc = await botlaraHaberVerApi([url], ayarlar);
      if (sonuc.basarili) {
        const guncel = {
          ...kayit,
          son_bot_bildirim_tarihi: sonuc.tarih,
          son_bot_durumu: `HTTP ${sonuc.durumKodu}`,
        };
        yerelKaydiGuncelle(guncel);
        await seoKaydiKaydet(oge.urun, oge.mutfak, guncel, ayarlar).catch(() => {});
        setBildirim({ tip: 'basari', metin: sonuc.mesaj });
      } else {
        setBildirim({ tip: 'hata', metin: sonuc.mesaj });
      }
    } catch (err: unknown) {
      setBildirim({
        tip: 'hata',
        metin: err instanceof Error ? err.message : 'Bot bildirimi gönderilemedi.',
      });
    } finally {
      setBotYukleniyor(false);
    }
  };

  const topluEksikleriUret = async () => {
    const eksikler = urunBirlesimleri
      .filter((o) => o.puanSonucu.durum === 'eksik' && !o.kayit?.kilitli_mi)
      .slice(0, 10);

    if (eksikler.length === 0) return;

    setTopluIslemYukleniyor(true);
    setBildirim(null);
    let basarili = 0;
    let sonHata = '';

    for (const oge of eksikler) {
      try {
        const uretilen = await aiIleUrunSeoUret(oge.urun, oge.mutfak, ayarlar);
        const kayitli = await seoKaydiKaydet(oge.urun, oge.mutfak, uretilen, ayarlar).catch(
          () => uretilen
        );
        yerelKaydiGuncelle(kayitli);
        basarili += 1;
      } catch (err: unknown) {
        sonHata = err instanceof Error ? err.message : 'Bilinmeyen hata';
        break;
      }
    }

    setTopluIslemYukleniyor(false);
    if (basarili > 0) {
      setBildirim({
        tip: sonHata ? 'hata' : 'basari',
        metin: sonHata
          ? `${basarili} ürün üretildi, sonra durdu: ${sonHata}`
          : `${basarili} ürün için yapay zeka SEO paketi oluşturuldu.`,
      });
    } else {
      setBildirim({ tip: 'hata', metin: sonHata || 'Toplu SEO üretimi tamamlanamadı.' });
    }
  };

  const topluBotlaraBildir = async () => {
    if (urunBirlesimleri.length === 0) return;
    setTopluIslemYukleniyor(true);
    setBildirim(null);
    try {
      const siteUrl = guvenliUrlDogrula(ayarlar.site_url);
      const urller = urunBirlesimleri.map((o) => {
        const slug =
          o.kayit?.slug || turkceSlugOlustur(`${o.urun.baslik}-${o.urun.id.slice(0, 6)}`);
        return `${siteUrl}/urun-seo/${encodeURIComponent(slug)}`;
      });
      const sonuc = await botlaraHaberVerApi(urller, ayarlar);
      setBildirim({ tip: sonuc.basarili ? 'basari' : 'hata', metin: sonuc.mesaj });
    } catch (err: unknown) {
      setBildirim({
        tip: 'hata',
        metin: err instanceof Error ? err.message : 'Toplu bot bildirimi gönderilemedi.',
      });
    } finally {
      setTopluIslemYukleniyor(false);
    }
  };

  const ayarlariKaydet = async (yeniAyar: SeoAyarlari) => {
    setAyarKaydediliyor(true);
    setBildirim(null);
    try {
      const kayitli = await seoAyarlariniKaydet(yeniAyar);
      yerelAyarlariGuncelle(kayitli);
      setBildirim({ tip: 'basari', metin: 'SEO ve bot karşılama ayarları kaydedildi.' });
    } catch (err: unknown) {
      yerelAyarlariGuncelle(yeniAyar);
      setBildirim({
        tip: 'hata',
        metin:
          err instanceof Error
            ? `Ayarlar sunucu belleğine uygulandı ancak veritabanına yazılamadı: ${err.message}`
            : 'SEO ayarları kaydedilemedi.',
      });
    } finally {
      setAyarKaydediliyor(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Özet Satırı */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4">
          <div className="text-[11px] text-gray-400">Toplam Ürün</div>
          <div className="text-2xl font-extrabold text-white tabular-nums mt-1">
            {istatistikler.toplam}
          </div>
        </div>
        <div className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4">
          <div className="text-[11px] text-gray-400">Ortalama SEO Puanı</div>
          <div className="text-2xl font-extrabold text-amber-300 tabular-nums mt-1">
            {istatistikler.ortPuan}
            <span className="text-sm text-gray-400 font-normal">/100</span>
          </div>
        </div>
        <div className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4">
          <div className="text-[11px] text-gray-400">Hazır / Bildirilen</div>
          <div className="text-2xl font-extrabold text-emerald-300 tabular-nums mt-1">
            {istatistikler.hazir + istatistikler.bildirildi}
          </div>
        </div>
        <div className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4">
          <div className="text-[11px] text-gray-400">SEO Eksik</div>
          <div className="text-2xl font-extrabold text-rose-300 tabular-nums mt-1">
            {istatistikler.eksik}
          </div>
        </div>
      </section>

      {/* Alt Sekmeler */}
      <div className="flex items-center justify-between gap-3 overflow-x-auto pb-1">
        <div className="flex items-center gap-1.5">
          {ALT_SEKMELER.map((sekme) => {
            const aktif = altSekme === sekme.id;
            return (
              <button
                key={sekme.id}
                type="button"
                onClick={() => setAltSekme(sekme.id)}
                className={`h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  aktif
                    ? 'bg-amber-500 text-purple-950'
                    : 'bg-[#1A0A1D] text-gray-300 border border-[#3E1646] hover:text-white'
                }`}
              >
                {sekme.etiket}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => void yenile()}
          disabled={yukleniyor}
          className="h-9 px-3 rounded-xl bg-[#1A0A1D] hover:bg-[#27102B] text-gray-200 border border-[#3E1646] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${yukleniyor ? 'animate-spin' : ''}`} />
          <span>Yenile</span>
        </button>
      </div>

      {/* Uyarı ve Bildirimler */}
      {tabloUyarisi && (
        <div className="rounded-xl bg-amber-950/40 border border-amber-700/50 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <span>{tabloUyarisi}</span>
        </div>
      )}

      {hata && (
        <div className="rounded-xl bg-rose-950/40 border border-rose-700/50 px-4 py-3 text-xs text-rose-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{hata}</span>
        </div>
      )}

      {bildirim && (
        <div
          className={`rounded-xl px-4 py-3 text-xs flex items-start gap-2.5 border ${
            bildirim.tip === 'basari'
              ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-200'
              : 'bg-rose-950/40 border-rose-700/50 text-rose-200'
          }`}
        >
          {bildirim.tip === 'basari' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          )}
          <span>{bildirim.metin}</span>
        </div>
      )}

      {/* İçerik */}
      {altSekme === 'urunler' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-4 min-w-0">
            <SeoUrunListesiKarti
              ogeler={urunBirlesimleri}
              seciliUrunId={seciliUrunId}
              arama={arama}
              filtre={filtre}
              topluIslemYukleniyor={topluIslemYukleniyor}
              onAramaDegistir={setArama}
              onFiltreDegistir={setFiltre}
              onUrunSec={setSeciliUrunId}
              onTopluAiUret={() => void topluEksikleriUret()}
              onTopluBotBildir={() => void topluBotlaraBildir()}
            />
          </div>
          <div className="xl:col-span-8 min-w-0">
            <SeoOnizlemeVeDuzenlePaneli
              seciliOge={seciliOge}
              ayarlar={ayarlar}
              aiYukleniyor={aiYukleniyor}
              kaydetYukleniyor={kaydetYukleniyor}
              botYukleniyor={botYukleniyor}
              onAiUret={(oge) => void tekUrunAiUret(oge)}
              onKaydet={(oge, kayit) => void tekUrunKaydet(oge, kayit)}
              onBotBildir={(oge, kayit) => void tekUrunBotBildir(oge, kayit)}
            />
          </div>
        </div>
      )}

      {altSekme === 'ayarlar' && (
        <SeoAyarlarKarti
          ayarlar={ayarlar}
          kaydediliyor={ayarKaydediliyor}
          onKaydet={(yeni) => void ayarlariKaydet(yeni)}
        />
      )}

      {altSekme === 'komutlar' && <SeoAjanKomutlariKarti />}
    </div>
  );
};
