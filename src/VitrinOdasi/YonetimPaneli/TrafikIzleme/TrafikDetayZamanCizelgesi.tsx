import React from 'react';
import { MousePointerClick } from 'lucide-react';

interface TrafikDetayZamanCizelgesiProps {
  etkilesimler: string[];
  saatBicimle: (ms?: number) => string;
}

const TIP_ETIKETLERI: Record<string, { ad: string; renk: string }> = {
  giris: { ad: 'Giriş', renk: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  sayfa: { ad: 'Sayfa', renk: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
  tiklama: { ad: 'Tıklama', renk: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  arama: { ad: 'Arama', renk: 'bg-purple-500/25 text-purple-200 border-purple-500/40' },
  sepet: { ad: 'Sepet', renk: 'bg-pink-500/20 text-pink-300 border-pink-500/40' },
  cikis: { ad: 'Çıkış', renk: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
};

export const TrafikDetayZamanCizelgesi: React.FC<TrafikDetayZamanCizelgesiProps> = ({
  etkilesimler,
  saatBicimle,
}) => {
  if (!etkilesimler.length) return null;

  const sirali = [...etkilesimler].reverse();

  return (
    <div>
      <p className="text-gray-300 font-bold mb-1.5 flex items-center gap-1.5">
        <MousePointerClick className="w-3.5 h-3.5 text-amber-400" />
        <span>Adım Adım Canlı Hareket & Tıklama Geçmişi (En Yeniden Eskiye)</span>
      </p>
      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
        {sirali.map((satir, idx) => {
          const parcalar = satir.split('|');
          const zamanMs = Number(parcalar[0]) || 0;
          const hamTip = parcalar[1] || 'tiklama';
          const sayfa = parcalar[2] || '/';
          const hedef = parcalar.slice(3).join('|') || '-';
          const rozet = TIP_ETIKETLERI[hamTip] || TIP_ETIKETLERI.tiklama;

          return (
            <div
              key={`${satir}_${idx}`}
              className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 bg-[#180A1F] border border-purple-900/50 rounded-lg px-2.5 py-1.5"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[10px] text-gray-400 shrink-0">
                  {saatBicimle(zamanMs)}
                </span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded border font-bold shrink-0 ${rozet.renk}`}>
                  {rozet.ad}
                </span>
                <span className="text-white font-medium truncate">{hedef}</span>
              </div>
              <span className="text-[10px] text-purple-300/80 font-mono truncate max-w-[180px] shrink-0">
                {sayfa}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
