import React, { useEffect, useState } from 'react';
import {
  Lock,
  AlertCircle,
  Phone,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
  Server,
} from 'lucide-react';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { telefonMaskele } from '@/src/MalzemeCekmeceleri/Dogrulama/telefonDogrulayici';
import { yonetimYetkisiVarMi } from '@/src/MalzemeCekmeceleri/Kimlik/kullaniciAnahtarYardimcisi';
import {
  yonetimDurumGetir,
  yonetimGirisDogrula,
  yonetimIlkKurulumYap,
} from '@/src/MalzemeCekmeceleri/Kimlik/yonetimKimlikServisi';
import {
  apkOrtamindaMi,
  apkSunucuAdresiniAl,
  apkSunucuAdresiniKaydet,
  yonetimOturumGecerliMi,
} from '@/src/MalzemeCekmeceleri/Kimlik/yonetimOturumHafizasi';
import { Kullanici } from '@/src/veritabani/VeriTipleri';
import { YonetimSifreSifirlamaFormu } from './YonetimSifreSifirlamaFormu';

interface PatronGuvenlikKapisiProps {
  onYetkilendirildi: () => void;
}

export const PatronGuvenlikKapisi: React.FC<PatronGuvenlikKapisiProps> = ({
  onYetkilendirildi,
}) => {
  const { oturumKullanicisiniAyarla } = kullaniciHafizasiKullan();
  const [telefon, setTelefon] = useState('');
  const [sifre, setSifre] = useState('');
  const [sifreTekrar, setSifreTekrar] = useState('');
  const [totpKodu, setTotpKodu] = useState('');
  const [kurtarmaModu, setKurtarmaModu] = useState(false);
  const [kurtarmaKodu, setKurtarmaKodu] = useState('');
  const [otpAdimiAktif, setOtpAdimiAktif] = useState(false);

  const [ilkKurulumGerekli, setIlkKurulumGerekli] = useState(false);
  const [totpAktifMi, setTotpAktifMi] = useState(false);
  const [sunucuErisimHatasi, setSunucuErisimHatasi] = useState(false);
  const [apkSunucuUrl, setApkSunucuUrl] = useState(() => apkSunucuAdresiniAl());

  const [sifreGorunur, setSifreGorunur] = useState(false);
  const [hataMesaji, setHataMesaji] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);
  const [sifirlamaModu, setSifirlamaModu] = useState(false);

  const durumuYukle = async () => {
    const durum = await yonetimDurumGetir();
    setSunucuErisimHatasi(Boolean(durum.baglantiHatasi));
    if (durum.basarili) {
      setIlkKurulumGerekli(durum.ilkKurulumGerekli);
      setTotpAktifMi(durum.totpAktifMi);
    }
  };

  useEffect(() => {
    void durumuYukle();
  }, []);

  const ilkKurulumuTamamla = async (e: React.FormEvent) => {
    e.preventDefault();
    setHataMesaji('');
    if (sifre.trim().length < 8) {
      setHataMesaji('Güvenlik için Süper Admin şifresi en az 8 karakter olmalıdır.');
      return;
    }
    if (sifre !== sifreTekrar) {
      setHataMesaji('Girilen şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setYukleniyor(true);
    const sonuc = await yonetimIlkKurulumYap(telefon, sifre);
    setYukleniyor(false);

    if (!sonuc.basarili || !sonuc.kullanici) {
      setHataMesaji(sonuc.hata || 'İlk kurulum tamamlanamadı.');
      return;
    }

    oturumKullanicisiniAyarla(sonuc.kullanici);
    onYetkilendirildi();
  };

  const yonetimGirisiYap = async (e: React.FormEvent) => {
    e.preventDefault();
    setHataMesaji('');
    setYukleniyor(true);

    const sonuc = await yonetimGirisDogrula(telefon, sifre, {
      totpKodu: !kurtarmaModu ? totpKodu : undefined,
      kurtarmaKodu: kurtarmaModu ? kurtarmaKodu : undefined,
    });
    setYukleniyor(false);

    if (sonuc.ilkKurulumGerekli) {
      setIlkKurulumGerekli(true);
      setHataMesaji(sonuc.hata || 'Önce ilk Süper Admin hesabını oluşturunuz.');
      return;
    }

    if (sonuc.otpGerekli && !sonuc.basarili) {
      setOtpAdimiAktif(true);
      setHataMesaji(otpAdimiAktif ? sonuc.hata || 'Doğrulama kodu geçersiz.' : '');
      return;
    }

    if (!sonuc.basarili || !sonuc.kullanici) {
      setHataMesaji(sonuc.hata || 'Yetkisiz giriş denemesi.');
      return;
    }

    oturumKullanicisiniAyarla(sonuc.kullanici);
    onYetkilendirildi();
  };

  const apkSunucuBagla = async (e: React.FormEvent) => {
    e.preventDefault();
    setHataMesaji('');
    if (!apkSunucuAdresiniKaydet(apkSunucuUrl)) {
      setHataMesaji('Geçerli bir HTTPS sunucu adresi giriniz (Örn: https://panel.alanadi.com).');
      return;
    }
    await durumuYukle();
  };

  return (
    <div className="min-h-screen bg-[#110514] text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#1F0A24] border border-[#521E5C] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-amber-300">
            {ilkKurulumGerekli ? 'İlk Süper Admin Kurulumu' : 'Süper Admin Giriş Kilidi'}
          </h2>
          <p className="text-xs text-gray-300">
            {ilkKurulumGerekli
              ? 'İlk kurulumda yönetici telefonunuzu ve en az 8 karakterli güçlü şifrenizi belirleyiniz.'
              : 'Afyon Ev Lezzetleri Patron Masası yalnızca yetkili Süper Admin hesabına açıktır.'}
          </p>
        </div>

        {apkOrtamindaMi() && sunucuErisimHatasi && (
          <form onSubmit={apkSunucuBagla} className="p-3.5 rounded-2xl bg-purple-950/60 border border-amber-500/40 space-y-2 text-xs">
            <div className="font-bold text-amber-300 flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5" />
              <span>APK Çevrimdışı Sunucu Bağlantısı</span>
            </div>
            <p className="text-[11px] text-gray-300">
              Android paketi içinden doğrulama sunucusuna bağlanmak için HTTPS panel adresinizi giriniz:
            </p>
            <div className="flex gap-2">
              <input
                type="url"
                value={apkSunucuUrl}
                onChange={(e) => setApkSunucuUrl(e.target.value)}
                placeholder="https://sunucu-adresiniz.com"
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#120614] border border-purple-800 text-white font-mono text-[11px]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-purple-950 font-black cursor-pointer"
              >
                Bağlan
              </button>
            </div>
          </form>
        )}

        {sifirlamaModu ? (
          <YonetimSifreSifirlamaFormu
            totpAktifMi={totpAktifMi}
            onGeriDon={() => setSifirlamaModu(false)}
          />
        ) : ilkKurulumGerekli ? (
          <form onSubmit={ilkKurulumuTamamla} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1.5">YÖNETİCİ TELEFONU</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  value={telefon}
                  onChange={(e) => {
                    setHataMesaji('');
                    setTelefon(telefonMaskele(e.target.value));
                  }}
                  placeholder="05XX XXX XX XX"
                  maxLength={15}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#2D0F34] border border-purple-800 text-white font-mono text-sm focus:outline-hidden focus:border-amber-400"
                  autoFocus
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1.5">YENİ YÖNETİCİ ŞİFRESİ</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
                <input
                  type={sifreGorunur ? 'text' : 'password'}
                  value={sifre}
                  onChange={(e) => {
                    setHataMesaji('');
                    setSifre(e.target.value);
                  }}
                  placeholder="En az 8 karakter"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-[#2D0F34] border border-purple-800 text-white text-sm focus:outline-hidden focus:border-amber-400"
                  required
                />
                <button
                  type="button"
                  onClick={() => setSifreGorunur((g) => !g)}
                  className="absolute right-2.5 top-2.5 p-1 text-purple-300 hover:text-amber-300 cursor-pointer"
                >
                  {sifreGorunur ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1.5">ŞİFRE TEKRAR</label>
              <input
                type={sifreGorunur ? 'text' : 'password'}
                value={sifreTekrar}
                onChange={(e) => {
                  setHataMesaji('');
                  setSifreTekrar(e.target.value);
                }}
                placeholder="Şifrenizi tekrar giriniz"
                className="w-full px-3 py-2.5 rounded-xl bg-[#2D0F34] border border-purple-800 text-white text-sm focus:outline-hidden focus:border-amber-400"
                required
              />
            </div>

            {hataMesaji && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{hataMesaji}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={yukleniyor || !telefon.trim() || !sifre.trim()}
              className="w-full min-h-[44px] py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-purple-950 font-black text-sm rounded-xl transition-all cursor-pointer shadow-lg disabled:opacity-40"
            >
              {yukleniyor ? 'Kuruluyor...' : 'Süper Admin Hesabını Oluştur & Giriş Yap'}
            </button>
          </form>
        ) : (
          <form onSubmit={yonetimGirisiYap} className="space-y-4">
            {!otpAdimiAktif ? (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1.5">TELEFON NUMARASI</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
                    <input
                      type="tel"
                      autoComplete="tel"
                      value={telefon}
                      onChange={(e) => {
                        setHataMesaji('');
                        setTelefon(telefonMaskele(e.target.value));
                      }}
                      placeholder="05XX XXX XX XX"
                      maxLength={15}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#2D0F34] border border-purple-800 text-white font-mono text-sm focus:outline-hidden focus:border-amber-400"
                      autoFocus
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1.5">YÖNETİCİ ŞİFRESİ</label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
                    <input
                      type={sifreGorunur ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={sifre}
                      onChange={(e) => {
                        setHataMesaji('');
                        setSifre(e.target.value);
                      }}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-[#2D0F34] border border-purple-800 text-white text-sm focus:outline-hidden focus:border-amber-400"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setSifreGorunur((g) => !g)}
                      className="absolute right-2.5 top-2.5 p-1 text-purple-300 hover:text-amber-300 cursor-pointer"
                      aria-label={sifreGorunur ? 'Şifreyi gizle' : 'Şifreyi göster'}
                    >
                      {sifreGorunur ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                  {kurtarmaModu
                    ? 'Tek kullanımlık acil durum kurtarma kodunuzu giriniz.'
                    : 'Telefonunuzdaki Google Authenticator uygulamasında görünen 6 haneli kodu giriniz.'}
                </div>

                {!kurtarmaModu ? (
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    value={totpKodu}
                    onChange={(e) => {
                      setHataMesaji('');
                      setTotpKodu(e.target.value.replace(/\D/g, ''));
                    }}
                    placeholder="000000"
                    className="w-full py-3 rounded-xl bg-[#2D0F34] border border-amber-500/60 text-white font-mono text-lg tracking-[0.4em] text-center focus:outline-hidden focus:border-amber-400"
                    required
                  />
                ) : (
                  <input
                    type="text"
                    autoFocus
                    value={kurtarmaKodu}
                    onChange={(e) => {
                      setHataMesaji('');
                      setKurtarmaKodu(e.target.value.toUpperCase());
                    }}
                    placeholder="XXXX-XXXX"
                    className="w-full px-3 py-3 rounded-xl bg-[#2D0F34] border border-amber-500/60 text-white font-mono text-base tracking-widest text-center focus:outline-hidden focus:border-amber-400"
                    required
                  />
                )}

                <div className="flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpAdimiAktif(false);
                      setTotpKodu('');
                      setKurtarmaKodu('');
                      setHataMesaji('');
                    }}
                    className="text-gray-400 hover:text-white cursor-pointer"
                  >
                    ← Geri Dön
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setKurtarmaModu((v) => !v);
                      setHataMesaji('');
                    }}
                    className="text-amber-400 hover:text-amber-300 font-bold cursor-pointer"
                  >
                    {kurtarmaModu ? '6 Haneli OTP Kodu Kullan' : 'Kurtarma Kodu Kullan'}
                  </button>
                </div>
              </div>
            )}

            {hataMesaji && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{hataMesaji}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={yukleniyor || !telefon.trim() || !sifre.trim()}
              className="w-full min-h-[44px] py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-purple-950 font-black text-sm rounded-xl transition-all cursor-pointer shadow-lg disabled:opacity-40"
            >
              {yukleniyor
                ? 'Doğrulanıyor...'
                : otpAdimiAktif
                ? 'Kodu Doğrula ve Giriş Yap'
                : 'Yönetim Masasına Giriş Yap'}
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-purple-950/80 flex justify-between items-center text-xs text-gray-400">
          <span className="flex items-center gap-1.5 text-purple-300/80">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>{totpAktifMi ? 'OTP Korumalı Oturum' : 'Sunucu Kasası Korumalı'}</span>
          </span>
          {!sifirlamaModu && !ilkKurulumGerekli && (
            <button
              type="button"
              onClick={() => setSifirlamaModu(true)}
              className="text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
            >
              Şifremi Sıfırla
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const patronGirisOnayliMi = (aktifKullanici?: Kullanici | null): boolean => {
  if (typeof window === 'undefined') return false;
  if (!yonetimOturumGecerliMi()) return false;
  if (aktifKullanici !== undefined) {
    return yonetimYetkisiVarMi(aktifKullanici?.rol);
  }
  try {
    const kayitli = localStorage.getItem('afyon_oturum_kullanici');
    const kullanici = kayitli ? (JSON.parse(kayitli) as Kullanici) : null;
    return yonetimYetkisiVarMi(kullanici?.rol);
  } catch {
    return false;
  }
};
