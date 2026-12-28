import React from 'react';
import { Wallet, HeartHandshake, Banknote, Percent, Clock } from 'lucide-react';
import {
  canDostlarParaBicimle,
  type CanDostlarFonOzeti as CanDostlarFonOzetiVeri,
} from '@/src/MalzemeCekmeceleri/CanDostlar/canDostlarTipleri';

interface CanDostlarFonOzetiProps {
  ozet: CanDostlarFonOzetiVeri;
}

export const CanDostlarFonOzeti: React.FC<CanDostlarFonOzetiProps> = ({ ozet }) => {
  const toplamBekleyen =
    ozet.bekleyen_tedavi +
    ozet.bekleyen_kayip +
    ozet.bekleyen_yorum +
    ozet.bekleyen_guncelleme;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      <div className="p-3.5 rounded-2xl bg-[#190A20] border border-emerald-500/35">
        <div className="flex items-center justify-between text-xs text-emerald-300 font-bold">
          <span>Kalan Fon Bakiyesi</span>
          <Wallet className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="text-lg sm:text-xl font-black text-emerald-400 mt-1.5 tabular-nums">
          {canDostlarParaBicimle(ozet.kalan_bakiye)}
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-[#190A20] border border-[#3E1646]">
        <div className="flex items-center justify-between text-xs text-purple-200 font-bold">
          <span>Toplam Fon Havuzu</span>
          <HeartHandshake className="w-4 h-4 text-amber-400" />
        </div>
        <div className="text-lg sm:text-xl font-black text-white mt-1.5 tabular-nums">
          {canDostlarParaBicimle(ozet.toplam_fon)}
        </div>
        <p className="text-[10px] text-gray-400 mt-0.5 tabular-nums">
          Başlangıç: {canDostlarParaBicimle(ozet.baslangic_fon_destegi)}
        </p>
      </div>

      <div className="p-3.5 rounded-2xl bg-[#190A20] border border-sky-500/30">
        <div className="flex items-center justify-between text-xs text-sky-300 font-bold">
          <span>Ödenen Tedavi</span>
          <Banknote className="w-4 h-4 text-sky-400" />
        </div>
        <div className="text-lg sm:text-xl font-black text-sky-300 mt-1.5 tabular-nums">
          {canDostlarParaBicimle(ozet.toplam_odenen)}
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-[#190A20] border border-purple-500/30">
        <div className="flex items-center justify-between text-xs text-purple-200 font-bold">
          <span>Sipariş Katkısı</span>
          <Percent className="w-4 h-4 text-purple-400" />
        </div>
        <div className="text-lg sm:text-xl font-black text-white mt-1.5 tabular-nums">
          {canDostlarParaBicimle(ozet.siparis_fon_katkisi)}
        </div>
        <p className="text-[10px] text-purple-300 mt-0.5">
          Oran: %{ozet.komisyon_yuzdesi}
        </p>
      </div>

      <div className="p-3.5 rounded-2xl bg-[#190A20] border border-amber-500/35 col-span-2 lg:col-span-1">
        <div className="flex items-center justify-between text-xs text-amber-300 font-bold">
          <span>Onay Bekleyen</span>
          <Clock className="w-4 h-4 text-amber-400" />
        </div>
        <div className="text-lg sm:text-xl font-black text-amber-400 mt-1.5 tabular-nums">
          {toplamBekleyen}
        </div>
        <p className="text-[10px] text-gray-400 mt-0.5">
          Tedavi: {ozet.bekleyen_tedavi} • Kayıp: {ozet.bekleyen_kayip} • Yorum:{' '}
          {ozet.bekleyen_yorum}
        </p>
      </div>
    </div>
  );
};
