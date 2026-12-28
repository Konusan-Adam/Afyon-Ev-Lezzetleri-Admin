import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  HeartHandshake,
  MapPin,
  Phone,
  Search,
  Inbox,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  type CanDostlarIlanDurumu,
  type CanDostlarKayipIlani,
  type CanDostlarKayipKararIstegi,
  type CanDostlarKayipOnayDurumu,
} from '@/src/MalzemeCekmeceleri/CanDostlar/canDostlarTipleri';
import {
  CanDostlarIlanDurumRozeti,
  CanDostlarOnayRozeti,
} from './CanDostlarDurumRozeti';

interface CanDostlarKayipListesiProps {
  ilanlar: CanDostlarKayipIlani[];
  islemdekiId: string | null;
  onKarar: (istek: CanDostlarKayipKararIstegi) => Promise<{ basarili: boolean }>;
}

const KayipKarti: React.FC<{
  ilan: CanDostlarKayipIlani;
  islemde: boolean;
  onKarar: (istek: CanDostlarKayipKararIstegi) => Promise<{ basarili: boolean }>;
}> = ({ ilan, islemde, onKarar }) => {
  const [adminNotu, setAdminNotu] = useState<string>(ilan.admin_notu || '');

  const kararVer = (onayDurumu: CanDostlarKayipOnayDurumu, ilanDurumu: CanDostlarIlanDurumu) => {
    void onKarar({
      id: ilan.id,
      onay_durumu: onayDurumu,
      ilan_durumu: ilanDurumu,
      admin_notu: adminNotu,
    });
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#190A20] border border-[#3E1646] space-y-3 shadow-lg">
      <div className="flex items-start gap-3">
        {ilan.fotograf_url && (
          <img
            src={ilan.fotograf_url}
            alt={ilan.baslik}
            className="w-16 h-16 rounded-xl object-cover border border-purple-700/50 shrink-0 bg-[#120415]"
          />
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm sm:text-base font-black text-white truncate">
              {ilan.baslik}
            </h3>
            <CanDostlarOnayRozeti durum={ilan.onay_durumu} />
            <CanDostlarIlanDurumRozeti durum={ilan.ilan_durumu} />
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-300">
            {ilan.hayvan_turu && <span>Tür: {ilan.hayvan_turu}</span>}
            {ilan.cins && <span>Cins: {ilan.cins}</span>}
            {ilan.renk && <span>Renk: {ilan.renk}</span>}
            {ilan.sahibi_adi && <span>İlan Sahibi: {ilan.sahibi_adi}</span>}
            {ilan.telefon && (
              <a
                href={`tel:${ilan.telefon}`}
                className="inline-flex items-center gap-1 text-emerald-300 hover:underline"
              >
                <Phone className="w-3 h-3" />
                <span>{ilan.telefon}</span>
              </a>
            )}
          </div>

          {(ilan.ilce || ilan.mahalle || ilan.kayip_yeri) && (
            <div className="text-[11px] text-purple-300 inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 shrink-0" />
              <span>
                {[ilan.ilce, ilan.mahalle, ilan.kayip_yeri].filter(Boolean).join(' • ')}
              </span>
            </div>
          )}
        </div>
      </div>

      {ilan.aciklama && (
        <p className="text-xs text-gray-200 bg-[#14061A] p-3 rounded-xl border border-purple-950/80 whitespace-pre-wrap">
          {ilan.aciklama}
        </p>
      )}

      <div>
        <label className="text-[10px] font-bold text-purple-300 block mb-1">
          Yönetici Notu
        </label>
        <input
          type="text"
          value={adminNotu}
          onChange={(e) => setAdminNotu(e.target.value)}
          placeholder="Onay, bulundu bilgisi veya red açıklaması..."
          className="w-full px-3 py-2 rounded-xl bg-[#120415] border border-purple-900/70 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          disabled={islemde}
          onClick={() => kararVer('onaylandi', ilan.ilan_durumu)}
          className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {islemde ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
          <span>İlanı Onayla</span>
        </button>

        {ilan.ilan_durumu === 'kayip' ? (
          <button
            type="button"
            disabled={islemde}
            onClick={() => kararVer('onaylandi', 'bulundu')}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-purple-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <HeartHandshake className="w-3.5 h-3.5" />
            <span>Bulundu İşaretle</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={islemde}
            onClick={() => kararVer(ilan.onay_durumu === 'reddedildi' ? 'onaylandi' : ilan.onay_durumu, 'kayip')}
            className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Tekrar Kayıp Yap</span>
          </button>
        )}

        <button
          type="button"
          disabled={islemde}
          onClick={() => kararVer('reddedildi', ilan.ilan_durumu)}
          className="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ml-auto"
        >
          <XCircle className="w-3.5 h-3.5" />
          <span>Reddet</span>
        </button>
      </div>
    </div>
  );
};

export const CanDostlarKayipListesi: React.FC<CanDostlarKayipListesiProps> = ({
  ilanlar,
  islemdekiId,
  onKarar,
}) => {
  const [filtre, setFiltre] = useState<'tum' | 'beklemede' | 'onaylandi' | 'bulundu' | 'reddedildi'>('tum');
  const [arama, setArama] = useState<string>('');

  const filtrelenmis = useMemo(() => {
    const q = arama.trim().toLowerCase();
    return ilanlar.filter((k) => {
      if (filtre === 'bulundu' && k.ilan_durumu !== 'bulundu') return false;
      if (filtre !== 'tum' && filtre !== 'bulundu' && k.onay_durumu !== filtre) return false;
      if (!q) return true;
      return [k.baslik, k.hayvan_adi, k.hayvan_turu, k.cins, k.sahibi_adi, k.ilce, k.mahalle, k.kayip_yeri]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [ilanlar, filtre, arama]);

  const filtreler = [
    { id: 'tum' as const, etiket: 'Tümü', sayi: ilanlar.length },
    {
      id: 'beklemede' as const,
      etiket: 'Beklemede',
      sayi: ilanlar.filter((k) => k.onay_durumu === 'beklemede').length,
    },
    {
      id: 'onaylandi' as const,
      etiket: 'Yayında',
      sayi: ilanlar.filter((k) => k.onay_durumu === 'onaylandi').length,
    },
    {
      id: 'bulundu' as const,
      etiket: 'Bulundu',
      sayi: ilanlar.filter((k) => k.ilan_durumu === 'bulundu').length,
    },
    {
      id: 'reddedildi' as const,
      etiket: 'Reddedildi',
      sayi: ilanlar.filter((k) => k.onay_durumu === 'reddedildi').length,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-[#15071B] border border-[#3E1646]">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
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

        <div className="relative md:w-64">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="Hayvan, konum, sahip ara..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#1F0A27] border border-[#3E1646] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {filtrelenmis.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[#15071B] border border-[#3E1646] text-center flex flex-col items-center gap-2.5">
          <Inbox className="w-8 h-8 text-purple-400" />
          <p className="text-sm font-bold text-white">Kayıp Hayvan İlanı Bulunamadı</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtrelenmis.map((ilan) => (
            <KayipKarti
              key={ilan.id}
              ilan={ilan}
              islemde={islemdekiId === ilan.id}
              onKarar={onKarar}
            />
          ))}
        </div>
      )}
    </div>
  );
};
