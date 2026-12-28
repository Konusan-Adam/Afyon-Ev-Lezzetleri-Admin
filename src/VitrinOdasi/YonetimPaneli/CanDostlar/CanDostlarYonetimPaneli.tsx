import React, { useState, useEffect } from 'react';
import {
  PawPrint,
  RefreshCw,
  Stethoscope,
  Search,
  MessageSquare,
  Settings2,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useCanDostlar } from '@/src/MalzemeCekmeceleri/CanDostlar/useCanDostlar';
import { CanDostlarFonOzeti } from './CanDostlarFonOzeti';
import { CanDostlarTedaviListesi } from './CanDostlarTedaviListesi';
import { CanDostlarKayipListesi } from './CanDostlarKayipListesi';
import { CanDostlarYorumListesi } from './CanDostlarYorumListesi';
import { CanDostlarAyarKarti } from './CanDostlarAyarKarti';

type CanDostlarAltSekme = 'tedaviler' | 'kayip' | 'yorumlar' | 'ayarlar';

interface CanDostlarYonetimPaneliProps {
  onBekleyenSayisiDegisti?: (sayi: number) => void;
}

export const CanDostlarYonetimPaneli: React.FC<CanDostlarYonetimPaneliProps> = ({
  onBekleyenSayisiDegisti,
}) => {
  const [altSekme, setAltSekme] = useState<CanDostlarAltSekme>('tedaviler');
  const {
    fonOzeti,
    tedaviler,
    kayipIlanlari,
    yorumlar,
    yukleniyor,
    islemdekiId,
    hata,
    bildirim,
    toplamBekleyen,
    listeyiYenile,
    tedaviKarar,
    kayipKarar,
    yorumKarar,
  } = useCanDostlar();

  useEffect(() => {
    if (onBekleyenSayisiDegisti) {
      onBekleyenSayisiDegisti(toplamBekleyen);
    }
  }, [toplamBekleyen, onBekleyenSayisiDegisti]);

  const sekmeler: {
    id: CanDostlarAltSekme;
    etiket: string;
    ikon: React.ComponentType<{ className?: string }>;
    bekleyen?: number;
  }[] = [
    {
      id: 'tedaviler',
      etiket: 'Tedavi Başvuruları',
      ikon: Stethoscope,
      bekleyen: fonOzeti.bekleyen_tedavi + fonOzeti.bekleyen_guncelleme,
    },
    {
      id: 'kayip',
      etiket: 'Kayıp İlanları',
      ikon: Search,
      bekleyen: fonOzeti.bekleyen_kayip,
    },
    {
      id: 'yorumlar',
      etiket: 'Yorum & Cevaplar',
      ikon: MessageSquare,
      bekleyen: fonOzeti.bekleyen_yorum,
    },
    {
      id: 'ayarlar',
      etiket: 'Vitrin & Footer Ayarları',
      ikon: Settings2,
    },
  ];

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Üst Başlık */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[#34113B]">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-amber-500/20 border border-emerald-400/35 text-emerald-300 shadow-md">
            <PawPrint className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2 flex-wrap">
              <span>Afyon Can Dostlar Yönetimi</span>
              {toplamBekleyen > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-purple-950 font-black text-[11px] animate-pulse">
                  {toplamBekleyen} Bekleyen
                </span>
              )}
            </h2>
            <p className="text-xs text-purple-300">
              %{fonOzeti.komisyon_yuzdesi} yaralı hayvan tedavi fonu, kayıp hayvan ilanları, onaylı yorumlar ve footer vitrin metinleri.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void listeyiYenile()}
          disabled={yukleniyor}
          className="px-4 py-2.5 rounded-xl bg-[#200B29] hover:bg-[#2C0E38] border border-purple-800/50 text-gray-200 text-xs font-bold inline-flex items-center gap-2 cursor-pointer self-start lg:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${yukleniyor ? 'animate-spin' : ''}`} />
          <span>{yukleniyor ? 'Yenileniyor...' : 'Verileri Yenile'}</span>
        </button>
      </div>

      {/* Fon Özeti */}
      <CanDostlarFonOzeti ozet={fonOzeti} />

      {/* Alt Sekmeler */}
      <div className="flex items-center gap-1.5 overflow-x-auto p-1.5 rounded-2xl bg-[#180A1F] border border-[#3E1646]">
        {sekmeler.map((s) => {
          const Ikon = s.ikon;
          const aktif = altSekme === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setAltSekme(s.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                aktif
                  ? 'bg-amber-500 text-purple-950 font-black shadow'
                  : 'text-gray-400 hover:text-white hover:bg-purple-950/60'
              }`}
            >
              <Ikon className="w-3.5 h-3.5" />
              <span>{s.etiket}</span>
              {Boolean(s.bekleyen && s.bekleyen > 0) && (
                <span
                  className={`text-[10px] px-1.5 rounded-full font-black ${
                    aktif ? 'bg-purple-950/25 text-purple-950' : 'bg-amber-500 text-purple-950'
                  }`}
                >
                  {s.bekleyen}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {hata && (
        <div className="p-3.5 rounded-2xl bg-rose-950/80 border border-rose-600/50 text-rose-200 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{hata}</span>
        </div>
      )}

      {bildirim && (
        <div
          className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
            bildirim.tur === 'hata'
              ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
              : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
          }`}
        >
          {bildirim.tur === 'hata' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{bildirim.metin}</span>
        </div>
      )}

      {altSekme === 'tedaviler' && (
        <CanDostlarTedaviListesi
          tedaviler={tedaviler}
          islemdekiId={islemdekiId}
          onKarar={tedaviKarar}
        />
      )}

      {altSekme === 'kayip' && (
        <CanDostlarKayipListesi
          ilanlar={kayipIlanlari}
          islemdekiId={islemdekiId}
          onKarar={kayipKarar}
        />
      )}

      {altSekme === 'yorumlar' && (
        <CanDostlarYorumListesi
          yorumlar={yorumlar}
          islemdekiId={islemdekiId}
          onKarar={yorumKarar}
        />
      )}

      {altSekme === 'ayarlar' && <CanDostlarAyarKarti />}
    </div>
  );
};
