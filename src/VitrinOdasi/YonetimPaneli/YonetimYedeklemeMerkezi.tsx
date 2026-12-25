import React, { useState, useEffect } from 'react';
import {
  Database,
  Download,
  CloudUpload,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  Upload,
  Key,
  Link as LinkIcon,
  ShieldAlert,
  Terminal,
  Copy,
  Check,
  RefreshCw,
} from 'lucide-react';
import {
  yedeklemeAyarlariniGetir,
  bulutYedeklemeAyarlariniGetir,
  yedeklemeAyarlariniKaydet,
  koleksiyonSayilariniGetir,
  tumVeritabaniPaketiniOlustur,
  bulutaYedekGonder,
  yedekDosyasindanGeriYukle,
  TABLO_OKUMA_LIMITI,
  YEDEKLENECEK_KOLEKSIYONLAR,
  YEDEK_AYARLARI_OLAYI,
  YEDEK_DURUM_OLAYI,
  YedeklemeAyarlari,
} from '@/src/MalzemeCekmeceleri/yedeklemeServisi';
import { kritikIslemOtpGerekliMi } from '@/src/MalzemeCekmeceleri/Kimlik/yonetimOturumHafizasi';
import { OtpDogrulamaModali } from '../Bilesenler/GuvenlikZirhi/OtpDogrulamaModali';

const CRON_KOMUTU = '0 3 * * * /home/pazarafyon/yedek_betikleri/cron_yedekle.sh >/dev/null 2>&1';

