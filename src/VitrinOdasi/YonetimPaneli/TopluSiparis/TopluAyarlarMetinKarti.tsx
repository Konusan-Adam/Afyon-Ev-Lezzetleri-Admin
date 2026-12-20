import React from 'react';
import { Type } from 'lucide-react';
import type { TopluSiparisAyarlari } from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisAyarTipleri';

interface TopluAyarlarMetinKartiProps {
  ayarlar: TopluSiparisAyarlari;
  onDegistir: <K extends keyof TopluSiparisAyarlari>(alan: K, deger: TopluSiparisAyarlari[K]) => void;
}

export const TopluAyarlarMetinKarti: React.FC<TopluAyarlarMetinKartiProps> = ({
  ayarlar,
  onDegistir,
}) => {
  const inputSinifi =
    'w-full bg-[#120415] border border-purple-900/70 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400';

  return (
    <section className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-purple-950/70">
        <div className="flex items-center gap-2">
          <Type className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-extrabold text-white">Genel Anahtar & Vitrin Metinleri</h3>
        </div>

        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
          <span className="text-xs font-bold text-gray-300">
            {ayarlar.aktif_mi ? 'Modül Vitrinde Açık' : 'Modül Vitrinde Kapalı'}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={ayarlar.aktif_mi}
            onClick={() => onDegistir('aktif_mi', !ayarlar.aktif_mi)}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
              ayarlar.aktif_mi ? 'bg-emerald-500' : 'bg-gray-700'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                ayarlar.aktif_mi ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Kart Başlığı</span>
          <input
            type="text"
            value={ayarlar.kartBaslik}
            onChange={(e) => onDegistir('kartBaslik', e.target.value)}
            className={inputSinifi}
          />
        </label>
        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Kart Alt Başlığı</span>
          <input
            type="text"
            value={ayarlar.kartAltBaslik}
            onChange={(e) => onDegistir('kartAltBaslik', e.target.value)}
            className={inputSinifi}
          />
        </label>
        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Kart Rozet Metni</span>
          <input
            type="text"
            value={ayarlar.kartRozetMetni}
            onChange={(e) => onDegistir('kartRozetMetni', e.target.value)}
            className={inputSinifi}
          />
        </label>
        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Kart Buton Metni</span>
          <input
            type="text"
            value={ayarlar.kartButonMetni}
            onChange={(e) => onDegistir('kartButonMetni', e.target.value)}
            className={inputSinifi}
          />
        </label>
        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Modal Başlığı</span>
          <input
            type="text"
            value={ayarlar.modalBaslik}
            onChange={(e) => onDegistir('modalBaslik', e.target.value)}
            className={inputSinifi}
          />
        </label>
        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Modal Alt Başlığı</span>
          <input
            type="text"
            value={ayarlar.modalAltBaslik}
            onChange={(e) => onDegistir('modalAltBaslik', e.target.value)}
            className={inputSinifi}
          />
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Kart Açıklaması</span>
          <textarea
            rows={2}
            value={ayarlar.kartAciklama}
            onChange={(e) => onDegistir('kartAciklama', e.target.value)}
            className={inputSinifi}
          />
        </label>
        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Onay Kutusu Metni</span>
          <textarea
            rows={2}
            value={ayarlar.onayKutusuMetni}
            onChange={(e) => onDegistir('onayKutusuMetni', e.target.value)}
            className={inputSinifi}
          />
        </label>
      </div>
    </section>
  );
};
