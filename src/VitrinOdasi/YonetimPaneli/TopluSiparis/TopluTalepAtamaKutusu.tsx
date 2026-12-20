import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import type { AtanabilirMutfakSecenegi } from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisTipleri';

interface TopluTalepAtamaKutusuProps {
  talepId: string;
  eksikMiktar: number;
  birim: string;
  birimFiyat: number;
  atanabilirMutfaklar: AtanabilirMutfakSecenegi[];
  onAta: (param: {
    talepId: string;
    secenek: AtanabilirMutfakSecenegi;
    miktar: number;
    birimFiyat: number;
  }) => Promise<{ basarili: boolean; mesaj: string }>;
}

export const TopluTalepAtamaKutusu: React.FC<TopluTalepAtamaKutusuProps> = ({
  talepId,
  eksikMiktar,
  birim,
  birimFiyat,
  atanabilirMutfaklar,
  onAta,
}) => {
  const [secilenId, setSecilenId] = useState<string>(atanabilirMutfaklar[0]?.id || '');
  const [miktar, setMiktar] = useState<number>(eksikMiktar);
  const [islemde, setIslemde] = useState(false);
  const [sonucMesaji, setSonucMesaji] = useState<{ basarili: boolean; metin: string } | null>(null);

  useEffect(() => {
    setMiktar(eksikMiktar);
  }, [eksikMiktar]);

  useEffect(() => {
    if (!secilenId && atanabilirMutfaklar[0]?.id) {
      setSecilenId(atanabilirMutfaklar[0].id);
    }
  }, [atanabilirMutfaklar, secilenId]);

  if (eksikMiktar <= 0) return null;

  const atamayiGonder = async () => {
    const hedef = atanabilirMutfaklar.find((m) => m.id === secilenId);
    if (!hedef) {
      setSonucMesaji({ basarili: false, metin: 'Lütfen atanacak şube veya ticari mutfağı seçin.' });
      return;
    }
    const temizMiktar = Math.min(eksikMiktar, Math.max(1, Number(miktar || eksikMiktar)));
    setIslemde(true);
    setSonucMesaji(null);
    const sonuc = await onAta({ talepId, secenek: hedef, miktar: temizMiktar, birimFiyat });
    setIslemde(false);
    setSonucMesaji({ basarili: sonuc.basarili, metin: sonuc.mesaj });
  };

  return (
    <div className="pt-3 border-t border-purple-950/70 space-y-2">
      <div className="flex flex-col md:flex-row md:items-center gap-2">
        <select
          value={secilenId}
          onChange={(e) => setSecilenId(e.target.value)}
          className="flex-1 bg-[#120415] border border-purple-800/70 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
        >
          {atanabilirMutfaklar.length === 0 && <option value="">Uygun şube veya mutfak bulunamadı</option>}
          {atanabilirMutfaklar.map((m) => (
            <option key={`${m.tip}_${m.id}`} value={m.id}>{m.etiket}</option>
          ))}
        </select>

        <input
          type="number"
          min={1}
          max={eksikMiktar}
          value={miktar}
          onChange={(e) => setMiktar(Number(e.target.value) || 1)}
          className="w-24 bg-[#120415] border border-purple-800/70 rounded-xl px-3 py-2 text-xs text-white tabular-nums focus:outline-none focus:border-amber-400"
          aria-label="Atanacak miktar"
        />

        <button
          type="button"
          disabled={islemde || atanabilirMutfaklar.length === 0}
          onClick={() => void atamayiGonder()}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-purple-950 text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{islemde ? 'Atanıyor...' : `Eksik ${miktar} ${birim} Ata`}</span>
        </button>
      </div>
      {sonucMesaji && (
        <p className={`text-[11px] font-semibold ${sonucMesaji.basarili ? 'text-emerald-400' : 'text-rose-400'}`}>
          {sonucMesaji.metin}
        </p>
      )}
    </div>
  );
};
