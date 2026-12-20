import React from 'react';
import { RefreshCw, Search } from 'lucide-react';
import {
  TOPLU_DURUM_SECENEKLERI,
  type TopluSiparisDurumu,
  type TopluSiparisTalebi,
} from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisTipleri';

interface TopluSiparisOzetCubuguProps {
  talepler: TopluSiparisTalebi[];
  durumFiltresi: 'tumu' | TopluSiparisDurumu;
  aramaMetni: string;
  yukleniyor: boolean;
  onDurumSec: (durum: 'tumu' | TopluSiparisDurumu) => void;
  onAramaDegistir: (deger: string) => void;
  onYenile: () => void;
}

export const TopluSiparisOzetCubugu: React.FC<TopluSiparisOzetCubuguProps> = ({
  talepler,
  durumFiltresi,
  aramaMetni,
  yukleniyor,
  onDurumSec,
  onAramaDegistir,
  onYenile,
}) => {
  const acikSayisi = talepler.filter((t) => t.durum === 'acik' || t.durum === 'kismi_alindi').length;
  const uretimSayisi = talepler.filter((t) => t.durum === 'hedef_doldu' || t.durum === 'uretimde').length;
  const toplamEksik = talepler
    .filter((t) => t.durum !== 'iptal' && t.durum !== 'teslim_edildi')
    .reduce((acc, t) => acc + Math.max(0, t.toplam_miktar - t.ustlenilen_miktar), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-[#180A1F] border border-[#3E1646] rounded-xl p-4">
          <span className="text-gray-400 block">Toplam İhale Talebi</span>
          <strong className="text-xl font-black text-white tabular-nums">{talepler.length}</strong>
        </div>
        <div className="bg-[#180A1F] border border-[#3E1646] rounded-xl p-4">
          <span className="text-gray-400 block">Açık / Kısmi Alınan</span>
          <strong className="text-xl font-black text-amber-300 tabular-nums">{acikSayisi}</strong>
        </div>
        <div className="bg-[#180A1F] border border-[#3E1646] rounded-xl p-4">
          <span className="text-gray-400 block">Dolmuş / Üretimde</span>
          <strong className="text-xl font-black text-cyan-300 tabular-nums">{uretimSayisi}</strong>
        </div>
        <div className="bg-[#180A1F] border border-[#3E1646] rounded-xl p-4">
          <span className="text-gray-400 block">Açıkta Kalan Toplam Miktar</span>
          <strong className="text-xl font-black text-rose-300 tabular-nums">{toplamEksik}</strong>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#180A1F] border border-[#3E1646] rounded-xl overflow-x-auto">
          <button
            type="button"
            onClick={() => onDurumSec('tumu')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              durumFiltresi === 'tumu' ? 'bg-amber-500 text-purple-950' : 'text-gray-400 hover:text-white'
            }`}
          >
            Tümü
          </button>
          {TOPLU_DURUM_SECENEKLERI.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onDurumSec(d.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                durumFiltresi === d.id ? 'bg-amber-500 text-purple-950' : 'text-gray-400 hover:text-white'
              }`}
            >
              {d.etiket}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={aramaMetni}
              onChange={(e) => onAramaDegistir(e.target.value)}
              placeholder="Ürün, müşteri veya adres ara..."
              className="w-full bg-[#180A1F] border border-[#3E1646] rounded-xl pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>
          <button
            type="button"
            onClick={onYenile}
            className="px-3.5 py-2 rounded-xl bg-[#180A1F] hover:bg-[#270F32] border border-[#3E1646] text-amber-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${yukleniyor ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
        </div>
      </div>
    </div>
  );
};
