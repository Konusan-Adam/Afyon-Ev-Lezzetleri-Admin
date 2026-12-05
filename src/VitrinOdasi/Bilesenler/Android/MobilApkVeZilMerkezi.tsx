import React, { useEffect, useState } from 'react';
import {
  Smartphone,
  Download,
  RefreshCw,
  Music,
  ShieldCheck,
  Volume2,
  BatteryCharging,
  GitBranch,
  Save,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  surumEtiketiBicimle,
  useApkGuncelleme,
} from '@/src/MalzemeCekmeceleri/Android/useApkGuncelleme';
import {
  aktifZilSesiniCal,
  androidOrtamindaMi,
  pilKisitlamasiMuafMi,
  pilKisitlamasiniKaldir,
  tamEkranBildirimIzniVarMi,
  tamEkranBildirimIzniniAc,
  zilAyarlariniGetir,
} from '@/src/MalzemeCekmeceleri/Android/AndroidKopruServisi';
import { HAZIR_ZIL_SECENEKLERI } from '@/src/MalzemeCekmeceleri/Android/ZilSesiOynatici';
import { ZilSesiSecVeEkleModali } from './ZilSesiSecVeEkleModali';

export const MobilApkVeZilMerkezi: React.FC = () => {
  const {
    meta,
    kuruluSurum,
    guncellemeVarMi,
    indirilecekSurum,
    githubRepo,
    githubIndirmeUrl,
    githubSurumAdi,
    kontrolEdiliyor,
    kaydediliyor,
    indirDurumMesaji,
    hata,
    indirVeKur,
    simdiKontrolEt,
    githubRepoKaydet,
  } = useApkGuncelleme();

  const [zilModaliAcik, setZilModaliAcik] = useState(false);
  const [repoGirdisi, setRepoGirdisi] = useState(githubRepo);
  const [kayitBildirimi, setKayitBildirimi] = useState(false);

  useEffect(() => {
    setRepoGirdisi(githubRepo);
  }, [githubRepo]);

  const androidIcinde = androidOrtamindaMi();
  const mevcutZil = zilAyarlariniGetir();
  const indirilebilirMi = Boolean(meta || githubIndirmeUrl);
  const [pilMuaf, setPilMuaf] = useState(() => (androidIcinde ? pilKisitlamasiMuafMi() : true));
  const [tamEkranIzinli, setTamEkranIzinli] = useState(() =>
    androidIcinde ? tamEkranBildirimIzniVarMi() : true
  );

  useEffect(() => {
    if (!androidIcinde) return;
    const guncelle = () => {
      setPilMuaf(pilKisitlamasiMuafMi());
      setTamEkranIzinli(tamEkranBildirimIzniVarMi());
    };
    window.addEventListener('focus', guncelle);
    document.addEventListener('visibilitychange', guncelle);
    return () => {
      window.removeEventListener('focus', guncelle);
      document.removeEventListener('visibilitychange', guncelle);
    };
  }, [androidIcinde]);

  const seciliZilEtiketi =
    mevcutZil.seciliKimlik === 'ozel'
      ? mevcutZil.ozelSesAdi || 'Özel Yüklenen Ses'
      : HAZIR_ZIL_SECENEKLERI.find((z) => z.kimlik === mevcutZil.seciliKimlik)?.ad || 'Acil Sipariş Sireni';

  const handleRepoKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setKayitBildirimi(false);
    const basarili = await githubRepoKaydet(repoGirdisi);
    if (basarili) {
      setKayitBildirimi(true);
      setTimeout(() => setKayitBildirimi(false), 3000);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Android APK İndirme & Güncelleme Kartı */}
        <div className="p-5 rounded-2xl bg-[#180A1F] border border-[#3E1646] space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white">Afyon Patron Native Android APK</h3>
                <p className="text-[11px] text-purple-300">
                  Capacitor olmadan saf Android arka plan servisi ile imzalı APK
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void simdiKontrolEt()}
              disabled={kontrolEdiliyor}
              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#120614] border border-purple-900/60 text-purple-200 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${kontrolEdiliyor ? 'animate-spin' : ''}`} />
              <span>Yenile</span>
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-[#120614] border border-purple-900/50 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Paket Kimliği:</span>
              <span className="font-mono text-amber-300 text-[11px]">
                {meta?.paketKimligi || kuruluSurum?.paketKimligi || 'com.afyonevlezzetleri.admin'}
              </span>
            </div>

            {meta && (
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Sunucu Derlemesi:</span>
                <span className="font-bold text-white tabular-nums">
                  v{meta.surumAdi} • {meta.boyutMb} MB
                </span>
              </div>
            )}

            {githubSurumAdi && (
              <div className="flex items-center justify-between">
                <span className="text-gray-400">GitHub Son Sürüm:</span>
                <span className="font-bold text-emerald-300 tabular-nums">
                  {surumEtiketiBicimle(githubSurumAdi)}
                </span>
              </div>
            )}

            {kuruluSurum && (
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Cihazdaki Sürüm:</span>
                <span className="text-sky-300 font-bold tabular-nums">
                  v{kuruluSurum.surumAdi} (kod: {kuruluSurum.surumKodu})
                </span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-gray-400">İmza Durumu:</span>
              <span className="text-emerald-300 font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>JAR v1 + APK v2/v3</span>
              </span>
            </div>

            {!meta && !githubIndirmeUrl && (
              <p className="text-[11px] text-gray-400 pt-1 border-t border-purple-900/40">
                Telefonlardan otomatik güncelleme için aşağıya GitHub Release deponuzu girip kaydedin.
              </p>
            )}
          </div>

          <form onSubmit={handleRepoKaydet} className="space-y-2">
            <label className="block text-[11px] font-bold text-purple-200 flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-amber-400" />
              <span>GitHub APK Güncelleme Deposu</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={repoGirdisi}
                onChange={(e) => setRepoGirdisi(e.target.value)}
                placeholder="kullanici/afyon-ev-lezzetleri"
                className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#120614] border border-purple-900/60 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={kaydediliyor}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-purple-900/60 hover:bg-purple-800/80 border border-purple-700/60 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5 text-amber-300" />
                <span>{kaydediliyor ? 'Kaydediliyor...' : 'Kaydet'}</span>
              </button>
            </div>
            {kayitBildirimi && (
              <div className="text-[11px] text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>GitHub deposu kaydedildi ve kontrol edildi.</span>
              </div>
            )}
          </form>

          {indirDurumMesaji && (
            <div className="p-2.5 rounded-xl bg-sky-950/50 border border-sky-700/50 text-[11px] text-sky-200">
              {indirDurumMesaji}
            </div>
          )}

          {hata && (
            <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-700/50 text-[11px] text-rose-200 flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              <span>{hata}</span>
            </div>
          )}

          <button
            type="button"
            onClick={indirVeKur}
            disabled={!indirilebilirMi}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-gray-950 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>
              {androidIcinde
                ? guncellemeVarMi && githubSurumAdi
                  ? `Güncellemeyi İndir ve Kur (${surumEtiketiBicimle(githubSurumAdi)})`
                  : 'Uygulamayı Güncelle / Kur'
                : `${meta?.apkDosyaAdi || 'afyon-admin.apk'} İndir${
                    indirilecekSurum ? ` (${surumEtiketiBicimle(indirilecekSurum)})` : ''
                  }`}
            </span>
          </button>
        </div>

        {/* Zil Sesi & Arka Plan Alarm Yönetimi */}
        <div className="p-5 rounded-2xl bg-[#180A1F] border border-[#3E1646] space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-800/30 border border-purple-600/40 flex items-center justify-center text-amber-300 shrink-0">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Arka Plan Zil & Siren Ayarları</h3>
              <p className="text-[11px] text-purple-300">
                Ekran kapalıyken çalacak zil sesini seçin veya cihazınızdan özel ses yükleyin
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#120614] border border-purple-900/50 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-gray-400">Aktif Melodi:</span>
              <span className="font-bold text-amber-300 truncate">{seciliZilEtiketi}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Ses Seviyesi:</span>
              <span className="font-mono font-bold text-white tabular-nums">
                %{Math.round(mevcutZil.sesSeviyesi * 100)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setZilModaliAcik(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#7B258B] hover:bg-[#8C2B9E] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Music className="w-4 h-4" />
              <span>Zil Sesi Seç & Ekle</span>
            </button>

            <button
              type="button"
              onClick={() => aktifZilSesiniCal('Alarm Testi', 'Afyon Patron arka plan alarm testi', androidIcinde)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#120614] hover:bg-[#240C28] border border-purple-800/60 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>Zili Test Et</span>
            </button>
          </div>

          {androidIcinde && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={pilKisitlamasiniKaldir}
                className={`w-full min-h-[40px] px-4 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                  pilMuaf
                    ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-300'
                    : 'bg-sky-950/40 border-sky-700/50 text-sky-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <BatteryCharging className="w-4 h-4 shrink-0" />
                  <span>Pil Kısıtlamasından Muafiyet</span>
                </span>
                <span className="text-[11px]">{pilMuaf ? 'Aktif' : 'İzin Ver'}</span>
              </button>

              <button
                type="button"
                onClick={tamEkranBildirimIzniniAc}
                className={`w-full min-h-[40px] px-4 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                  tamEkranIzinli
                    ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-300'
                    : 'bg-amber-950/40 border-amber-700/50 text-amber-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Kilit Ekranı Tam Ekran Alarm İzni</span>
                </span>
                <span className="text-[11px]">{tamEkranIzinli ? 'Aktif' : 'İzin Ver'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <ZilSesiSecVeEkleModali
        acikMi={zilModaliAcik}
        onKapat={() => setZilModaliAcik(false)}
      />
    </div>
  );
};
