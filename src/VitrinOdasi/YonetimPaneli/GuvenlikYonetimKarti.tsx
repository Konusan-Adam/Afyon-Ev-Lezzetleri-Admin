import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  QrCode,
  KeyRound,
  Copy,
  Check,
  AlertTriangle,
  Lock,
  CheckCircle2,
  Printer,
} from 'lucide-react';
import {
  yonetimGuvenlikAyariniGetir,
  yonetimTotpAyarGuncelle,
  yonetimTotpKurulumBaslat,
  yonetimTotpKurulumOnayla,
} from '@/src/MalzemeCekmeceleri/Kimlik/yonetimKimlikServisi';

export const GuvenlikYonetimKarti: React.FC = () => {
  const [yukleniyor, setYukleniyor] = useState(true);
  const [totpAktif, setTotpAktif] = useState(false);
  const [kritikZorunlu, setKritikZorunlu] = useState(false);
  const [kalanKurtarmaSayisi, setKalanKurtarmaSayisi] = useState(0);
  const [maskeliTelefon, setMaskeliTelefon] = useState('');

  const [kurulumQr, setKurulumQr] = useState('');
  const [kurulumGizli, setKurulumGizli] = useState('');
  const [onayKodu, setOnayKodu] = useState('');
  const [kurtarmaKodlari, setKurtarmaKodlari] = useState<string[]>([]);
  const [kapatmaKodu, setKapatmaKodu] = useState('');
  const [kapatmaModu, setKapatmaModu] = useState<'yok' | 'totp_kapat' | 'kritik_kapat'>('yok');

  const [kopyalandi, setKopyalandi] = useState(false);
  const [kurtarmaKopyalandi, setKurtarmaKopyalandi] = useState(false);
  const [bilgi, setBilgi] = useState<{ tip: 'basarili' | 'hata'; metin: string } | null>(null);

  const ayarlariYenile = async () => {
    setYukleniyor(true);
    const veri = await yonetimGuvenlikAyariniGetir();
    setYukleniyor(false);
    if (veri.basarili) {
      setTotpAktif(veri.totpAktifMi);
      setKritikZorunlu(veri.kritikIslemOtpZorunlu);
      setKalanKurtarmaSayisi(veri.kalanKurtarmaKoduSayisi);
      setMaskeliTelefon(veri.maskeliTelefon);
    } else if (veri.hata) {
      setBilgi({ tip: 'hata', metin: veri.hata });
    }
  };

  useEffect(() => {
    void ayarlariYenile();
  }, []);

  const kurulumuBaslat = async () => {
    setBilgi(null);
    const sonuc = await yonetimTotpKurulumBaslat();
    if (!sonuc.basarili || !sonuc.qrVeriUrl || !sonuc.gizliAnahtar) {
      setBilgi({ tip: 'hata', metin: sonuc.hata || 'QR kod oluşturulamadı.' });
      return;
    }
    setKurulumQr(sonuc.qrVeriUrl);
    setKurulumGizli(sonuc.gizliAnahtar);
    setKurtarmaKodlari([]);
  };

  const kurulumuOnayla = async (e: React.FormEvent) => {
    e.preventDefault();
    setBilgi(null);
    const sonuc = await yonetimTotpKurulumOnayla(onayKodu);
    if (!sonuc.basarili) {
      setBilgi({ tip: 'hata', metin: sonuc.hata || 'Kod doğrulanamadı.' });
      return;
    }
    setKurulumQr('');
    setKurulumGizli('');
    setOnayKodu('');
    setKurtarmaKodlari(sonuc.kurtarmaKodlari || []);
    setBilgi({
      tip: 'basarili',
      metin: 'Google Authenticator (OTP) koruması açıldı. Aşağıdaki kurtarma kodlarını mutlaka kaydediniz.',
    });
    await ayarlariYenile();
  };

  const kritikKilidiDegistir = async (yeniDurum: boolean) => {
    if (!yeniDurum) {
      setKapatmaModu('kritik_kapat');
      return;
    }
    const sonuc = await yonetimTotpAyarGuncelle({ kritikIslemOtpZorunlu: true });
    if (sonuc.basarili) {
      setKritikZorunlu(true);
      setBilgi({ tip: 'basarili', metin: 'Kritik finans ve geri yükleme işlemleri için OTP zorunlu yapıldı.' });
    } else {
      setBilgi({ tip: 'hata', metin: sonuc.hata || 'Ayar güncellenemedi.' });
    }
  };

  const kodlaKapatmayıUygula = async (e: React.FormEvent) => {
    e.preventDefault();
    setBilgi(null);
    const sonuc =
      kapatmaModu === 'totp_kapat'
        ? await yonetimTotpAyarGuncelle({ eylem: 'kapat', kod: kapatmaKodu })
        : await yonetimTotpAyarGuncelle({ kritikIslemOtpZorunlu: false, kod: kapatmaKodu });

    if (!sonuc.basarili) {
      setBilgi({ tip: 'hata', metin: sonuc.hata || 'Kod doğrulanamadı.' });
      return;
    }
    setKapatmaKodu('');
    setKapatmaModu('yok');
    setBilgi({ tip: 'basarili', metin: 'Güvenlik ayarı güncellendi.' });
    await ayarlariYenile();
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-purple-900/40">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            <span>Süper Admin Güvenlik & Authenticator (OTP) Merkezi</span>
          </h2>
          <p className="text-xs text-purple-300">
            E-posta doğrulaması olmadan telefonunuzdaki Google Authenticator ile giriş, şifre sıfırlama ve kritik para/geri yükleme işlemlerini koruyun.
          </p>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-[#180A1F] border border-[#3E1646] text-right">
          <div className="text-[11px] text-gray-400">Kayıtlı Yönetici Hattı</div>
          <div className="font-mono font-bold text-amber-300">{maskeliTelefon || 'Doğrulanmış Oturum'}</div>
        </div>
      </div>

      {bilgi && (
        <div
          className={`flex items-center gap-2 p-3.5 rounded-xl font-bold ${
            bilgi.tip === 'basarili'
              ? 'bg-emerald-950/80 border border-emerald-500/60 text-emerald-200'
              : 'bg-rose-950/80 border border-rose-500/60 text-rose-200'
          }`}
        >
          {bilgi.tip === 'basarili' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{bilgi.metin}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-purple-950">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <QrCode className="w-4 h-4 text-amber-400" />
              <span>Authenticator (2FA / OTP) Durumu</span>
            </h3>
            <span
              className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] border ${
                totpAktif
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                  : 'bg-amber-950 text-amber-300 border-amber-700'
              }`}
            >
              {yukleniyor ? 'Kontrol Ediliyor...' : totpAktif ? 'Aktif (Korumalı)' : 'Henüz Kurulmadı'}
            </span>
          </div>

          {!totpAktif && !kurulumQr && (
            <div className="space-y-4">
              <p className="text-gray-300 leading-relaxed">
                Google Authenticator veya benzeri bir uygulamayı eşleştirdiğinizde; panel girişi, şifre sıfırlama ve ödeme onayları telefonunuzdaki 6 haneli tek kullanımlık kod ile korunur.
              </p>
              <button
                type="button"
                onClick={kurulumuBaslat}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-purple-950 font-black cursor-pointer flex items-center justify-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                <span>Authenticator QR Kodunu Oluştur</span>
              </button>
            </div>
          )}

          {kurulumQr && (
            <form onSubmit={kurulumuOnayla} className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#120415] p-4 rounded-2xl border border-purple-900/60">
                <img
                  src={kurulumQr}
                  alt="Authenticator QR Kodu"
                  className="w-40 h-40 rounded-xl bg-white p-2 shrink-0"
                />
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="font-bold text-white">1. Adım: QR Kodu Okutun</div>
                  <p className="text-gray-400">
                    Telefonunuzdaki Google Authenticator uygulamasında + butonuna basıp QR kodu taratın veya gizli anahtarı manuel girin:
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-[#1C0722] border border-purple-800 rounded-lg px-2.5 py-1.5 text-amber-300 font-mono text-[11px] truncate">
                      {kurulumGizli}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(kurulumGizli);
                        setKopyalandi(true);
                        setTimeout(() => setKopyalandi(false), 2000);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-purple-900/70 text-white font-bold cursor-pointer flex items-center gap-1"
                    >
                      {kopyalandi ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-300 mb-1.5">
                  2. Adım: Uygulamadaki 6 Haneli Kodu Girerek Onaylayın
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={onayKodu}
                  onChange={(e) => setOnayKodu(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  required
                  className="w-full bg-[#120415] border border-purple-800 rounded-xl px-3.5 py-2.5 text-white font-mono text-base tracking-[0.35em] text-center focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setKurulumQr('');
                    setKurulumGizli('');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={onayKodu.length !== 6}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-purple-950 font-black cursor-pointer disabled:opacity-40"
                >
                  Doğrula ve OTP Korumasını Aç
                </button>
              </div>
            </form>
          )}

          {totpAktif && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#120415] border border-purple-900/60 flex items-center justify-between">
                <div>
                  <div className="font-bold text-white">Kalan Tek Kullanımlık Kurtarma Kodu</div>
                  <div className="text-[11px] text-gray-400">
                    Telefonunuza ulaşamadığınızda giriş veya şifre sıfırlama için kullanılır.
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-purple-900/60 text-amber-300 font-mono font-bold">
                  {kalanKurtarmaSayisi} Adet
                </span>
              </div>

              <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#120415] border border-purple-900/60 cursor-pointer">
                <div>
                  <div className="font-bold text-white">Kritik İşlemlerde OTP Zorunlu Tut</div>
                  <div className="text-[11px] text-gray-400">
                    Hakediş ödeme onayları ve yedekten veritabanı geri yükleme öncesi 6 haneli kod sorar.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={kritikZorunlu}
                  onChange={(e) => void kritikKilidiDegistir(e.target.checked)}
                  className="w-4 h-4 accent-amber-500"
                />
              </label>

              {kapatmaModu === 'yok' ? (
                <button
                  type="button"
                  onClick={() => setKapatmaModu('totp_kapat')}
                  className="px-4 py-2 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 font-bold cursor-pointer hover:bg-rose-900/60"
                >
                  Authenticator Korumasını Devre Dışı Bırak
                </button>
              ) : (
                <form onSubmit={kodlaKapatmayıUygula} className="p-4 rounded-xl bg-rose-950/30 border border-rose-800/70 space-y-3">
                  <div className="font-bold text-rose-200">
                    {kapatmaModu === 'totp_kapat'
                      ? 'OTP korumasını tamamen kapatmak için mevcut 6 haneli kodu giriniz:'
                      : 'Kritik işlem OTP zorunluluğunu kapatmak için mevcut 6 haneli kodu giriniz:'}
                  </div>
                  <input
                    type="text"
                    value={kapatmaKodu}
                    onChange={(e) => setKapatmaKodu(e.target.value)}
                    placeholder="6 haneli OTP veya kurtarma kodu"
                    required
                    className="w-full bg-[#120415] border border-rose-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setKapatmaModu('yok');
                        setKapatmaKodu('');
                      }}
                      className="px-3 py-2 rounded-lg bg-purple-950 text-gray-300 font-bold cursor-pointer"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                    >
                      Onayla ve Uygula
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-black text-white pb-3 border-b border-purple-950 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-400" />
            <span>Tek Kullanımlık Kurtarma Kodları & Güvenlik İlkeleri</span>
          </h3>

          {kurtarmaKodlari.length > 0 ? (
            <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/50 space-y-3">
              <div className="font-black text-amber-300 flex items-center justify-between">
                <span>Acil Durum Kurtarma Kodlarınız (Sadece Bir Kez Gösterilir)</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(kurtarmaKodlari.join('\n'));
                      setKurtarmaKopyalandi(true);
                      setTimeout(() => setKurtarmaKopyalandi(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 text-purple-950 font-black cursor-pointer flex items-center gap-1 text-[11px]"
                  >
                    {kurtarmaKopyalandi ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{kurtarmaKopyalandi ? 'Kopyalandı' : 'Kopyala'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-2.5 py-1 rounded-lg bg-purple-900 text-white font-bold cursor-pointer flex items-center gap-1 text-[11px]"
                  >
                    <Printer className="w-3 h-3" />
                    <span>Yazdır</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {kurtarmaKodlari.map((k) => (
                  <div
                    key={k}
                    className="bg-[#120415] border border-amber-500/30 rounded-lg px-3 py-2 font-mono text-center text-white font-bold tracking-widest"
                  >
                    {k}
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-amber-200/90">
                Her kod yalnızca bir kez kullanılabilir. Bu kodları güvenli bir not defterine veya şifre yöneticinize kaydediniz.
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-gray-300">
              <div className="p-3.5 rounded-xl bg-[#120415] border border-purple-900/60 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white">Sunucu Kasası & Bellekte Oturum</div>
                  <div className="text-[11px] text-gray-400">
                    Süper Admin şifre özeti ve OTP gizli anahtarı yalnızca sunucudaki şifreli kasada saklanır; tarayıcı hafızasına şifre veya kalıcı yönetim jetonu yazılmaz.
                  </div>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#120415] border border-purple-900/60 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white">E-posta Olmadan Şifre Sıfırlama</div>
                  <div className="text-[11px] text-gray-400">
                    Authenticator aktifken giriş ekranındaki "Şifremi Sıfırla" akışı doğrudan 6 haneli OTP veya tek kullanımlık kurtarma kodu ile doğrulanır.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
