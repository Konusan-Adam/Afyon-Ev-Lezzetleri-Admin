import { useState, useEffect, useCallback } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/src/veritabani/FirebaseIstemcisi';
import {
  androidOrtamindaMi,
  apkGuncelleIndirVeKur,
  uygulamaSurumuGetir,
} from './AndroidKopruServisi';

export interface ApkMetaBilgisi {
  rol: string;
  paketKimligi: string;
  uygulamaAdi: string;
  apkDosyaAdi: string;
  surumKodu: number;
  surumAdi: string;
  boyutByte: number;
  boyutMb: number;
  sha256: string;
  imzaliMi: boolean;
  imzaYontemleri: string[];
  derlemeModu: string;
  indirmeYolu: string;
  olusturmaTarihi: string;
}

const APK_AYAR_KOLEKSIYONU = 'sistem_ayarlari';
const APK_AYAR_BELGESI = 'apk_guncelleme';

export function githubRepoNormalizeEt(girdi: string): string {
  const temiz = girdi
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  const parcalar = temiz.split('/').filter(Boolean);
  if (parcalar.length >= 2) {
    const aday = `${parcalar[0]}/${parcalar[1]}`;
    if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(aday)) {
      return aday;
    }
  }
  return '';
}

function surumKarsilastir(yeni: string, mevcut: string): number {
  const a = yeni.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const b = mevcut.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const fark = (a[i] || 0) - (b[i] || 0);
    if (fark !== 0) return fark;
  }
  return 0;
}

