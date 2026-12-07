import React, { useState } from 'react';
import { ShieldCheck, KeyRound, AlertCircle, X } from 'lucide-react';
import { yonetimKritikOtpDogrula } from '@/src/MalzemeCekmeceleri/Kimlik/yonetimKimlikServisi';

interface OtpDogrulamaModaliProps {
  acikMi: boolean;
  baslik: string;
  aciklama: string;
  onKapat: () => void;
  onOnaylandi: () => void | Promise<void>;
}

export const OtpDogrulamaModali: React.FC<OtpDogrulamaModaliProps> = ({
  acikMi,
  baslik,
  aciklama,
  onKapat,
  onOnaylandi,
}) => {
  const [kod, setKod] = useState('');
  const [hata, setHata] = useState('');
  const [isleniyor, setIsleniyor] = useState(false);

  if (!acikMi) return null;

  const dogrulaVeCalistir = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kod.trim()) {
      setHata('Lütfen Authenticator 6 haneli kodunu veya kurtarma kodunu giriniz.');
      return;
    }

    setHata('');
    setIsleniyor(true);
    const sonuc = await yonetimKritikOtpDogrula(kod);
    if (!sonuc.basarili) {
      setIsleniyor(false);
      setHata(sonuc.hata || 'Doğrulama kodu geçersiz.');
      return;
    }

    try {
      await onOnaylandi();
      setKod('');
      onKapat();
    } finally {
      setIsleniyor(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
      <div className="bg-[#180A1F] border border-amber-500/60 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-amber-300 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span>{baslik}</span>
          </h3>
          <button
            type="button"
            onClick={() => {
              setKod('');
              setHata('');
              onKapat();
            }}
            className="text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-gray-300 leading-relaxed">{aciklama}</p>

        <form onSubmit={dogrulaVeCalistir} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-gray-300 mb-1.5">
              Authenticator OTP veya Tek Kullanımlık Kurtarma Kodu
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-amber-400 absolute left-3 top-2.5" />
              <input
                type="text"
                autoFocus
                value={kod}
                onChange={(e) => {
                  setHata('');
                  setKod(e.target.value);
                }}
                placeholder="6 haneli kod veya kurtarma kodu"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#120614] border border-purple-800 text-white font-mono text-sm tracking-wider focus:outline-hidden focus:border-amber-400"
              />
            </div>
          </div>

          {hata && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-950/70 border border-rose-700 text-rose-200 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{hata}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-950">
            <button
              type="button"
              onClick={() => {
                setKod('');
                setHata('');
                onKapat();
              }}
              className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={isleniyor || !kod.trim()}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-purple-950 font-black cursor-pointer disabled:opacity-40"
            >
              {isleniyor ? 'Onaylanıyor...' : 'Doğrula ve İşlemi Tamamla'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
