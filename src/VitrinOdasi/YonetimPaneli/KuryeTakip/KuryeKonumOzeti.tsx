import React from 'react';
import { Battery, ExternalLink, Gauge, MapPin, Navigation, Radio } from 'lucide-react';
import {
  googleHaritalarLinki,
  goreliZamanFormatla,
  type IslenmisKuryeKonumu,
  type KuryeDurumTipi,
  saatFormatla,
  sinyalDurumuHesapla,
} from '@/src/MalzemeCekmeceleri/Kurye/kuryeKonumYardimcisi';

interface KuryeKonumOzetiProps {
  konum?: IslenmisKuryeKonumu;
  kuryeDurumu?: KuryeDurumTipi;
  simdiMs: number;
  onHaritadaAc: () => void;
}

export const KuryeKonumOzeti: React.FC<KuryeKonumOzetiProps> = ({
  konum,
  kuryeDurumu,
  simdiMs,
  onHaritadaAc,
}) => {
  const durum = konum ? sinyalDurumuHesapla(konum.zamanMs, simdiMs) : 'yok';
  const etkinDurum = kuryeDurumu === 'molada' ? 'molada' : konum?.durum || kuryeDurumu;

  return (
    <div className="bg-[#130713] border border-purple-900/70 rounded-xl p-3 space-y-2 text-[11px]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-purple-200 font-bold flex items-center gap-1.5">
          <Radio
            className={`w-3.5 h-3.5 ${
              etkinDurum === 'molada'
                ? 'text-amber-400'
                : durum === 'canli'
                ? 'text-emerald-400 animate-pulse'
                : durum === 'eski'
                ? 'text-amber-400'
                : 'text-gray-500'
            }`}
          />
          <span>Anlık GPS Durumu</span>
        </span>
        <div className="flex items-center gap-1">
          {etkinDurum === 'molada' && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold border bg-amber-950 text-amber-300 border-amber-600">
              Molada
            </span>
          )}
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
              durum === 'canli'
                ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                : durum === 'eski'
                ? 'bg-amber-950 text-amber-300 border-amber-700'
                : 'bg-rose-950/70 text-rose-300 border-rose-800/80'
            }`}
          >
            {durum === 'canli' ? 'Canlı Sinyal' : durum === 'eski' ? 'Sinyal Eskidi' : 'Sinyal Yok'}
          </span>
        </div>
      </div>

      {konum ? (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-gray-300 tabular-nums">
            <span className="inline-flex items-center gap-1 text-amber-200 font-mono text-[10px]">
              <MapPin className="w-3 h-3 text-amber-400" />
              {konum.enlem.toFixed(5)}, {konum.boylam.toFixed(5)}
            </span>
            <span className="text-gray-400">
              {goreliZamanFormatla(konum.zamanMs, simdiMs)} • {saatFormatla(konum.zamanMs)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[10px] text-gray-300 tabular-nums">
            {konum.hizKmh !== undefined && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-950/80 border border-purple-800/60">
                <Gauge className="w-3 h-3 text-emerald-400" />
                {konum.hizKmh} km/s
              </span>
            )}
            {konum.bataryaYuzde !== undefined && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-950/80 border border-purple-800/60">
                <Battery className="w-3 h-3 text-amber-400" />
                %{konum.bataryaYuzde}
              </span>
            )}
            {konum.siparisId && (
              <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-700/60 text-amber-200">
                Sipariş: {konum.siparisId}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onHaritadaAc}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#7B258B] hover:bg-[#912EA3] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Navigation className="w-3 h-3" />
              <span>Konumu Canlı Haritada Aç</span>
            </button>
            <a
              href={googleHaritalarLinki(konum.enlem, konum.boylam)}
              target="_blank"
              rel="noopener noreferrer"
              className="py-1.5 px-2.5 rounded-lg bg-purple-950/90 hover:bg-purple-900 border border-purple-700 text-amber-300 font-bold text-[11px] inline-flex items-center gap-1 shrink-0"
              title="Google Haritalar'da Aç"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Harita</span>
            </a>
          </div>
        </>
      ) : (
        <p className="text-[11px] text-gray-400 leading-relaxed">
          Kurye uygulamasından henüz canlı GPS verisi gelmedi. Kurye nöbete/göreve başladığında konum otomatik görünür.
        </p>
      )}
    </div>
  );
};
