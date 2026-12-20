import React, { useState } from 'react';
import { Clock, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import type { TopluSiparisAyarlari } from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisAyarTipleri';

interface TopluAyarlarOperasyonKartiProps {
  ayarlar: TopluSiparisAyarlari;
  onDegistir: <K extends keyof TopluSiparisAyarlari>(alan: K, deger: TopluSiparisAyarlari[K]) => void;
}

export const TopluAyarlarOperasyonKarti: React.FC<TopluAyarlarOperasyonKartiProps> = ({
  ayarlar,
  onDegistir,
}) => {
  const [yeniSaat, setYeniSaat] = useState('');
  const inputSinifi =
    'w-full bg-[#120415] border border-purple-900/70 rounded-xl px-3 py-2 text-xs text-white tabular-nums focus:outline-none focus:border-amber-400';

  const saatEkle = () => {
    const temiz = yeniSaat.trim();
    if (!temiz || ayarlar.teslimSaatleri.includes(temiz)) return;
    onDegistir('teslimSaatleri', [...ayarlar.teslimSaatleri, temiz]);
    setYeniSaat('');
  };

  const saatGuncelle = (indeks: number, deger: string) => {
    const kopya = [...ayarlar.teslimSaatleri];
    kopya[indeks] = deger;
    onDegistir('teslimSaatleri', kopya);
  };

  const saatSil = (indeks: number) => {
    onDegistir(
      'teslimSaatleri',
      ayarlar.teslimSaatleri.filter((_, i) => i !== indeks)
    );
  };

  return (
    <section className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-purple-950/70">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-extrabold text-white">Operasyon, Süre & Finans Kuralları</h3>
        </div>

        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
          <span className="text-xs font-bold text-gray-300">
            Vitrinden Yemek Seçimi: {ayarlar.vitrindenYemekSecimiAktif ? 'Açık' : 'Kapalı'}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={ayarlar.vitrindenYemekSecimiAktif}
            onClick={() => onDegistir('vitrindenYemekSecimiAktif', !ayarlar.vitrindenYemekSecimiAktif)}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
              ayarlar.vitrindenYemekSecimiAktif ? 'bg-amber-500' : 'bg-gray-700'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                ayarlar.vitrindenYemekSecimiAktif ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">En Az Kaç Gün Önceden</span>
          <input
            type="number"
            min={0}
            max={90}
            value={ayarlar.enAzGunOnceden}
            onChange={(e) => onDegistir('enAzGunOnceden', Math.max(0, Number(e.target.value) || 0))}
            className={inputSinifi}
          />
        </label>

        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">İhale Zaman Aşımı Uyarısı (Saat)</span>
          <input
            type="number"
            min={1}
            max={168}
            value={ayarlar.ihaleZamanAsimiSaat}
            onChange={(e) =>
              onDegistir('ihaleZamanAsimiSaat', Math.max(1, Number(e.target.value) || 1))
            }
            className={inputSinifi}
          />
        </label>

        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Platform Komisyon Oranı (%)</span>
          <input
            type="number"
            min={0}
            max={100}
            step="0.5"
            value={ayarlar.komisyonOrani}
            onChange={(e) =>
              onDegistir('komisyonOrani', Math.min(100, Math.max(0, Number(e.target.value) || 0)))
            }
            className={inputSinifi}
          />
        </label>

        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Toplama & Teslimat Ücreti (₺)</span>
          <input
            type="number"
            min={0}
            step="1"
            value={ayarlar.teslimatToplamaUcreti}
            onChange={(e) =>
              onDegistir('teslimatToplamaUcreti', Math.max(0, Number(e.target.value) || 0))
            }
            className={inputSinifi}
          />
        </label>

        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Mutfak Başına Min. Pay Oranı (%)</span>
          <input
            type="number"
            min={1}
            max={100}
            value={ayarlar.mutfakBasinaMinPayOrani}
            onChange={(e) => {
              const yeniMin = Math.min(100, Math.max(1, Number(e.target.value) || 1));
              onDegistir('mutfakBasinaMinPayOrani', yeniMin);
              if (ayarlar.mutfakBasinaMaksPayOrani < yeniMin) {
                onDegistir('mutfakBasinaMaksPayOrani', yeniMin);
              }
            }}
            className={inputSinifi}
          />
        </label>

        <label className="space-y-1">
          <span className="text-gray-400 font-semibold">Mutfak Başına Maks. Pay Oranı (%)</span>
          <input
            type="number"
            min={ayarlar.mutfakBasinaMinPayOrani}
            max={100}
            value={ayarlar.mutfakBasinaMaksPayOrani}
            onChange={(e) =>
              onDegistir(
                'mutfakBasinaMaksPayOrani',
                Math.min(100, Math.max(ayarlar.mutfakBasinaMinPayOrani, Number(e.target.value) || 100))
              )
            }
            className={inputSinifi}
          />
        </label>
      </div>

      <div className="pt-3 border-t border-purple-950/70 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-purple-200">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>Teslimat Saat Pencereleri ({ayarlar.teslimSaatleri.length})</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {ayarlar.teslimSaatleri.map((saat, indeks) => (
            <div key={indeks} className="flex items-center gap-1.5">
              <input
                type="text"
                value={saat}
                onChange={(e) => saatGuncelle(indeks, e.target.value)}
                className={inputSinifi}
                aria-label={`Teslim saat penceresi ${indeks + 1}`}
              />
              <button
                type="button"
                onClick={() => saatSil(indeks)}
                className="p-2 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 cursor-pointer shrink-0"
                title="Saat penceresini sil"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 max-w-sm">
          <input
            type="text"
            value={yeniSaat}
            onChange={(e) => setYeniSaat(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                saatEkle();
              }
            }}
            placeholder="Yeni pencere (ör. 21:00 - 23:00)"
            className={inputSinifi}
          />
          <button
            type="button"
            onClick={saatEkle}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-purple-950 text-xs font-black flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ekle</span>
          </button>
        </div>
      </div>
    </section>
  );
};
