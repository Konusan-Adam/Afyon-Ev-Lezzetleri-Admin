import React from 'react';
import { Power, Eye, EyeOff, RefreshCw, CheckCircle2, AlertTriangle, Palette } from 'lucide-react';
import { useIsOrtagiBasvuruAyari } from '@/src/MalzemeCekmeceleri/IsOrtagiBasvurulari/useIsOrtagiBasvuruAyari';

interface BasvuruVitrinAnahtariProps {
  onAyarlariAc?: () => void;
}

export const BasvuruVitrinAnahtari: React.FC<BasvuruVitrinAnahtariProps> = ({
  onAyarlariAc,
}) => {
  const { ayar, yukleniyor, kaydediliyor, hata, bildirim, durumDegistir, yenile } =
    useIsOrtagiBasvuruAyari();

  return (
    <div className="space-y-3">
      <div
        className={`rounded-2xl p-4 sm:p-5 border-2 transition-colors ${
          ayar.aktif_mi
            ? 'bg-emerald-950/25 border-emerald-500/45'
            : 'bg-rose-950/35 border-rose-500/55'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {ayar.aktif_mi ? (
                <Eye className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <EyeOff className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <h3 className="text-sm sm:text-base font-black text-white">
                Ana Vitrin Görünürlüğü (Açık / Kapalı)
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase ${
                  ayar.aktif_mi
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {yukleniyor ? 'Kontrol...' : ayar.aktif_mi ? 'VİTRİNDE AÇIK' : 'VİTRİNDE KAPALI'}
              </span>
            </div>
            <p className="text-xs text-purple-200/80">
              Kaynak:{' '}
              <span className="font-mono text-amber-300">
                genel_ayarlar / is_ortagi_basvuru_ayarlari
              </span>
              {ayar.guncellenme_tarihi &&
                ` • Son güncelleme: ${new Date(ayar.guncellenme_tarihi).toLocaleString('tr-TR')}`}
            </p>
            <p className="text-xs text-gray-300">
              {ayar.aktif_mi
                ? 'Açıkken ana vitrinde başvuru alanı görünür ve yeni başvurular alınır.'
                : 'Kapalıyken ana vitrinden gizlenir ve yeni başvuru alımı durdurulur. Mevcut başvuruları yönetmeye devam edebilirsin.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onAyarlariAc && (
              <button
                type="button"
                onClick={onAyarlariAc}
                className="px-3.5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-xs font-black text-amber-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Afiş & Metin Ayarları</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void yenile()}
              disabled={yukleniyor || kaydediliyor}
              className="px-3 py-2.5 rounded-xl bg-[#180A1F] hover:bg-[#270F32] border border-purple-800/70 text-xs font-bold text-gray-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${yukleniyor ? 'animate-spin' : ''}`} />
              <span>Yenile</span>
            </button>
            <button
              type="button"
              disabled={kaydediliyor || yukleniyor}
              onClick={() => void durumDegistir(!ayar.aktif_mi)}
              className={`px-5 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50 active:scale-95 ${
                ayar.aktif_mi
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-purple-950'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>
                {kaydediliyor
                  ? 'Kaydediliyor...'
                  : ayar.aktif_mi
                  ? 'Vitrinde Kapat'
                  : 'Vitrinde Aç'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {(bildirim || hata) && (
        <div
          className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
            hata || bildirim?.tur === 'hata'
              ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
              : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
          }`}
        >
          {hata || bildirim?.tur === 'hata' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{hata || bildirim?.metin}</span>
        </div>
      )}
    </div>
  );
};
