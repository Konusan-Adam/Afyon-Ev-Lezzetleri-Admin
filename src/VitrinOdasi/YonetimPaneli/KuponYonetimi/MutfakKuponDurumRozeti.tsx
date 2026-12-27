import React from 'react';
import { Clock, CheckCircle2, XCircle, Power } from 'lucide-react';
import { type MutfakKuponOnayDurumu } from '@/src/MalzemeCekmeceleri/MutfakKuponlari/mutfakKuponTipleri';

interface MutfakKuponDurumRozetiProps {
  onayDurumu: MutfakKuponOnayDurumu;
  aktif: boolean;
}

export const MutfakKuponDurumRozeti: React.FC<MutfakKuponDurumRozetiProps> = ({
  onayDurumu,
  aktif,
}) => {
  const durumYapisi: Record<
    MutfakKuponOnayDurumu,
    { etiket: string; sinif: string; ikon: React.ReactNode }
  > = {
    beklemede: {
      etiket: 'Onay Bekliyor',
      sinif: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      ikon: <Clock className="w-3 h-3" />,
    },
    onaylandi: {
      etiket: 'Onaylandı',
      sinif: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      ikon: <CheckCircle2 className="w-3 h-3" />,
    },
    reddedildi: {
      etiket: 'Reddedildi',
      sinif: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      ikon: <XCircle className="w-3 h-3" />,
    },
  };

  const secili = durumYapisi[onayDurumu] || durumYapisi.beklemede;

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${secili.sinif}`}
      >
        {secili.ikon}
        <span>{secili.etiket}</span>
      </span>

      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black border ${
          aktif && onayDurumu === 'onaylandi'
            ? 'bg-emerald-950/80 text-emerald-300 border-emerald-600/40'
            : 'bg-gray-900/80 text-gray-400 border-gray-700/50'
        }`}
      >
        <Power className="w-2.5 h-2.5" />
        <span>{aktif && onayDurumu === 'onaylandi' ? 'Yayında (Aktif)' : 'Durduruldu / Pasif'}</span>
      </span>
    </div>
  );
};
