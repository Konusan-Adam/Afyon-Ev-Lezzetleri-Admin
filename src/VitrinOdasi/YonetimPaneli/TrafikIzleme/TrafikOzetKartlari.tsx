import React from 'react';
import { Users, Bot, LogIn, MousePointerClick } from 'lucide-react';
import type { CanliTrafikRaporu } from './TrafikTipleri';

interface TrafikOzetKartlariProps {
  ozet: CanliTrafikRaporu['ozet'];
  cihazDagilimi: CanliTrafikRaporu['cihazDagilimi'];
}

function sureKisalt(saniye: number): string {
  if (saniye < 60) return `${saniye} sn`;
  const dk = Math.floor(saniye / 60);
  const kalan = saniye % 60;
  return `${dk} dk ${kalan} sn`;
}

export const TrafikOzetKartlari: React.FC<TrafikOzetKartlariProps> = ({ ozet, cihazDagilimi }) => {
  const toplamGiris = ozet.toplamGirisMusteri + ozet.toplamGirisBot;
  const botOrani = toplamGiris > 0 ? Math.round((ozet.toplamGirisBot / toplamGiris) * 100) : 0;
  const mobilSayisi = cihazDagilimi.find((c) => c.cihaz === 'Mobil')?.sayi || 0;
  const masaustuSayisi = cihazDagilimi.find((c) => c.cihaz === 'Masaüstü')?.sayi || 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
      <div className="bg-[#180A1F] border border-emerald-500/30 rounded-2xl p-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold text-emerald-300/90">Şu An Aktif Ziyaretçi</p>
          <p className="text-2xl font-black text-white mt-1 tabular-nums">{ozet.anlikAktifMusteri}</p>
          <p className="text-[10px] text-gray-400 mt-1">
            Vitrin: <span className="text-emerald-300 font-bold">{ozet.vitrinAktifSayisi}</span>
            {' • '}
            Yönetim: <span className="text-purple-300 font-bold">{ozet.yonetimAktifSayisi}</span>
          </p>
        </div>
        <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
          <Users className="w-5 h-5" />
        </div>
      </div>

      <div className="bg-[#180A1F] border border-amber-500/30 rounded-2xl p-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold text-amber-300/90">Şu An Aktif Bot / Tarayıcı</p>
          <p className="text-2xl font-black text-white mt-1 tabular-nums">{ozet.anlikAktifBot}</p>
          <p className="text-[10px] text-gray-400 mt-1">
            24s toplam bot: <span className="text-amber-300 font-bold">{ozet.toplamGirisBot}</span>
            {' • '}Pay: <span className="text-rose-300 font-bold">%{botOrani}</span>
          </p>
        </div>
        <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <Bot className="w-5 h-5" />
        </div>
      </div>

      <div className="bg-[#180A1F] border border-purple-700/40 rounded-2xl p-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold text-purple-300">Toplam Giriş / Çıkış</p>
          <p className="text-2xl font-black text-white mt-1 tabular-nums">
            {ozet.toplamGirisMusteri} <span className="text-sm text-gray-400 font-bold">/ {ozet.toplamCikis}</span>
          </p>
          <p className="text-[10px] text-gray-400 mt-1">
            Ort. kalış: <span className="text-amber-300 font-bold">{sureKisalt(ozet.ortalamaSureSn)}</span>
          </p>
        </div>
        <div className="w-11 h-11 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300">
          <LogIn className="w-5 h-5" />
        </div>
      </div>

      <div className="bg-[#180A1F] border border-cyan-500/30 rounded-2xl p-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold text-cyan-300">Tıklama & Cihaz Özeti</p>
          <p className="text-2xl font-black text-white mt-1 tabular-nums">{ozet.toplamTiklama}</p>
          <p className="text-[10px] text-gray-400 mt-1">
            Mobil: <span className="text-cyan-300 font-bold">{mobilSayisi}</span>
            {' • '}
            Masaüstü: <span className="text-purple-200 font-bold">{masaustuSayisi}</span>
          </p>
        </div>
        <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300">
          <MousePointerClick className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
