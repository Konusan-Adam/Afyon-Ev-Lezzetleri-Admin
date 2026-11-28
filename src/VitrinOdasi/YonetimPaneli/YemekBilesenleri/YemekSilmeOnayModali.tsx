import React from 'react';
import { Trash2, X } from 'lucide-react';
import { Yemek } from '@/src/veritabani/VeriTipleri';

interface YemekSilmeOnayModaliProps {
  yemek: Yemek | null;
  siliniyorMu: boolean;
  onKapat: () => void;
  onOnayla: () => void;
}

export const YemekSilmeOnayModali: React.FC<YemekSilmeOnayModaliProps> = ({
  yemek,
  siliniyorMu,
  onKapat,
  onOnayla,
}) => {
  if (!yemek) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="w-full max-w-md bg-[#1B0922] border border-red-500/40 rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center shrink-0 border border-red-500/30">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Yemeği Menüden Kaldır</h3>
              <p className="text-[11px] text-purple-300">Menü ve vitrin listesi anında güncellenir.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onKapat}
            disabled={siliniyorMu}
            className="p-1.5 rounded-lg bg-purple-900/40 text-gray-300 hover:text-white cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-gray-200 leading-relaxed bg-[#120415] border border-purple-900/50 rounded-xl p-3">
          <span className="font-black text-amber-300">{yemek.baslik}</span> lezzetini menüden kalıcı olarak silmek istediğinize emin misiniz?
        </p>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onKapat}
            disabled={siliniyorMu}
            className="px-4 py-2 rounded-xl bg-purple-950/80 hover:bg-purple-900 text-gray-200 text-xs font-bold cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="button"
            onClick={onOnayla}
            disabled={siliniyorMu}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{siliniyorMu ? 'Siliniyor...' : 'Evet, Yemeği Sil'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
