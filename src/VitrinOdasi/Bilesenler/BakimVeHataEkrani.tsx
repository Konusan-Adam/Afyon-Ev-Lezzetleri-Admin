import React from 'react';
import { Wrench, AlertTriangle, RotateCcw, Clock, CheckCircle2 } from 'lucide-react';

interface BakimVeHataEkraniProps {
  mod?: 'bakim' | 'hata';
  baslik?: string;
  mesaj?: string;
  tahminiSure?: string;
  hataKodu?: string;
  bildirildiMi?: boolean;
  onYenile?: () => void;
  onizlemeMi?: boolean;
}

export const BakimVeHataEkrani: React.FC<BakimVeHataEkraniProps> = ({
  mod = 'bakim',
  baslik,
  mesaj,
  tahminiSure = '10 - 15 dakika',
  hataKodu,
  bildirildiMi = false,
  onYenile,
  onizlemeMi = false,
}) => {
  const hataModuMu = mod === 'hata';
  const gosterilenBaslik =
    baslik || (hataModuMu ? 'Geçici Bir Sorun Oluştu' : 'Kısa Bir Bakımdayız');
  const gosterilenMesaj =
    mesaj ||
    (hataModuMu
      ? 'Ekran beklenmeyen bir sorun nedeniyle güvenli şekilde bakım moduna alındı. Ekibimize bilgi iletildi.'
      : 'Sizlere daha hızlı ve kesintisiz hizmet verebilmek için sistemimizde anlık iyileştirme yapıyoruz.');

  const yenileTiklandi = () => {
    if (onYenile) {
      onYenile();
      return;
    }
    window.location.reload();
  };

  return (
    <div
      className={`${
        onizlemeMi ? 'min-h-[260px] rounded-2xl border border-amber-500/30' : 'min-h-screen'
      } bg-[#0C020E] text-white flex items-center justify-center p-5 sm:p-6`}
    >
      <div className="max-w-md w-full bg-[#1C0722] border border-amber-500/40 rounded-2xl p-6 space-y-4 shadow-2xl text-center">
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto border ${
            hataModuMu
              ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
              : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
          }`}
        >
          {hataModuMu ? <AlertTriangle className="w-7 h-7" /> : <Wrench className="w-7 h-7" />}
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400/90">
            Afyon Ev Lezzetleri
          </p>
          <h2 className="text-xl font-black text-white">{gosterilenBaslik}</h2>
          <p className="text-xs sm:text-sm text-purple-200 leading-relaxed">{gosterilenMesaj}</p>
        </div>

        {!hataModuMu && tahminiSure && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold">
            <Clock className="w-3.5 h-3.5" />
            <span>Tahmini süre: {tahminiSure}</span>
          </div>
        )}

        {hataModuMu && (hataKodu || bildirildiMi) && (
          <div className="p-3 rounded-xl bg-[#120415] border border-purple-800/60 text-xs space-y-1">
            {bildirildiMi && (
              <div className="flex items-center justify-center gap-1.5 text-emerald-400 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Hata yönetimi otomatik olarak bilgilendirildi</span>
              </div>
            )}
            {hataKodu && (
              <div className="text-purple-300 font-mono text-[11px]">
                Referans Kodu: <span className="text-amber-300 font-bold">{hataKodu}</span>
              </div>
            )}
          </div>
        )}

        {!onizlemeMi && (
          <button
            type="button"
            onClick={yenileTiklandi}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-purple-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{hataModuMu ? 'Tekrar Dene / Ekranı Yenile' : 'Durumu Tekrar Kontrol Et'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
