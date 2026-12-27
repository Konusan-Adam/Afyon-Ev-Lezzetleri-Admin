import React from 'react';
import { Clock, PhoneCall, CheckCircle2, XCircle } from 'lucide-react';
import { type BasvuruDurumu } from '@/src/MalzemeCekmeceleri/IsOrtagiBasvurulari/isOrtagiBasvuruTipleri';

interface BasvuruDurumRozetiProps {
  durum: BasvuruDurumu;
  buyukMu?: boolean;
}

export const BasvuruDurumRozeti: React.FC<BasvuruDurumRozetiProps> = ({
  durum,
  buyukMu = false,
}) => {
  const yapilandirma = (() => {
    switch (durum) {
      case 'bekliyor':
        return {
          etiket: 'Bekliyor',
          ikon: Clock,
          sinif: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        };
      case 'iletisime_gecildi':
        return {
          etiket: 'İletişime Geçildi',
          ikon: PhoneCall,
          sinif: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
        };
      case 'onaylandi':
        return {
          etiket: 'Onaylandı',
          ikon: CheckCircle2,
          sinif: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        };
      case 'reddedildi':
        return {
          etiket: 'Reddedildi',
          ikon: XCircle,
          sinif: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
        };
      default:
        return {
          etiket: 'Bekliyor',
          ikon: Clock,
          sinif: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
        };
    }
  })();

  const Ikon = yapilandirma.ikon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold rounded-xl border ${yapilandirma.sinif} ${
        buyukMu ? 'px-3 py-1.5 text-xs' : 'px-2 py-0.5 text-[11px]'
      }`}
    >
      <Ikon className={buyukMu ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'} />
      <span>{yapilandirma.etiket}</span>
    </span>
  );
};
