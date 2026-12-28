import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  Banknote,
  ExternalLink,
  MapPin,
  Phone,
  Stethoscope,
  RefreshCw,
  Inbox,
  Loader2,
  Search,
} from 'lucide-react';
import {
  canDostlarParaBicimle,
  type CanDostlarTedaviKararIstegi,
  type CanDostlarTedaviKaydi,
} from '@/src/MalzemeCekmeceleri/CanDostlar/canDostlarTipleri';
import { CanDostlarOnayRozeti } from './CanDostlarDurumRozeti';

interface CanDostlarTedaviListesiProps {
  tedaviler: CanDostlarTedaviKaydi[];
  islemdekiId: string | null;
  onKarar: (istek: CanDostlarTedaviKararIstegi) => Promise<{ basarili: boolean }>;
}

const TedaviKarti: React.FC<{
  kayit: CanDostlarTedaviKaydi;
  islemde: boolean;
  onKarar: (istek: CanDostlarTedaviKararIstegi) => Promise<{ basarili: boolean }>;
}> = ({ kayit, islemde, onKarar }) => {
  const [odenenTutar, setOdenenTutar] = useState<string>(
    String(kayit.odenen_tutar || kayit.talep_edilen_tutar || 0)
  );
  const [dekontUrl, setDekontUrl] = useState<string>(kayit.dekont_url || '');
  const [adminNotu, setAdminNotu] = useState<string>(kayit.admin_notu || '');
  const [guncellemeyiOnayla, setGuncellemeyiOnayla] = useState<boolean>(
    Boolean(kayit.bekleyen_guncelleme_var)
  );

  const kararVer = (onayDurumu: 'onaylandi' | 'odendi' | 'reddedildi', guncellemeOnay?: boolean) => {
    void onKarar({
      id: kayit.id,
      onay_durumu: onayDurumu,
      odenen_tutar: Number(odenenTutar) || 0,
      dekont_url: dekontUrl,
      admin_notu: adminNotu,
      guncellemeyi_onayla: guncellemeOnay ?? guncellemeyiOnayla,
    });
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#190A20] border border-[#3E1646] space-y-3.5 shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {kayit.fotograf_url && (
            <img
              src={kayit.fotograf_url}
              alt={kayit.baslik}
              className="w-16 h-16 rounded-xl object-cover border border-purple-700/50 shrink-0 bg-[#120415]"
            />
          )}
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-white truncate">
                {kayit.baslik}
              </h3>
              <CanDostlarOnayRozeti durum={kayit.onay_durumu} />
              {kayit.bekleyen_guncelleme_var && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-500/25 text-purple-200 border border-purple-400/50 animate-pulse">
                  <RefreshCw className="w-3 h-3" />
                  <span>Kart Güncelleme Talebi</span>
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-300">
              {kayit.basvuran_adi && <span>Başvuran: {kayit.basvuran_adi}</span>}
              {kayit.telefon && (
                <a
                  href={`tel:${kayit.telefon}`}
                  className="inline-flex items-center gap-1 text-emerald-300 hover:underline"
                >
                  <Phone className="w-3 h-3" />
                  <span>{kayit.telefon}</span>
                </a>
              )}
              {kayit.klinik_adi && (
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <Stethoscope className="w-3 h-3" />
                  <span>{kayit.klinik_adi}</span>
                </span>
              )}
              {(kayit.ilce || kayit.mahalle || kayit.konum) && (
                <span className="inline-flex items-center gap-1 text-purple-300">
                  <MapPin className="w-3 h-3" />
                  <span>
                    {[kayit.ilce, kayit.mahalle, kayit.konum].filter(Boolean).join(' • ')}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="text-[10px] text-gray-400 block">Talep / Ödenen</span>
          <span className="text-sm font-black text-amber-300 tabular-nums block">
            {canDostlarParaBicimle(kayit.talep_edilen_tutar)}
          </span>
          {kayit.odenen_tutar > 0 && (
            <span className="text-[11px] font-bold text-emerald-300 tabular-nums block">
              Ödenen: {canDostlarParaBicimle(kayit.odenen_tutar)}
            </span>
          )}
        </div>
      </div>

      {kayit.aciklama && (
        <p className="text-xs text-gray-200 bg-[#14061A] p-3 rounded-xl border border-purple-950/80 whitespace-pre-wrap">
          {kayit.aciklama}
        </p>
      )}

      {kayit.bekleyen_guncelleme_var && (
        <div className="p-3 rounded-xl bg-purple-950/50 border border-purple-500/45 text-xs text-purple-100 space-y-2">
          <div className="font-black text-amber-300 flex items-center justify-between gap-2">
            <span>Bekleyen Kart Güncellemesi</span>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-purple-100 cursor-pointer">
              <input
                type="checkbox"
                checked={guncellemeyiOnayla}
                onChange={(e) => setGuncellemeyiOnayla(e.target.checked)}
                className="accent-amber-400"
              />
              <span>Kararla birlikte güncellemeyi onayla</span>
            </label>
          </div>
          {kayit.bekleyen_guncelleme_ozeti && (
            <p className="text-[11px] text-purple-200 break-words">
              {kayit.bekleyen_guncelleme_ozeti}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        {kayit.fatura_url && (
          <a
            href={kayit.fatura_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#14061A] border border-sky-500/40 text-sky-300 hover:bg-sky-950/40 font-bold"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Veteriner Faturası / Belge</span>
          </a>
        )}
        {kayit.dekont_url && (
          <a
            href={kayit.dekont_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#14061A] border border-emerald-500/40 text-emerald-300 hover:bg-emerald-950/40 font-bold"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Ödeme Dekontu</span>
          </a>
        )}
      </div>

      {/* Ödeme & Dekont & Admin Notu */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#34113B] text-xs">
        <div>
          <label className="text-[10px] font-bold text-purple-300 block mb-1">
            Ödenen Tutar (TL)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={odenenTutar}
            onChange={(e) => setOdenenTutar(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#120415] border border-purple-900/70 text-white focus:outline-none focus:border-amber-400"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold text-purple-300 block mb-1">
            Dekont URL
          </label>
          <input
            type="url"
            value={dekontUrl}
            onChange={(e) => setDekontUrl(e.target.value)}
            placeholder="https://.../dekont.pdf veya .jpg"
            className="w-full px-3 py-2 rounded-xl bg-[#120415] border border-purple-900/70 text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="text-[10px] font-bold text-purple-300 block mb-1">
            Yönetici Notu
          </label>
          <input
            type="text"
            value={adminNotu}
            onChange={(e) => setAdminNotu(e.target.value)}
            placeholder="Veteriner teyidi, ödeme tarihi veya red sebebi..."
            className="w-full px-3 py-2 rounded-xl bg-[#120415] border border-purple-900/70 text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {/* Karar Butonları */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          disabled={islemde}
          onClick={() => kararVer('onaylandi', kayit.bekleyen_guncelleme_var ? true : false)}
          className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {islemde ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
          <span>{kayit.bekleyen_guncelleme_var ? 'Onayla & Güncellemeyi Yayınla' : 'Onayla'}</span>
        </button>

        <button
          type="button"
          disabled={islemde}
          onClick={() => kararVer('odendi', guncellemeyiOnayla)}
          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-purple-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Banknote className="w-3.5 h-3.5" />
          <span>Ödendi İşaretle</span>
        </button>

        <button
          type="button"
          disabled={islemde}
          onClick={() => kararVer('reddedildi', false)}
          className="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ml-auto"
        >
          <XCircle className="w-3.5 h-3.5" />
          <span>Reddet</span>
        </button>
      </div>
    </div>
  );
};

export const CanDostlarTedaviListesi: React.FC<CanDostlarTedaviListesiProps> = ({
  tedaviler,
  islemdekiId,
  onKarar,
}) => {
  const [filtre, setFiltre] = useState<'tum' | 'beklemede' | 'onaylandi' | 'odendi' | 'reddedildi' | 'guncelleme'>('tum');
  const [arama, setArama] = useState<string>('');

  const filtrelenmis = useMemo(() => {
    const q = arama.trim().toLowerCase();
    return tedaviler.filter((t) => {
      if (filtre === 'guncelleme' && !t.bekleyen_guncelleme_var) return false;
      if (filtre !== 'tum' && filtre !== 'guncelleme' && t.onay_durumu !== filtre) return false;
      if (!q) return true;
      return [t.baslik, t.basvuran_adi, t.klinik_adi, t.telefon, t.ilce, t.mahalle, t.aciklama]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [tedaviler, filtre, arama]);

  const filtreler = [
    { id: 'tum' as const, etiket: 'Tümü', sayi: tedaviler.length },
    {
      id: 'beklemede' as const,
      etiket: 'Beklemede',
      sayi: tedaviler.filter((t) => t.onay_durumu === 'beklemede').length,
    },
    {
      id: 'guncelleme' as const,
      etiket: 'Güncelleme Talebi',
      sayi: tedaviler.filter((t) => t.bekleyen_guncelleme_var).length,
    },
    {
      id: 'onaylandi' as const,
      etiket: 'Onaylandı',
      sayi: tedaviler.filter((t) => t.onay_durumu === 'onaylandi').length,
    },
    {
      id: 'odendi' as const,
      etiket: 'Ödendi',
      sayi: tedaviler.filter((t) => t.onay_durumu === 'odendi').length,
    },
    {
      id: 'reddedildi' as const,
      etiket: 'Reddedildi',
      sayi: tedaviler.filter((t) => t.onay_durumu === 'reddedildi').length,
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
            placeholder="Başlık, klinik, kişi ara..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#1F0A27] border border-[#3E1646] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {filtrelenmis.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[#15071B] border border-[#3E1646] text-center flex flex-col items-center gap-2.5">
          <Inbox className="w-8 h-8 text-purple-400" />
          <p className="text-sm font-bold text-white">Kayıtlı Tedavi Başvurusu Bulunamadı</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtrelenmis.map((kayit) => (
            <TedaviKarti
              key={kayit.id}
              kayit={kayit}
              islemde={islemdekiId === kayit.id}
              onKarar={onKarar}
            />
          ))}
        </div>
      )}
    </div>
  );
};
