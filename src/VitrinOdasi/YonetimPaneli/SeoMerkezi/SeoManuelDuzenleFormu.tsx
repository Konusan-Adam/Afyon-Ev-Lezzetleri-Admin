import React from 'react';
import { Save, X } from 'lucide-react';
import type { SeoSssOgesi } from '@/src/MalzemeCekmeceleri/Seo/seoTipleri';

interface SeoManuelDuzenleFormuProps {
  seoBaslik: string;
  seoAciklama: string;
  slug: string;
  anahtarMetni: string;
  gorselAlt: string;
  hikaye: string;
  sssListesi: SeoSssOgesi[];
  kaydetYukleniyor: boolean;
  onSeoBaslikDegistir: (v: string) => void;
  onSeoAciklamaDegistir: (v: string) => void;
  onSlugDegistir: (v: string) => void;
  onAnahtarMetniDegistir: (v: string) => void;
  onGorselAltDegistir: (v: string) => void;
  onHikayeDegistir: (v: string) => void;
  onSssGuncelle: (indeks: number, alan: 'soru' | 'cevap', deger: string) => void;
  onSssEkle: () => void;
  onSssSil: (indeks: number) => void;
  onKaydet: () => void;
  onKapat: () => void;
}

export const SeoManuelDuzenleFormu: React.FC<SeoManuelDuzenleFormuProps> = ({
  seoBaslik,
  seoAciklama,
  slug,
  anahtarMetni,
  gorselAlt,
  hikaye,
  sssListesi,
  kaydetYukleniyor,
  onSeoBaslikDegistir,
  onSeoAciklamaDegistir,
  onSlugDegistir,
  onAnahtarMetniDegistir,
  onGorselAltDegistir,
  onHikayeDegistir,
  onSssGuncelle,
  onSssEkle,
  onSssSil,
  onKaydet,
  onKapat,
}) => {
  return (
    <section className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3E1646]/70 pb-3">
        <div>
          <h3 className="text-sm font-bold text-white">İsteğe Bağlı Manuel Müdahale</h3>
          <p className="text-[11px] text-gray-400">
            Yapay zekanın ürettiği metni özel olarak değiştirmek isterseniz aşağıdan güncelleyebilirsiniz.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onKapat}
            className="h-9 px-3 rounded-xl bg-[#130713] hover:bg-[#27102B] text-gray-300 border border-[#3E1646] text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>Kapat</span>
          </button>
          <button
            type="button"
            onClick={onKaydet}
            disabled={kaydetYukleniyor}
            className="h-9 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-purple-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{kaydetYukleniyor ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-gray-300 flex items-center justify-between">
            <span>SEO Başlığı</span>
            <span className="text-[11px] text-gray-400 tabular-nums">{seoBaslik.length}/60</span>
          </span>
          <input
            type="text"
            value={seoBaslik}
            onChange={(e) => onSeoBaslikDegistir(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white focus:outline-none focus:border-amber-500/70"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-gray-300">URL Kısa Adı (Slug)</span>
          <input
            type="text"
            value={slug}
            onChange={(e) => onSlugDegistir(e.target.value)}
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
          onChange={(e) => onSeoAciklamaDegistir(e.target.value)}
          className="p-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white focus:outline-none focus:border-amber-500/70 resize-y"
        />
      </label>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-gray-300">Anahtar Kelimeler</span>
          <input
            type="text"
            value={anahtarMetni}
            onChange={(e) => onAnahtarMetniDegistir(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white focus:outline-none focus:border-amber-500/70"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-gray-300">Görsel Alt Metni</span>
          <input
            type="text"
            value={gorselAlt}
            onChange={(e) => onGorselAltDegistir(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white focus:outline-none focus:border-amber-500/70"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-gray-300">Şefin Bot Karşılama Hikayesi</span>
        <textarea
          rows={4}
          value={hikaye}
          onChange={(e) => onHikayeDegistir(e.target.value)}
          className="p-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white leading-relaxed focus:outline-none focus:border-amber-500/70 resize-y"
        />
      </label>

      <div className="space-y-2 border-t border-[#3E1646]/70 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-300">Sık Sorulan Sorular</span>
          <button
            type="button"
            onClick={onSssEkle}
            className="h-7 px-2.5 rounded-lg bg-[#27102B] hover:bg-[#34153A] text-amber-300 text-[11px] font-bold border border-[#3E1646] cursor-pointer"
          >
            + Soru Ekle
          </button>
        </div>
        {sssListesi.map((madde, indeks) => (
          <div
            key={indeks}
            className="p-3 rounded-xl bg-[#130713] border border-[#3E1646] space-y-2"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={madde.soru}
                onChange={(e) => onSssGuncelle(indeks, 'soru', e.target.value)}
                placeholder="Soru..."
                className="flex-1 h-9 px-2.5 rounded-lg bg-[#1A0A1D] border border-[#3E1646] text-xs text-white"
              />
              <button
                type="button"
                onClick={() => onSssSil(indeks)}
                className="h-9 px-2.5 rounded-lg text-[11px] text-rose-300 hover:bg-rose-950/50 cursor-pointer"
              >
                Sil
              </button>
            </div>
            <textarea
              rows={2}
              value={madde.cevap}
              onChange={(e) => onSssGuncelle(indeks, 'cevap', e.target.value)}
              placeholder="Cevap..."
              className="w-full p-2.5 rounded-lg bg-[#1A0A1D] border border-[#3E1646] text-xs text-gray-200 resize-y"
            />
          </div>
        ))}
      </div>
    </section>
  );
};