export function useApkGuncelleme() {
  const envRepo = githubRepoNormalizeEt(
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GITHUB_APK_REPO || ''
  );

  const [meta, setMeta] = useState<ApkMetaBilgisi | null>(null);
  const [githubRepo, setGithubRepo] = useState<string>(envRepo);
  const [githubIndirmeUrl, setGithubIndirmeUrl] = useState<string | null>(null);
  const [githubSurumAdi, setGithubSurumAdi] = useState<string | null>(null);
  const [githubYayinTarihi, setGithubYayinTarihi] = useState<string | null>(null);
  const [kontrolEdiliyor, setKontrolEdiliyor] = useState(false);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [indirDurumMesaji, setIndirDurumMesaji] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);

  const androidIcindeMi = androidOrtamindaMi();
  const kuruluSurum = uygulamaSurumuGetir();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const dinle = (olay: Event) => {
      const detay = (olay as CustomEvent<{ durum?: string; mesaj?: string }>).detail;
      if (!detay?.mesaj) return;
      if (detay.durum === 'hata') {
        setHata(detay.mesaj);
        setIndirDurumMesaji(null);
      } else {
        setIndirDurumMesaji(detay.mesaj);
        setHata(null);
      }
    };
    window.addEventListener('afyon_apk_durum', dinle);
    return () => window.removeEventListener('afyon_apk_durum', dinle);
  }, []);

  const simdiKontrolEt = useCallback(
    async (zorlaRepo?: string) => {
      setKontrolEdiliyor(true);
      setHata(null);
      try {
        const yereldeSunucuVarMi =
          typeof window !== 'undefined' &&
          window.location.hostname !== 'appassets.androidplatform.net';

        if (yereldeSunucuVarMi) {
          try {
            const yerelYanit = await fetch('/api/apk/meta', { cache: 'no-store' });
            const icerikTipi = yerelYanit.headers.get('content-type') || '';
            if (yerelYanit.ok && icerikTipi.includes('application/json')) {
              const veri = (await yerelYanit.json()) as ApkMetaBilgisi;
              setMeta(veri);
            } else {
              setMeta(null);
            }
          } catch {
            setMeta(null);
          }
        } else {
          setMeta(null);
        }

        let etkinRepo = zorlaRepo ? githubRepoNormalizeEt(zorlaRepo) : '';
        if (!etkinRepo) {
          try {
            const ayarSnap = await getDoc(doc(db, APK_AYAR_KOLEKSIYONU, APK_AYAR_BELGESI));
            const dbRepo = ayarSnap.exists()
              ? githubRepoNormalizeEt(String(ayarSnap.data()?.githubRepo || ''))
              : '';
            etkinRepo = dbRepo || envRepo;
          } catch {
            etkinRepo = envRepo;
          }
        }
        setGithubRepo(etkinRepo);

        if (etkinRepo) {
          const ghYanit = await fetch(
            `https://api.github.com/repos/${etkinRepo}/releases/latest`,
            {
              headers: { Accept: 'application/vnd.github+json' },
              cache: 'no-store',
            }
          );

          if (ghYanit.ok) {
            const release = (await ghYanit.json()) as {
              tag_name?: string;
              published_at?: string;
              assets?: Array<{ name?: string; browser_download_url?: string }>;
            };
            const varliklar = Array.isArray(release.assets) ? release.assets : [];
            const apkVarlik =
              varliklar.find((a) => a.name?.toLowerCase() === 'afyon-admin.apk') ||
              varliklar.find((a) => a.name?.toLowerCase().endsWith('.apk')) ||
              null;

            if (apkVarlik?.browser_download_url && release.tag_name) {
              setGithubIndirmeUrl(apkVarlik.browser_download_url);
              setGithubSurumAdi(release.tag_name.replace(/^v/i, ''));
              setGithubYayinTarihi(release.published_at || null);
            } else {
              setGithubIndirmeUrl(null);
              setGithubSurumAdi(null);
              setGithubYayinTarihi(null);
              setHata('Son GitHub sürümünde (Release) .apk dosyası bulunamadı.');
            }
          } else {
            setGithubIndirmeUrl(null);
            setGithubSurumAdi(null);
            setGithubYayinTarihi(null);
            if (ghYanit.status === 404) {
              setHata('GitHub deposunda henüz yayınlanmış (Release) APK bulunamadı.');
            } else if (ghYanit.status === 403) {
              setHata('GitHub API istek sınırına ulaşıldı. Bir süre sonra tekrar deneyin.');
            } else {
              setHata(`GitHub sürüm kontrolü başarısız (HTTP ${ghYanit.status}).`);
            }
          }
        } else {
          setGithubIndirmeUrl(null);
          setGithubSurumAdi(null);
          setGithubYayinTarihi(null);
        }
      } catch (e) {
        setHata(e instanceof Error ? e.message : 'APK güncelleme kontrolü başarısız oldu.');
      } finally {
        setKontrolEdiliyor(false);
      }
    },
    [envRepo]
  );

  useEffect(() => {
    void simdiKontrolEt();
  }, [simdiKontrolEt]);

  const githubRepoKaydet = useCallback(
    async (hamRepo: string) => {
      const temiz = hamRepo.trim();
      if (temiz === '') {
        setKaydediliyor(true);
        setHata(null);
        try {
          await setDoc(
            doc(db, APK_AYAR_KOLEKSIYONU, APK_AYAR_BELGESI),
            { githubRepo: '', guncellemeTarihi: new Date().toISOString() },
            { merge: true }
          );
          setGithubRepo('');
          setGithubIndirmeUrl(null);
          setGithubSurumAdi(null);
          setGithubYayinTarihi(null);
          return true;
        } catch (e) {
          setHata(e instanceof Error ? e.message : 'GitHub deposu kaydedilemedi.');
          return false;
        } finally {
          setKaydediliyor(false);
        }
      }

      const norm = githubRepoNormalizeEt(temiz);
      if (!norm) {
        setHata('Geçerli bir GitHub deposu girin (örn: kullanici/afyon-ev-lezzetleri).');
        return false;
      }

      setKaydediliyor(true);
      setHata(null);
      try {
        await setDoc(
          doc(db, APK_AYAR_KOLEKSIYONU, APK_AYAR_BELGESI),
          { githubRepo: norm, guncellemeTarihi: new Date().toISOString() },
          { merge: true }
        );
        await simdiKontrolEt(norm);
        return true;
      } catch (e) {
        setHata(e instanceof Error ? e.message : 'GitHub deposu kaydedilemedi.');
        return false;
      } finally {
        setKaydediliyor(false);
      }
    },
    [simdiKontrolEt]
  );

  const guncelSurumAdi = githubSurumAdi || meta?.surumAdi || null;
  const guncellemeVarMi = Boolean(
    androidIcindeMi &&
      kuruluSurum &&
      ((meta && meta.surumKodu > kuruluSurum.surumKodu) ||
        (guncelSurumAdi && surumKarsilastir(guncelSurumAdi, kuruluSurum.surumAdi) > 0))
  );

  const indirVeKur = useCallback(() => {
    const hedefUrl =
      githubIndirmeUrl ||
      (typeof window !== 'undefined' && meta?.indirmeYolu
        ? `${window.location.origin}${meta.indirmeYolu}`
        : '');

    if (!hedefUrl) {
      setHata('İndirilecek APK bağlantısı bulunamadı. Önce GitHub deposunu kaydedin veya APK derleyin.');
      return;
    }

    setHata(null);
    if (androidIcindeMi) {
      apkGuncelleIndirVeKur(hedefUrl);
    } else if (typeof window !== 'undefined') {
      const baglanti = document.createElement('a');
      baglanti.href = hedefUrl;
      baglanti.download = meta?.apkDosyaAdi || 'afyon-admin.apk';
      document.body.appendChild(baglanti);
      baglanti.click();
      document.body.removeChild(baglanti);
    }
  }, [androidIcindeMi, githubIndirmeUrl, meta]);

  return {
    meta,
    kuruluSurum,
    androidIcindeMi,
    guncellemeVarMi,
    guncelSurumAdi,
    githubRepo,
    githubIndirmeUrl,
    githubSurumAdi,
    githubYayinTarihi,
    kontrolEdiliyor,
    kaydediliyor,
    indirDurumMesaji,
    hata,
    indirVeKur,
    simdiKontrolEt,
    githubRepoKaydet,
  };
}
