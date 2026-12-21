import React, { useEffect, useState } from 'react';
import { Save, KeyRound, ExternalLink, RefreshCw } from 'lucide-react';
import type { SeoAyarlari } from '@/src/MalzemeCekmeceleri/Seo/seoTipleri';
import { rastgeleIndexNowAnahtariUret } from '@/src/MalzemeCekmeceleri/Seo/seoYardimcisi';

interface SeoAyarlarKartiProps {
  ayarlar: SeoAyarlari;
  kaydediliyor: boolean;
  onKaydet: (yeniAyar: SeoAyarlari) => void;
}

export const SeoAyarlarKarti: React.FC<SeoAyarlarKartiProps> = ({
  ayarlar,
  kaydediliyor,
  onKaydet,
}) => {
  const [form, setForm] = useState<SeoAyarlari>(ayarlar);

  useEffect(() => {
    setForm(ayarlar);
  }, [ayarlar]);

  const alanGuncelle = <K extends keyof SeoAyarlari>(alan: K, deger: SeoAyarlari[K]) => {
    setForm((onceki) => ({ ...onceki, [alan]: deger }));
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
      <section className="xl:col-span-2 rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-white">SEO ve Bot Karşılama Ayarları</h2>
          <button
            type="button"
            onClick={() => onKaydet(form)}
            disabled={kaydediliyor}
            className="h-9 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-purple-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{kaydediliyor ? 'Kaydediliyor...' : 'Ayarları Kaydet'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-gray-300">Canlı Site Adresi</span>
            <input
              type="url"
              value={form.site_url}
              onChange={(e) => alanGuncelle('site_url', e.target.value)}
              placeholder="https://afyonevlezzetleri.com.tr"
              className="h-10 px-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-gray-300">Marka Adı</span>
            <input
              type="text"
              value={form.marka_adi}
              onChange={(e) => alanGuncelle('marka_adi', e.target.value)}
              className="h-10 px-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-gray-300">Şehir Vurgusu</span>
            <input
              type="text"
              value={form.sehir_etiketi}
              onChange={(e) => alanGuncelle('sehir_etiketi', e.target.value)}
              className="h-10 px-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-gray-300">Google Search Console Doğrulama Kodu</span>
            <input
              type="text"
              value={form.google_search_console_meta}
              onChange={(e) => alanGuncelle('google_search_console_meta', e.target.value)}
              placeholder="content değerini yapıştırın"
              className="h-10 px-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-gray-300">IndexNow Anahtarı</span>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <KeyRound className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={form.indexnow_anahtari}
                onChange={(e) => alanGuncelle('indexnow_anahtari', e.target.value)}
                placeholder="Anahtar oluşturmak için sağdaki butona tıklayın"
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white font-mono"
              />
            </div>
            <button
              type="button"
              onClick={() => alanGuncelle('indexnow_anahtari', rastgeleIndexNowAnahtariUret())}
              className="h-10 px-3 rounded-xl bg-[#27102B] hover:bg-[#34153A] text-amber-300 border border-[#3E1646] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Anahtar Üret</span>
            </button>
          </div>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-gray-300">
            Bot Karşılama &amp; Yapay Zeka Özet Metni (llms.txt)
          </span>
          <textarea
            rows={3}
            value={form.bot_karsilama_metni}
            onChange={(e) => alanGuncelle('bot_karsilama_metni', e.target.value)}
            className="p-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white resize-y"
          />
        </label>

        <div className="flex flex-col sm:flex-row gap-4 pt-2 border-t border-[#3E1646]/70">
          <label className="flex items-center gap-2 text-xs text-gray-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.otomatik_ai_aktif}
              onChange={(e) => alanGuncelle('otomatik_ai_aktif', e.target.checked)}
              className="w-4 h-4 accent-amber-500"
            />
            <span>Yeni üründe otomatik AI SEO hazırla</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-gray-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.otomatik_bot_davet_aktif}
              onChange={(e) => alanGuncelle('otomatik_bot_davet_aktif', e.target.checked)}
              className="w-4 h-4 accent-amber-500"
            />
            <span>Kayıt sonrası botlara otomatik haber ver</span>
          </label>
        </div>
      </section>

      <section className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-5 space-y-3">
        <h2 className="text-sm font-bold text-white">Bot Kapısı Dosyaları</h2>
        <p className="text-xs text-gray-400 leading-relaxed">
          Arama motoru ve yapay zeka tarayıcılarının ürünleri eksiksiz okuması için canlı olarak sunulan dosyalar:
        </p>
        <div className="divide-y divide-[#3E1646]/70">
          {[
            { yol: '/sitemap.xml', aciklama: 'Dinamik ürün site haritası' },
            { yol: '/robots.txt', aciklama: 'Tarayıcı izin ve sitemap yönlendirmesi' },
            { yol: '/llms.txt', aciklama: 'Yapay zeka arama motoru ürün rehberi' },
            { yol: '/indexnow-anahtari.txt', aciklama: 'IndexNow doğrulama anahtarı' },
          ].map((dosya) => (
            <a
              key={dosya.yol}
              href={dosya.yol}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 flex items-center justify-between gap-2 text-xs hover:text-amber-300 transition-colors"
            >
              <div>
                <div className="font-mono font-bold text-amber-300">{dosya.yol}</div>
                <div className="text-[11px] text-gray-400 mt-0.5">{dosya.aciklama}</div>
              </div>
              <ExternalLink className="w-4 h-4 text-gray-400 shrink-0" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};
