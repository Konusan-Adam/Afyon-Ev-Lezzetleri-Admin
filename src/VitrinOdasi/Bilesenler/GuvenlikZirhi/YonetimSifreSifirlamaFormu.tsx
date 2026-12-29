import React, { useEffect, useState } from 'react';
import { Phone, Lock, AlertCircle, CheckCircle2, KeyRound, Send } from 'lucide-react';
import { telefonMaskele } from '@/src/MalzemeCekmeceleri/Dogrulama/telefonDogrulayici';
import { yonetimOtpGonder, yonetimSifreSifirla } from '@/src/MalzemeCekmeceleri/Kimlik/yonetimKimlikServisi';

interface YonetimSifreSifirlamaFormuProps {
  totpAktifMi: boolean;
  onGeriDon: () => void;
}

export const YonetimSifreSifirlamaFormu: React.FC<YonetimSifreSifirlamaFormuProps> = ({
  totpAktifMi,
  onGeriDon,
}) => {
  const [telefon, setTelefon] = useState('');
  const [mevcutSifre, setMevcutSifre] = useState('');
  const [totpVeyaKurtarmaKodu, setTotpVeyaKurtarmaKodu] = useState('');
  const [yeniSifre, setYeniSifre] = useState('');
  const [otpIleDogrula, setOtpIleDogrula] = useState<boolean>(totpAktifMi);
  const [hataMesaji, setHataMesaji] = useState('');
  const [basariMesaji, setBasariMesaji] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);
  const [otpGonderiliyor, setOtpGonderiliyor] = useState(false);
  const [otpBeklemeSn, setOtpBeklemeSn] = useState(0);

  useEffect(() => {
    if (totpAktifMi) setOtpIleDogrula(true);
  }, [totpAktifMi]);

  useEffect(() => {
    if (otpBeklemeSn <= 0) return;
    const id = setInterval(() => {
      setOtpBeklemeSn((kalan) => (kalan <= 1 ? 0 : kalan - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [otpBeklemeSn]);

  const kodGonder = async () => {
    if (otpGonderiliyor || otpBeklemeSn > 0) return;
    setHataMesaji('');
    setBasariMesaji('');
    setOtpGonderiliyor(true);
    const sonuc = await yonetimOtpGonder(telefon, 'sifre_guncelle');
    setOtpGonderiliyor(false);
    if (!sonuc.basarili) {
      setHataMesaji(sonuc.mesaj || 'OTP kodu gönderilemedi.');
      return;
    }
    setOtpBeklemeSn(60);
    setBasariMesaji(
      sonuc.maskeliHedef
        ? `Doğrulama kodu (${sonuc.maskeliHedef}) gönderildi.`
        : sonuc.mesaj || 'Doğrulama kodu gönderildi.'
    );
  };

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    setHataMesaji('');
    setBasariMesaji('');
    setYukleniyor(true);

    const temizKod = totpVeyaKurtarmaKodu.trim();
    const altiHaneliMi = /^\d{6}$/.test(temizKod);

    const sonuc = await yonetimSifreSifirla({
      telefon,
      yeniSifre,
      mevcutSifre: otpIleDogrula ? undefined : mevcutSifre,
      totpKodu: otpIleDogrula && altiHaneliMi ? temizKod : undefined,
      kurtarmaKodu: otpIleDogrula && !altiHaneliMi ? temizKod : undefined,
    });

    setYukleniyor(false);
    if (!sonuc.basarili) {
      setHataMesaji(sonuc.hata || 'Şifre sıfırlanamadı.');
      return;
    }
    setBasariMesaji('Süper Admin şifresi güncellendi. Yeni şifre ile giriş yapabilirsiniz.');
    setMevcutSifre('');
    setTotpVeyaKurtarmaKodu('');
    setYeniSifre('');
  };

  return (
    <form onSubmit={gonder} className="space-y-4">
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold">
        <span>
          {otpIleDogrula
            ? 'OTP / Kurtarma Kodu ile Şifre Sıfırlama'
            : 'Mevcut Şifre ile Şifre Güncelleme'}
        </span>
        <button
          type="button"
          onClick={() => {
            setHataMesaji('');
            setBasariMesaji('');
            setOtpIleDogrula((v) => !v);
          }}
          className="text-amber-200 underline hover:text-white cursor-pointer shrink-0"
        >
          {otpIleDogrula ? 'Mevcut Şifre Kullan' : 'OTP Kodu Kullan'}
        </button>
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-300 mb-1.5">Süper Admin Telefonu</label>
        <div className="relative">
          <Phone className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
          <input
            type="tel"
            value={telefon}
            onChange={(e) => setTelefon(telefonMaskele(e.target.value))}
            placeholder="05XX XXX XX XX"
            maxLength={15}
            required
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#2D0F34] border border-purple-800 text-white font-mono text-sm focus:outline-hidden focus:border-amber-400"
          />
        </div>
      </div>

      {otpIleDogrula ? (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-gray-300">
              6 Haneli OTP veya Kurtarma Kodu
            </label>
            <button
              type="button"
              onClick={() => void kodGonder()}
              disabled={otpGonderiliyor || otpBeklemeSn > 0 || !telefon.trim()}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:text-amber-200 cursor-pointer disabled:opacity-40"
            >
              <Send className="w-3 h-3" />
              <span>
                {otpGonderiliyor
                  ? 'Gönderiliyor...'
                  : otpBeklemeSn > 0
                  ? `Tekrar Gönder (${otpBeklemeSn}s)`
                  : 'OTP Kodu Gönder'}
              </span>
            </button>
          </div>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
            <input
              type="text"
              value={totpVeyaKurtarmaKodu}
              onChange={(e) => setTotpVeyaKurtarmaKodu(e.target.value)}
              placeholder="6 haneli kod veya kurtarma kodu"
              required
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#2D0F34] border border-purple-800 text-white font-mono text-sm focus:outline-hidden focus:border-amber-400"
            />
          </div>
        </div>
      ) : (
        <div>
          <label className="block text-xs font-bold text-gray-300 mb-1.5">Mevcut Yönetici Şifresi</label>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
            <input
              type="password"
              value={mevcutSifre}
              onChange={(e) => setMevcutSifre(e.target.value)}
              placeholder="Mevcut şifreniz"
              required
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#2D0F34] border border-purple-800 text-white text-sm focus:outline-hidden focus:border-amber-400"
            />
          </div>
        </div>
      )}

      <div>
        <label className="block text-xs font-bold text-gray-300 mb-1.5">Yeni Şifre</label>
        <div className="relative">
          <Lock className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
          <input
            type="password"
            value={yeniSifre}
            onChange={(e) => setYeniSifre(e.target.value)}
            placeholder="En az 8 karakter"
            required
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#2D0F34] border border-purple-800 text-white text-sm focus:outline-hidden focus:border-amber-400"
          />
        </div>
      </div>

      {hataMesaji && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{hataMesaji}</span>
        </div>
      )}

      {basariMesaji && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/80 text-emerald-300 text-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{basariMesaji}</span>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onGeriDon}
          className="px-4 py-3 rounded-xl bg-purple-950/70 hover:bg-purple-900/70 text-gray-300 font-bold text-xs cursor-pointer"
        >
          Girişe Dön
        </button>
        <button
          type="submit"
          disabled={yukleniyor}
          className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-purple-950 font-black text-xs rounded-xl transition-all cursor-pointer disabled:opacity-40"
        >
          {yukleniyor ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
        </button>
      </div>
    </form>
  );
};

