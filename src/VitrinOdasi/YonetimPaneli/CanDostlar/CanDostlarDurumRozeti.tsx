import React from 'react';
import { Clock, CheckCircle2, XCircle, Banknote, Search, HeartHandshake } from 'lucide-react';
import {
  type CanDostlarIlanDurumu,
  type CanDostlarKayipOnayDurumu,
  type CanDostlarTedaviOnayDurumu,
} from '@/src/MalzemeCekmeceleri/CanDostlar/canDostlarTipleri';

export const CanDostlarOnayRozeti: React.FC<{
  durum: CanDostlarTedaviOnayDurumu | CanDostlarKayipOnayDurumu;
}> = ({ durum }) => {
  if (durum === 'odendi') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
        <Banknote className="w-3 h-3" />
        <span>Ödendi</span>
      </span>
    );
  }
  if (durum === 'onaylandi') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-sky-500/20 text-sky-300 border border-sky-400/40">
        <CheckCircle2 className="w-3 h-3" />
        <span>Onaylandı</span>
      </span>
    );
  }
  if (durum === 'reddedildi') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-500/20 text-rose-300 border border-rose-400/40">
        <XCircle className="w-3 h-3" />
        <span>Reddedildi</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-500/20 text-amber-300 border border-amber-400/40">
      <Clock className="w-3 h-3" />
      <span>Onay Bekliyor</span>
    </span>
  );
};

export const CanDostlarIlanDurumRozeti: React.FC<{ durum: CanDostlarIlanDurumu }> = ({ durum }) => {
  if (durum === 'bulundu') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
        <HeartHandshake className="w-3 h-3" />
        <span>Bulundu</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-orange-500/20 text-orange-300 border border-orange-400/40">
      <Search className="w-3 h-3" />
      <span>Kayıp</span>
    </span>
  );
};
