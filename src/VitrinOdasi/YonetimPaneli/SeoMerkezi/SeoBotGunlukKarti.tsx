import React, { useEffect, useState } from 'react';
import { RefreshCw, ExternalLink, Trash2, Bot, Sparkles, Radio, AlertTriangle } from 'lucide-react';
import type { BotKarsilamaKaydi, OtopilotIslemKaydi } from '@/src/MalzemeCekmeceleri/Seo/seoTipleri';
import { otopilotGunlugunuGetir } from '@/src/MalzemeCekmeceleri/Seo/useSeoOtopilot';

interface SeoBotGunlukKartiProps {
  botZiyaretleri: BotKarsilamaKaydi[];
  onBotKayitlariniYenile: () => Promise<void>;
}

function tarihSaatBiçimle(iso: string): string {
  try {
    return new Date(iso).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const SeoBotGunlukKarti: React.FC<SeoBotGunlukKartiProps> = ({
  botZiyaretleri,
  onBotKayitlariniYenile,
}) => {
  const [gunluk, setGunluk] = useState<OtopilotIslemKaydi[]>(() => otopilotGunlugunuGetir());
  const [yenileniyor, setYenileniyor] = useState(false);

  useEffect(() => {
    const guncelle = (e: Event) => {
      const ozel = e as CustomEvent<OtopilotIslemKaydi[]>;
      if (Array.isArray(ozel.detail)) {
        setGunluk(ozel.detail);
      } else {
        setGunluk(otopilotGunlugunuGetir());
      }
    };
    window.addEventListener('afyon_seo_otopilot_olayi', guncelle);
    return () => window.removeEventListener('afyon_seo_otopilot_olayi', guncelle);
  }, []);

  const botYenile = async () => {
    setYenileniyor(true);
    try {
      await onBotKayitlariniYenile();
    } finally {
      setYenileniyor(false);
    }
  };

  const gunluguTemizle = () => {
    try {
      localStorage.removeItem('afyon_seo_otopilot_gunlugu_v1');
    } catch {}
    setGunluk([]);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
      {/* Gerçek Bot Ziyaretleri */}
      <section className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Bot className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Canlı Bot Karşılama Kayıtları</span>
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Google, Bing, ChatGPT, Perplexity ve sosyal medya tarayıcılarının gerçek ziyaretleri
            </p>
          </div>
          <button
            type="button"
            onClick={() => void botYenile()}
            disabled={yenileniyor}
            className="h-8 px-3 rounded-lg bg-[#130713] hover:bg-[#27102B] text-gray-200 border border-[#3E1646] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${yenileniyor ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-y border-[#3E1646]/70 py-2.5 text-[11px]">
          <span className="text-gray-400">Hızlı Bot Kapısı Testi:</span>
          {['/sitemap.xml', '/robots.txt', '/llms.txt'].map((yol) => (
            <a
              key={yol}
              href={yol}
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-300 hover:underline font-mono flex items-center gap-1 whitespace-nowrap"
            >
              <span>{yol}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          ))}
        </div>

        {botZiyaretleri.length === 0 ? (
          <div className="py-8 text-center space-y-1.5">
            <p className="text-xs text-gray-300 font-medium">
              Henüz kaydedilmiş arama motoru veya yapay zeka botu ziyareti yok.
            </p>
            <p className="text-[11px] text-gray-400 max-w-md mx-auto">
              Bir bot sitemap.xml, llms.txt veya ürün karşılama sayfasını okuduğunda bot adı ve adresi burada listelenir.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#3E1646]/70 max-h-[420px] overflow-y-auto -mx-1 px-1">
            {botZiyaretleri.map((kayit) => (
              <div key={kayit.id} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{kayit.botAdi}</div>
                  <div className="text-[11px] text-amber-300/90 font-mono truncate mt-0.5">
                    {kayit.yol}
                  </div>
                </div>
                <span className="text-[11px] text-gray-400 tabular-nums whitespace-nowrap shrink-0">
                  {tarihSaatBiçimle(kayit.tarih)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Otopilot İşlem Geçmişi */}
      <section className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Otopilot İşlem Günlüğü</span>
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Arka planda otomatik optimize edilen yemekler ve bot bildirimleri
            </p>
          </div>
          {gunluk.length > 0 && (
            <button
              type="button"
              onClick={gunluguTemizle}
              className="h-8 px-2.5 rounded-lg bg-[#130713] hover:bg-rose-950/50 text-gray-300 hover:text-rose-200 border border-[#3E1646] text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Temizle</span>
            </button>
          )}
        </div>

        {gunluk.length === 0 ? (
          <div className="py-10 text-center space-y-1.5">
            <p className="text-xs text-gray-300 font-medium">
              Henüz otomatik otopilot işlemi kaydedilmedi.
            </p>
            <p className="text-[11px] text-gray-400 max-w-md mx-auto">
              Yeni yemek eklendiğinde veya mevcut bir ürün değiştiğinde otopilot burada yaptığı iyileştirmeleri raporlar.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#3E1646]/70 max-h-[460px] overflow-y-auto -mx-1 px-1">
            {gunluk.map((satir) => {
              const ikon =
                satir.adim === 'bot_davet' ? (
                  <Radio className="w-3.5 h-3.5 text-sky-300 shrink-0 mt-0.5" />
                ) : satir.adim === 'hata' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-300 shrink-0 mt-0.5" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" />
                );

              const adimEtiketi =
                satir.adim === 'bot_davet'
                  ? 'Bot Bildirimi'
                  : satir.adim === 'hata'
                    ? 'Duraklatıldı'
                    : 'Otomatik AI';

              return (
                <div key={satir.id} className="py-2.5 flex items-start gap-2.5">
                  {ikon}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">
                        {satir.urunBaslik}
                      </span>
                      <span className="text-[11px] text-gray-400 tabular-nums whitespace-nowrap shrink-0">
                        {tarihSaatBiçimle(satir.tarih)}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-300 mt-0.5 leading-relaxed">
                      <span className="text-gray-400">{adimEtiketi} · </span>
                      {satir.mesaj}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
