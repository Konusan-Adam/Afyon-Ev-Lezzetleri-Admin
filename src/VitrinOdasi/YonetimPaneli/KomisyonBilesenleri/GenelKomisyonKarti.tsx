import React from 'react';
import { Percent, Edit3, Plus } from 'lucide-react';
import { KomisyonAyarTipi } from '@/src/veritabani/VeriTipleri';

interface GenelKomisyonKartiProps {
  genelAyar?: KomisyonAyarTipi;
  onDuzenle: () => void;
}

export const GenelKomisyonKarti: React.FC<GenelKomisyonKartiProps> = ({
  genelAyar,
  onDuzenle,
}) => {
  const oran = genelAyar?.oran ?? 10;
  const sabit = genelAyar?.platformSabitUcret ?? 0;
  const giris = genelAyar?.girisUcreti ?? 0;

  return (
    <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2 text-white font-bold text-sm">
          <Percent className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Genel Platform Kuralı (Varsayılan)</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-purple-200 tabular-nums">
          <span>
            Komisyon: <strong className="text-amber-300">%{oran}</strong>
          </span>
          <span className="text-purple-500">·</span>
          <span>
            Sabit Bedel: <strong className="text-white">{sabit.toLocaleString('tr-TR')} ₺</strong>
          </span>
          <span className="text-purple-500">·</span>
          <span>
            Varsayılan Giriş Ücreti:{' '}
            <strong className="text-white">{giris.toLocaleString('tr-TR')} ₺</strong>
          </span>
          <span className="text-purple-500">·</span>
          <span className="text-gray-400">
            {genelAyar ? (genelAyar.aktif_mi ? 'Aktif' : 'Pasif') : 'Tanımlı değil (varsayılan %10)'}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onDuzenle}
        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#1C0722] font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
      >
        {genelAyar ? <Edit3 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
        <span>{genelAyar ? 'Genel Kuralı Düzenle' : 'Genel Kural Tanımla'}</span>
      </button>
    </div>
  );
};
