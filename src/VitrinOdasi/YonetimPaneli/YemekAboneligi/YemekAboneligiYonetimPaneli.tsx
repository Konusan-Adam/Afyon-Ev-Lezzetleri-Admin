import React, { useState } from 'react';
import { CalendarCheck2, Settings, ListChecks } from 'lucide-react';
import { useYemekAboneligiYonetimi } from '@/src/MalzemeCekmeceleri/YemekAboneligi/useYemekAboneligiYonetimi';
import { AbonelikAyarlarKarti } from './AbonelikAyarlarKarti';
import { AbonelikProgramlariListesi } from './AbonelikProgramlariListesi';

export const YemekAboneligiYonetimPaneli: React.FC = () => {
  const [altSekme, setAltSekme] = useState<'ayarlar' | 'programlar'>('ayarlar');
  const {
    ayarlar,
    ayarYukleniyor,
    ayarKaydediliyor,
    ayarKayitDurumu,
    ayarHatasi,
    ayarlariYukle,
    ayarlariKaydet,
    programlar,
    programYukleniyor,
    programHatasi,
    guncellenenProgramId,
    programlariYukle,
    durumMudahaleEt,
  } = useYemekAboneligiYonetimi();

  const bekleyenSayisi = programlar.filter((p) => p.durum === 'mutfak_onayi_bekliyor').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <CalendarCheck2 className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              Kişisel Yemek Aboneliği Yönetimi
            </h2>
            <p className="text-xs text-purple-200/80">
              Modülü tek tuşla açıp kapatın, öğün/indirim kurallarını düzenleyin ve tüm abonelik programlarını denetleyin.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#180A1F] border border-[#3E1646] text-xs font-bold">
          <button
            type="button"
            onClick={() => setAltSekme('ayarlar')}
            className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer ${
              altSekme === 'ayarlar'
                ? 'bg-amber-500 text-purple-950 font-black'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Modül & Kural Ayarları</span>
          </button>
          <button
            type="button"
            onClick={() => setAltSekme('programlar')}
            className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer ${
              altSekme === 'programlar'
                ? 'bg-amber-500 text-purple-950 font-black'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>Program Takip & Denetim ({programlar.length})</span>
            {bekleyenSayisi > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
                {bekleyenSayisi}
              </span>
            )}
          </button>
        </div>
      </div>

      {altSekme === 'ayarlar' ? (
        <AbonelikAyarlarKarti
          ayarlar={ayarlar}
          yukleniyor={ayarYukleniyor}
          kaydediliyor={ayarKaydediliyor}
          kayitDurumu={ayarKayitDurumu}
          hata={ayarHatasi}
          onKaydet={ayarlariKaydet}
          onYenile={() => void ayarlariYukle()}
        />
      ) : (
        <AbonelikProgramlariListesi
          programlar={programlar}
          yukleniyor={programYukleniyor}
          hata={programHatasi}
          guncellenenProgramId={guncellenenProgramId}
          onYenile={() => void programlariYukle()}
          onDurumGuncelle={durumMudahaleEt}
        />
      )}
    </div>
  );
};
