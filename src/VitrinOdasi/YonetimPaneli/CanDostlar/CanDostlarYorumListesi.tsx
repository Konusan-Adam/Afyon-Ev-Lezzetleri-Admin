import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  MessageSquare,
  CornerDownRight,
  Inbox,
  Loader2,
} from 'lucide-react';
import {
  type CanDostlarYorumKararIstegi,
  type CanDostlarYorumKaydi,
} from '@/src/MalzemeCekmeceleri/CanDostlar/canDostlarTipleri';
import { CanDostlarOnayRozeti } from './CanDostlarDurumRozeti';

interface CanDostlarYorumListesiProps {
  yorumlar: CanDostlarYorumKaydi[];
  islemdekiId: string | null;
  onKarar: (istek: CanDostlarYorumKararIstegi) => Promise<{ basarili: boolean }>;
}

const YorumKarti: React.FC<{
  yorum: CanDostlarYorumKaydi;
  islemde: boolean;
  onKarar: (istek: CanDostlarYorumKararIstegi) => Promise<{ basarili: boolean }>;
}> = ({ yorum, islemde, onKarar }) => {
  const [adminNotu, setAdminNotu] = useState<string>(yorum.admin_notu || '');

  return (
    <div className="p-4 rounded-2xl bg-[#190A20] border border-[#3E1646] space-y-3 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {yorum.ust_yorum_id ? (
            <CornerDownRight className="w-4 h-4 text-sky-400 shrink-0" />
          ) : (
            <MessageSquare className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span className="text-sm font-black text-white truncate">{yorum.yazar_adi}</span>
          {yorum.ust_yorum_id && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/30 font-bold">
              Cevap
            </span>
          )}
          {yorum.ilan_tipi && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-900/50 text-purple-200 border border-purple-700/40 font-bold">
              {yorum.ilan_tipi}
            </span>
          )}
        </div>
        <CanDostlarOnayRozeti durum={yorum.onay_durumu} />
      </div>

      <p className="text-xs text-gray-200 bg-[#14061A] p-3 rounded-xl border border-purple-950/80 whitespace-pre-wrap">
        {yorum.icerik}
      </p>

      <div>
        <input
          type="text"
          value={adminNotu}
          onChange={(e) => setAdminNotu(e.target.value)}
          placeholder="Yönetici notu (isteğe bağlı)..."
          className="w-full px-3 py-2 rounded-xl bg-[#120415] border border-purple-900/70 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={islemde}
          onClick={() =>
            void onKarar({
              id: yorum.id,
              onay_durumu: 'onaylandi',
              admin_notu: adminNotu,
            })
          }
          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-purple-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {islemde ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
          <span>Onayla & Yayınla</span>
        </button>

        <button
          type="button"
          disabled={islemde}
          onClick={() =>
            void onKarar({
              id: yorum.id,
              onay_durumu: 'reddedildi',
              admin_notu: adminNotu,
            })
          }
          className="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ml-auto"
        >
          <XCircle className="w-3.5 h-3.5" />
          <span>Reddet</span>
        </button>
      </div>
    </div>
  );
};

export const CanDostlarYorumListesi: React.FC<CanDostlarYorumListesiProps> = ({
  yorumlar,
  islemdekiId,
  onKarar,
}) => {
  const [filtre, setFiltre] = useState<'tum' | 'beklemede' | 'onaylandi' | 'reddedildi'>('tum');

  const filtrelenmis = useMemo(() => {
    return yorumlar.filter((y) => filtre === 'tum' || y.onay_durumu === filtre);
  }, [yorumlar, filtre]);

  const filtreler = [
    { id: 'tum' as const, etiket: 'Tümü', sayi: yorumlar.length },
    {
      id: 'beklemede' as const,
      etiket: 'Onay Bekliyor',
      sayi: yorumlar.filter((y) => y.onay_durumu === 'beklemede').length,
    },
    {
      id: 'onaylandi' as const,
      etiket: 'Onaylandı',
      sayi: yorumlar.filter((y) => y.onay_durumu === 'onaylandi').length,
    },
    {
      id: 'reddedildi' as const,
      etiket: 'Reddedildi',
      sayi: yorumlar.filter((y) => y.onay_durumu === 'reddedildi').length,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5 overflow-x-auto p-2.5 rounded-2xl bg-[#15071B] border border-[#3E1646]">
        {filtreler.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFiltre(f.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
              filtre === f.id
                ? 'bg-amber-500 text-purple-950 font-black'
                : 'text-gray-400 hover:text-white hover:bg-purple-950/60'
            }`}
          >
            <span>{f.etiket}</span>
            <span className="text-[10px] px-1.5 rounded-full bg-black/20">{f.sayi}</span>
          </button>
        ))}
      </div>

      {filtrelenmis.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[#15071B] border border-[#3E1646] text-center flex flex-col items-center gap-2.5">
          <Inbox className="w-8 h-8 text-purple-400" />
          <p className="text-sm font-bold text-white">Henüz Yorum veya Cevap Yok</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtrelenmis.map((yorum) => (
            <YorumKarti
              key={yorum.id}
              yorum={yorum}
              islemde={islemdekiId === yorum.id}
              onKarar={onKarar}
            />
          ))}
        </div>
      )}
    </div>
  );
};