export const YonetimYedeklemeMerkezi: React.FC = () => {
  const [ayarlar, setAyarlar] = useState<YedeklemeAyarlari>(yedeklemeAyarlariniGetir());
  const [urlInput, setUrlInput] = useState(ayarlar.hedefUrl);
  const [apiKeyInput, setApiKeyInput] = useState(ayarlar.apiKey || '');
  const [otomatikAktif, setOtomatikAktif] = useState(Boolean(ayarlar.otomatikYedekleme));
  const [otomatikPeriyot, setOtomatikPeriyot] = useState<NonNullable<YedeklemeAyarlari['otomatikPeriyot']>>(
    ayarlar.otomatikPeriyot || 'gunluk'
  );
  const [yukleniyor, setYukleniyor] = useState(false);
  const [bulutYukleniyor, setBulutYukleniyor] = useState(false);
  const [taraniyor, setTaraniyor] = useState(false);
  const [mesaj, setMesaj] = useState<{ tip: 'basarili' | 'hata'; metin: string } | null>(null);
  const [istatistik, setIstatistik] = useState<Record<string, number> | null>(null);
  const [toplamKayit, setToplamKayit] = useState(0);
  const [engelliTablolar, setEngelliTablolar] = useState<string[]>([]);
  const [siniraUlasanlar, setSiniraUlasanlar] = useState<string[]>([]);
  const [bekleyenGeriYuklemePaketi, setBekleyenGeriYuklemePaketi] = useState<any>(null);
  const [cronKopyalandi, setCronKopyalandi] = useState(false);

  const tablolariTara = async (aktifKontrol?: () => boolean) => {
    setTaraniyor(true);
    try {
      const paket = await koleksiyonSayilariniGetir();
      if (aktifKontrol && !aktifKontrol()) return;
      setIstatistik(paket.kayitIstatistikleri);
      setToplamKayit(paket.toplamKayit);
      setEngelliTablolar(paket.erisimEngelliKoleksiyonlar || []);
      setSiniraUlasanlar(paket.siniraUlasanTablolar || []);
    } catch {
      if (aktifKontrol && !aktifKontrol()) return;
      setIstatistik({});
    } finally {
      if (!aktifKontrol || aktifKontrol()) setTaraniyor(false);
    }
  };

  useEffect(() => {
    let aktif = true;
    bulutYedeklemeAyarlariniGetir()
      .then((guncel) => {
        if (!aktif) return;
        setAyarlar(guncel);
        setUrlInput(guncel.hedefUrl);
        setApiKeyInput(guncel.apiKey || '');
        setOtomatikAktif(Boolean(guncel.otomatikYedekleme));
        setOtomatikPeriyot(guncel.otomatikPeriyot || 'gunluk');
      })
      .catch(() => {});

    const guncelleDinleyici = () => {
      const guncelYerel = yedeklemeAyarlariniGetir();
      setAyarlar(guncelYerel);
      setOtomatikAktif(Boolean(guncelYerel.otomatikYedekleme));
      setOtomatikPeriyot(guncelYerel.otomatikPeriyot || 'gunluk');
    };
    window.addEventListener(YEDEK_AYARLARI_OLAYI, guncelleDinleyici);
    window.addEventListener(YEDEK_DURUM_OLAYI, guncelleDinleyici);

    void tablolariTara(() => aktif);
    return () => {
      aktif = false;
      window.removeEventListener(YEDEK_AYARLARI_OLAYI, guncelleDinleyici);
      window.removeEventListener(YEDEK_DURUM_OLAYI, guncelleDinleyici);
    };
  }, []);

  const mesajGoster = (tip: 'basarili' | 'hata', metin: string) => {
    setMesaj({ tip, metin });
    setTimeout(() => setMesaj(null), 5000);
  };

  const otomatikDurumDegistir = async (
    yeniAktif: boolean,
    yeniPeriyot: NonNullable<YedeklemeAyarlari['otomatikPeriyot']> = otomatikPeriyot
  ) => {
    const temizUrl = urlInput.trim();
    if (!temizUrl.startsWith('https://')) {
      mesajGoster('hata', 'Güvenlik gereği yalnızca HTTPS ile başlayan hedef URL adresi giriniz.');
      return;
    }
    setOtomatikAktif(yeniAktif);
    setOtomatikPeriyot(yeniPeriyot);
    const yeniAyarlar: YedeklemeAyarlari = {
      ...ayarlar,
      hedefUrl: temizUrl,
      apiKey: apiKeyInput.trim(),
      otomatikYedekleme: yeniAktif,
      otomatikPeriyot: yeniPeriyot,
    };
    await yedeklemeAyarlariniKaydet(yeniAyarlar);
    setAyarlar(yeniAyarlar);
    const periyotAdi = yeniPeriyot === 'saatlik' ? 'Saatlik' : yeniPeriyot === 'haftalik' ? 'Haftalık' : 'Günlük';
    mesajGoster(
      'basarili',
      yeniAktif
        ? `Otomatik yedekleme açıldı (${periyotAdi}). Mevcut sunucu şifrenizle arka planda çalışacaktır.`
        : 'Panel içi otomatik yedekleme kapatıldı.'
    );
  };

  const ayarlariKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    const temizUrl = urlInput.trim();
    if (!temizUrl.startsWith('https://')) {
      mesajGoster('hata', 'Güvenlik gereği yalnızca HTTPS ile başlayan hedef URL adresi giriniz.');
      return;
    }

    const yeniAyarlar: YedeklemeAyarlari = {
      ...ayarlar,
      hedefUrl: temizUrl,
      apiKey: apiKeyInput.trim(),
      otomatikYedekleme: otomatikAktif,
      otomatikPeriyot,
    };
    const basarili = await yedeklemeAyarlariniKaydet(yeniAyarlar);
    setAyarlar(yeniAyarlar);
    if (basarili) {
      mesajGoster('basarili', 'DirectAdmin arşiv hedefi kaydedildi (API anahtarı yalnızca bu cihazda tutulur, sunucudaki dosyanız değişmez).');
    } else {
      mesajGoster('hata', 'Hedef ayarları bulut veritabanına kaydedilemedi, lütfen tekrar deneyin.');
    }
  };

  const yerelDosyaIndir = async () => {
    setYukleniyor(true);
    try {
      const paket = await tumVeritabaniPaketiniOlustur();
      const engelli = paket.erisimEngelliKoleksiyonlar || [];
      if (engelli.length === YEDEKLENECEK_KOLEKSIYONLAR.length) {
        mesajGoster('hata', 'Hiçbir tablo okunamadığı için yedek dosyası oluşturulmadı.');
        return;
      }
      const blob = new Blob([JSON.stringify(paket, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `Afyon_Ev_Lezzetleri_MySQL_Yedek_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
      const uyari = engelli.length > 0 ? ` (Uyarı: ${engelli.length} tablo okunamadı: ${engelli.join(', ')})` : '';
      mesajGoster(
        engelli.length > 0 ? 'hata' : 'basarili',
        `${paket.toplam_kayit} kayıt (${paket.tablo_sayisi} tablo) JSON olarak indirildi.${uyari}`
      );
    } catch {
      mesajGoster('hata', 'Yedek dosyası oluşturulurken hata meydana geldi.');
    } finally {
      setYukleniyor(false);
    }
  };

  const bulutaGonderTiklandi = async () => {
    if (!urlInput.trim().startsWith('https://')) {
      mesajGoster('hata', 'Lütfen HTTPS ile başlayan geçerli bir DirectAdmin arşiv URL adresi giriniz.');
      return;
    }
    setBulutYukleniyor(true);
    const sonuc = await bulutaYedekGonder(urlInput, apiKeyInput, 'manuel');
    setBulutYukleniyor(false);
    if (sonuc.basarili) {
      mesajGoster('basarili', sonuc.mesaj);
      setAyarlar(yedeklemeAyarlariniGetir());
    } else {
      mesajGoster('hata', sonuc.mesaj);
    }
  };

  const sonrakiOtomatikYazi = (() => {
    if (!otomatikAktif) return '';
    const sonDamga = Number(ayarlar.sonYedeklemeZamaniDamgasi || 0);
    if (!sonDamga) return 'Panel açıkken başlayacak';
    const aralikMs =
      otomatikPeriyot === 'saatlik'
        ? 60 * 60 * 1000
        : otomatikPeriyot === 'haftalik'
        ? 7 * 24 * 60 * 60 * 1000
        : 24 * 60 * 60 * 1000;
    const hedef = sonDamga + aralikMs;
    if (Date.now() >= hedef) return 'Zamanı geldi';
    return new Date(hedef).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  })();

  const cronKopyala = async () => {
    try {
      await navigator.clipboard.writeText(CRON_KOMUTU);
      setCronKopyalandi(true);
      setTimeout(() => setCronKopyalandi(false), 2000);
    } catch {}
  };

  return (
    <div className="space-y-6">
      {/* Üst Başlık */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-purple-900/40">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-black text-white flex items-start sm:items-center gap-2 leading-snug">
            <Database className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <span>DirectAdmin MySQL Yedekleme ve Arşiv Merkezi</span>
          </h2>
          <p className="text-xs text-purple-300 mt-1">
            Canlı MySQL veritabanındaki {YEDEKLENECEK_KOLEKSIYONLAR.length} aktif tabloyu manuel JSON olarak indirin, DirectAdmin arşiv ucuna gönderin veya 7/24 Cron `mysqldump` yedeklemesini kurun.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className={`px-3 py-1.5 rounded-xl border text-[11px] whitespace-nowrap ${
              otomatikAktif
                ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                : 'bg-amber-950/60 border-amber-500/40 text-amber-200'
            }`}
          >
            Otomatik Yedek:{' '}
            <strong className={otomatikAktif ? 'text-emerald-300' : 'text-amber-300'}>
              {otomatikAktif
                ? `Aktif (${otomatikPeriyot === 'saatlik' ? 'Saatlik' : otomatikPeriyot === 'haftalik' ? 'Haftalık' : 'Günlük'})`
                : 'Kapalı (Cron)'}
            </strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-purple-950/60 border border-purple-800/60 text-[11px] text-purple-200 whitespace-nowrap">
            <span>Son Arşiv: </span>
            <span className="font-bold text-amber-400">
              {ayarlar.sonYedeklemeZamani || 'Henüz yok'}
            </span>
            {ayarlar.sonYedekBoyutKb ? (
              <span className="text-purple-300"> ({ayarlar.sonYedekBoyutKb} KB)</span>
            ) : null}
            {ayarlar.sonYedekKaynagi ? (
              <span className="ml-1 text-[10px] font-bold text-emerald-300">
                [{ayarlar.sonYedekKaynagi === 'otomatik' ? 'Otomatik' : 'Manuel'}]
              </span>
            ) : null}
          </div>
          {otomatikAktif && sonrakiOtomatikYazi && (
            <div className="px-3 py-1.5 rounded-xl bg-blue-950/60 border border-blue-800/60 text-[11px] text-blue-200 whitespace-nowrap">
              Sonraki Otomatik: <strong className="text-blue-300">{sonrakiOtomatikYazi}</strong>
            </div>
          )}
        </div>
      </div>

      {otomatikAktif && !apiKeyInput.trim() && (
        <div className="flex items-start sm:items-center gap-2 p-3.5 rounded-xl bg-amber-950/70 border border-amber-500/50 text-amber-200 text-xs font-bold">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
          <span>Bu cihazda Arşiv API Anahtarı kayıtlı değil. Güvenlik gereği anahtar sadece girdiğiniz cihazda saklanır; otomatik yedeğin bu cihazdan da çalışması için anahtarı aşağıya girip kaydedin.</span>
        </div>
      )}

      {ayarlar.sonOtomatikHata && (
        <div className="flex items-start sm:items-center gap-2 p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-bold">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
          <span>
            Son otomatik yedek hatası{ayarlar.sonOtomatikDenemeZamani ? ` (${ayarlar.sonOtomatikDenemeZamani})` : ''}: {ayarlar.sonOtomatikHata}
          </span>
        </div>
      )}

      {/* Bildirim Çubuğu */}
      {mesaj && (
        <div
          className={`flex items-start sm:items-center gap-2 p-3.5 rounded-xl text-xs font-bold ${
            mesaj.tip === 'basarili'
              ? 'bg-emerald-950/80 border border-emerald-500/60 text-emerald-300'
              : 'bg-red-950/80 border border-red-500/60 text-red-300'
          }`}
        >
          {mesaj.tip === 'basarili' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5 sm:mt-0" />
          )}
          <span>{mesaj.metin}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sol 2 Sütun */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. DirectAdmin Hedef URL & Manuel Arşiv Gönderimi */}
          <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xl">
            <h3 className="text-sm font-black text-white flex items-center gap-2 pb-3 border-b border-purple-950">
              <CloudUpload className="w-4 h-4 text-amber-400 shrink-0" />
              <span>DirectAdmin Arşiv Alıcı (arsivle.php) Bağlantısı</span>
            </h3>

            <form onSubmit={ayarlariKaydet} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span>Hedef Arşiv URL Adresi (HTTPS)</span>
                </label>
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://yedek.pazarafyon.com.tr/arsivle.php"
                  className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
                />
                <p className="text-[11px] text-purple-400/90">
                  İzinli varsayılan adresler: <span className="font-mono text-purple-200">yedek.pazarafyon.com.tr</span> ve{' '}
                  <span className="font-mono text-purple-200">api.afyonevlezzetleri.com.tr</span>
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span>Arşiv API Anahtarı (X-Api-Key)</span>
                </label>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Sunucudaki arsivle.php anahtarını giriniz"
                  className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
                />
                <p className="text-[11px] text-purple-400/90">
                  Sunucunuzdaki mevcut eski şifrenizi girin; sunucu dosyanız değiştirilmez ve anahtar yalnızca bu cihazda tutulur.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#120415] border border-purple-900/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-white">Panel İçi Otomatik Zamanlı Yedekleme</div>
                  <p className="text-[11px] text-purple-300/90">
                    Yönetim paneli açıkken belirlediğiniz aralıkta mevcut şifrenizle otomatik yedek gönderir.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={otomatikPeriyot}
                    onChange={(e) => {
                      const yeniP = e.target.value as NonNullable<YedeklemeAyarlari['otomatikPeriyot']>;
                      void otomatikDurumDegistir(otomatikAktif, yeniP);
                    }}
                    className="bg-[#1C0722] border border-purple-800/70 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="saatlik">Saatlik</option>
                    <option value="gunluk">Günlük</option>
                    <option value="haftalik">Haftalık</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void otomatikDurumDegistir(!otomatikAktif, otomatikPeriyot)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer transition-colors ${
                      otomatikAktif
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-purple-950 border-purple-700 text-gray-300 hover:text-white'
                    }`}
                  >
                    {otomatikAktif ? 'AÇIK' : 'KAPALI'}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-purple-900/60 hover:bg-purple-800 text-xs font-bold text-amber-300 border border-purple-700/60 transition-all cursor-pointer"
                >
                  Hedef Ayarlarını Kaydet
                </button>

                <button
                  type="button"
                  disabled={bulutYukleniyor}
                  onClick={bulutaGonderTiklandi}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black text-xs sm:text-sm hover:brightness-110 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer disabled:opacity-50 border border-emerald-400/60"
                >
                  <CloudUpload className="w-4 h-4 shrink-0" />
                  <span>{bulutYukleniyor ? 'Arşive Gönderiliyor...' : "Şimdi DirectAdmin'e Gönder"}</span>
                </button>
              </div>
            </form>
          </div>

          {/* 2. Gerçek 7/24 Otomatik Yedekleme (DirectAdmin Cron + mysqldump) */}
          <div className="bg-[#1C0722] border border-amber-500/40 rounded-2xl p-4 sm:p-6 space-y-3 shadow-xl">
            <h3 className="text-sm font-black text-amber-300 flex items-center gap-2 pb-2.5 border-b border-purple-950">
              <Terminal className="w-4 h-4 text-amber-400 shrink-0" />
              <span>7/24 Otomatik Yedekleme: DirectAdmin Cron (mysqldump)</span>
            </h3>
            <p className="text-xs text-purple-200 leading-relaxed">
              Yukarıdaki otomatik yedek yalnızca yönetim paneli açıkken ve API anahtarının kayıtlı olduğu cihazda çalışır. Panel kapalıyken de kesintisiz ve kayıt sınırı olmayan 7/24 günlük `.sql.gz` yedeği için projedeki{' '}
              <span className="font-mono text-amber-300">directadmin-yedek/cron_yedekle.sh</span> dosyasını DirectAdmin Cron Jobs alanına ekleyin (30 günlük otomatik rotasyon ve gzip doğrulaması hazırdır).
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-[#120415] border border-purple-900/70 rounded-xl p-3">
              <code className="text-[11px] font-mono text-emerald-300 break-all flex-1">{CRON_KOMUTU}</code>
              <button
                type="button"
                onClick={cronKopyala}
                className="px-3 py-1.5 rounded-lg bg-purple-900/70 hover:bg-purple-800 text-amber-300 text-[11px] font-bold inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer"
              >
                {cronKopyalandi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{cronKopyalandi ? 'Kopyalandı' : 'Kopyala'}</span>
              </button>
            </div>
            <p className="text-[11px] text-purple-400">
              Detaylı kurulum adımları ve güvenli PHP arşiv alıcısı: <span className="font-mono text-purple-200">directadmin-yedek/KURULUM_DIRECTADMIN.md</span>
            </p>
          </div>

          {/* 3. Yerel JSON İndir & OTP Korumalı Geri Yükleme */}
          <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <span className="p-3 rounded-2xl bg-amber-500/20 text-amber-400 shrink-0">
                <HardDrive className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-white">Yerel JSON Yedek & OTP Korumalı Geri Yükleme</h4>
                <p className="text-xs text-purple-300">
                  Tüm {YEDEKLENECEK_KOLEKSIYONLAR.length} aktif tabloyu cihazınıza indirin veya yedekten güvenle geri yükleyin.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
              <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-950/60 hover:bg-amber-900 border border-amber-600/50 text-amber-200 font-bold text-xs cursor-pointer transition-all">
                <Upload className="w-4 h-4 text-amber-400 shrink-0" />
                <span>JSON Yedekten Geri Yükle</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={async (e) => {
                    const dosya = e.target.files?.[0];
                    if (!dosya) return;
                    try {
                      const icerik = JSON.parse(await dosya.text());
                      if (!icerik?.veriPaketi || typeof icerik.veriPaketi !== 'object') {
                        mesajGoster('hata', 'Seçilen dosya geçerli bir yedek paketi değil.');
                        return;
                      }
                      if (kritikIslemOtpGerekliMi()) {
                        setBekleyenGeriYuklemePaketi(icerik);
                        return;
                      }
                      setYukleniyor(true);
                      const sonuc = await yedekDosyasindanGeriYukle(icerik);
                      await tablolariTara();
                      if (sonuc.basarisizTablolar.length > 0) {
                        mesajGoster(
                          'hata',
                          `${sonuc.yuklenenKayit} kayıt yüklendi ancak şu tablolarda aktarım başarısız: ${sonuc.basarisizTablolar.join(', ')}`
                        );
                      } else {
                        mesajGoster(
                          'basarili',
                          `${sonuc.yuklenenKoleksiyon} tablodan ${sonuc.yuklenenKayit} kayıt geri yüklendi.`
                        );
                      }
                    } catch {
                      mesajGoster('hata', 'Seçilen dosya geçerli bir yedek paketi değil.');
                    } finally {
                      setYukleniyor(false);
                      e.target.value = '';
                    }
                  }}
                />
              </label>

              <button
                type="button"
                disabled={yukleniyor}
                onClick={yerelDosyaIndir}
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-700 to-purple-800 hover:from-purple-600 hover:to-purple-700 text-white font-bold text-xs shadow-lg transition-all cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{yukleniyor ? 'Paketleniyor...' : 'Yedeği İndir'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sağ Sütun: Doğrulanmış Aktif Tablo İstatistikleri */}
        <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-purple-950">
            <h3 className="text-sm font-black text-white flex items-center gap-2 min-w-0">
              <Database className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">Aktif MySQL Tabloları</span>
            </h3>
            <button
              type="button"
              onClick={() => void tablolariTara()}
              disabled={taraniyor}
              className="p-1.5 rounded-lg bg-purple-950 hover:bg-purple-900 border border-purple-800 text-amber-300 cursor-pointer disabled:opacity-50 shrink-0"
              title="Tabloları yeniden say"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${taraniyor ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {istatistik && (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-xs">
              <span className="text-emerald-200 font-bold">{YEDEKLENECEK_KOLEKSIYONLAR.length} Tablo Doğrulandı</span>
              <span className="font-mono font-black text-emerald-300">{toplamKayit.toLocaleString('tr-TR')} Kayıt</span>
            </div>
          )}

          {engelliTablolar.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-[11px] text-amber-200 space-y-1">
              <div className="font-bold text-amber-300">Tablo Erişim Uyarısı</div>
              <p>
                Şu {engelliTablolar.length} tablo okunamadı:{' '}
                <span className="font-mono text-amber-100">{engelliTablolar.join(', ')}</span>
              </p>
            </div>
          )}

          {siniraUlasanlar.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-[11px] text-rose-200 space-y-1">
              <div className="font-bold text-rose-300">Kayıt Sınırı Uyarısı ({TABLO_OKUMA_LIMITI.toLocaleString('tr-TR')})</div>
              <p>
                Tam yedek için DirectAdmin Cron (`mysqldump`) kullanın:{' '}
                <span className="font-mono text-rose-100">{siniraUlasanlar.join(', ')}</span>
              </p>
            </div>
          )}

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {istatistik ? (
              Object.entries(istatistik).map(([tabloAdi, adet]) => {
                const engelliMi = engelliTablolar.includes(tabloAdi);
                return (
                  <div
                    key={tabloAdi}
                    className="flex items-center justify-between gap-2 bg-[#120415] px-3 py-2 rounded-xl border border-purple-900/50"
                  >
                    <span className="text-[11px] font-bold text-gray-200 font-mono truncate">
                      {tabloAdi}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono shrink-0 whitespace-nowrap ${
                        engelliMi
                          ? 'bg-amber-950/80 text-amber-300 border border-amber-500/40'
                          : 'bg-purple-900/60 text-amber-300'
                      }`}
                    >
                      {engelliMi ? 'Erişim Yok' : `${adet} Kayıt`}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 text-xs text-purple-400">Tablolar taranıyor...</div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 flex items-start gap-2 text-[11px] text-amber-200">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>API anahtarınızı kimseyle paylaşmayın ve yedekleri sunucuda mutlaka public_html dışında saklayın.</span>
          </div>
        </div>
      </div>

      <OtpDogrulamaModali
        acikMi={Boolean(bekleyenGeriYuklemePaketi)}
        baslik="Veritabanı Geri Yükleme OTP Onayı"
        aciklama="Seçilen JSON yedek dosyasını canlı veritabanına geri yüklemek kritik bir işlemdir. Devam etmek için 6 haneli Authenticator kodunu giriniz."
        onKapat={() => setBekleyenGeriYuklemePaketi(null)}
        onOnaylandi={async () => {
          if (!bekleyenGeriYuklemePaketi) return;
          setYukleniyor(true);
          try {
            const sonuc = await yedekDosyasindanGeriYukle(bekleyenGeriYuklemePaketi);
            await tablolariTara();
            if (sonuc.basarisizTablolar.length > 0) {
              mesajGoster(
                'hata',
                `${sonuc.yuklenenKayit} kayıt yüklendi ancak şu tablolarda aktarım başarısız: ${sonuc.basarisizTablolar.join(', ')}`
              );
            } else {
              mesajGoster(
                'basarili',
                `${sonuc.yuklenenKoleksiyon} tablodan ${sonuc.yuklenenKayit} kayıt geri yüklendi.`
              );
            }
          } finally {
            setBekleyenGeriYuklemePaketi(null);
            setYukleniyor(false);
          }
        }}
      />
    </div>
  );
};
