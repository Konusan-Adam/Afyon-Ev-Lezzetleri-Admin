import React, { useState } from 'react';
import { AlertTriangle, Info, Flame, X } from 'lucide-react';
import {
  useCanliSistemUyariBandi,
  VurguTipi
} from '@/src/MalzemeCekmeceleri/useCanliSistemUyariBandi';

export const SistemUyariBandi: React.FC = () => {
  const { ayar } = useCanliSistemUyariBandi();
  const [kullaniciKapatti, setKullaniciKapatti] = useState<boolean>(false);

  if (!ayar.aktif_mi || !ayar.metin || kullaniciKapatti) {
    return null;
  }

  const stilGetir = (tip: VurguTipi) => {
    switch (tip) {
      case 'acil':
        return {
          arkaplan: 'bg-gradient-to-r from-red-700 via-rose-600 to-red-800 text-white border-rose-500/80',
          rozet: 'bg-white/20 text-white border-white/30',
          ikon: <Flame className="w-3.5 h-3.5 text-yellow-300 animate-bounce" />,
          etiket: 'ACİL SİSTEM BİLDİRİMİ',
        };
      case 'bilgi':
        return {
          arkaplan: 'bg-gradient-to-r from-blue-700 via-sky-600 to-blue-800 text-white border-sky-400/80',
          rozet: 'bg-white/20 text-white border-white/30',
          ikon: <Info className="w-3.5 h-3.5 text-sky-200" />,
          etiket: 'SİSTEM BİLGİLENDİRMESİ',
        };
      case 'uyari':
      default:
        return {
          arkaplan: 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white border-amber-400/80',
          rozet: 'bg-white/20 text-white border-white/30',
          ikon: <AlertTriangle className="w-3.5 h-3.5 text-amber-200 animate-pulse" />,
          etiket: 'CANLI TEST YAYINI',
        };
    }
  };

  const aktifStil = stilGetir(ayar.vurgu_tipi);

  return (
    <aside
      role="alert"
      aria-live="polite"
      className={`w-full py-2 px-3 sm:px-6 relative z-40 border-b shadow-md transition-colors duration-200 select-none overflow-hidden ${aktifStil.arkaplan}`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs">
        
        {/* Sol Sabit Rozet */}
        <div className="flex items-center gap-1.5 shrink-0 z-10 px-2 py-0.5 rounded-md border font-black text-[11px] tracking-wide backdrop-blur-xs shadow-xs"
             style={{ backgroundColor: 'rgba(0,0,0,0.18)' }}>
          {aktifStil.ikon}
          <span className="hidden sm:inline">{aktifStil.etiket}</span>
        </div>

        {/* Kayan Yazı Alanı */}
        <div className="flex-1 overflow-hidden relative mx-2 whitespace-nowrap">
          <div className="inline-block animate-kayan-serit font-black tracking-wide text-xs sm:text-[13px] leading-tight drop-shadow-xs">
            <span className="mx-4">{ayar.metin}</span>
            <span className="mx-4 text-white/50">•</span>
            <span className="mx-4">{ayar.metin}</span>
            <span className="mx-4 text-white/50">•</span>
            <span className="mx-4">{ayar.metin}</span>
          </div>
        </div>

        {/* Sağ: Kapatma Butonu */}
        <div className="shrink-0 z-10">
          <button
            type="button"
            onClick={() => setKullaniciKapatti(true)}
            title="Uyarı bandını gizle"
            className="p-1 rounded-md text-white/80 hover:text-white hover:bg-black/20 transition-colors cursor-pointer flex items-center justify-center"
            aria-label="Kapat"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

      <style>{`
        @keyframes seritKaydirma {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .animate-kayan-serit {
          display: inline-block;
          animation: seritKaydirma 24s linear infinite;
        }
        .animate-kayan-serit:hover {
          animation-play-state: paused;
        }
      `}</style>
    </aside>
  );
};
