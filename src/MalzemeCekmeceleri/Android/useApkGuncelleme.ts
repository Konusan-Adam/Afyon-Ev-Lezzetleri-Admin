import { useState, useEffect, useCallback } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/src/veritabani/FirebaseIstemcisi';
import { firestoreYetkiHatasiBildir, IslemTipi } from '@/src/veritabani/FirebaseHataYoneticisi';
import {
  androidOrtamindaMi,
  apkGuncelleIndirVeKur,
  uygulamaSurumuGetir,
} from './AndroidKopruServisi';

declare const __APK_DERLEME_ZAMANI__: string | undefined;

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

interface BekleyenGuncellemeKaydi {
  releaseAnahtari: string;
  surumKodu: number;
  derlemeZamani: string;
}

const APK_AYAR_KOLEKSIYONU = 'sistem_ayarlari';
const APK_AYAR_BELGESI = 'apk_guncelleme';
const BEKLEYEN_INDIRME_ANAHTARI = 'afyon_apk_bekleyen_guncelleme_v1';
const KURULU_RELEASE_ANAHTARI = 'afyon_apk_kurulu_release_v1';

const DERLEME_ZAMANI =
  typeof __APK_DERLEME_ZAMANI__ === 'string' ? __APK_DERLEME_ZAMANI__ : '';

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

function semverAyikla(...kaynaklar: Array<string | undefined | null>): string | null {
  for (const kaynak of kaynaklar) {
    if (!kaynak) continue;
    const eslesme = kaynak.match(/v?(\d+\.\d+\.\d+)/i);
    if (eslesme?.[1]) return eslesme[1];
  }
  return null;
}

function etiketSirasiAyikla(metin?: string | null): number | null {
  if (!metin) return null;
  const eslesme = metin.trim().match(/(?:^|[^0-9])(\d+)$/);
  return eslesme ? parseInt(eslesme[1], 10) : null;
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

export function surumEtiketiBicimle(etiket: string): string {
  const temiz = etiket.trim();
  if (!temiz) return '';
  return /^\d/.test(temiz) ? `v${temiz}` : temiz;
}

function kuruluReleaseAnahtariniOku(mevcutSurumKodu?: number): string {
  if (typeof window === 'undefined') return '';
  try {
    const hamBekleyen = localStorage.getItem(BEKLEYEN_INDIRME_ANAHTARI);
    if (hamBekleyen) {
      const bekleyen = JSON.parse(hamBekleyen) as Partial<BekleyenGuncellemeKaydi>;
      const surumArtti =
        typeof mevcutSurumKodu === 'number' &&
        typeof bekleyen.surumKodu === 'number' &&
        mevcutSurumKodu > bekleyen.surumKodu;
      const paketYenilendi =
        Boolean(DERLEME_ZAMANI) &&
        Boolean(bekleyen.derlemeZamani) &&
        bekleyen.derlemeZamani !== DERLEME_ZAMANI;

      if ((surumArtti || paketYenilendi) && bekleyen.releaseAnahtari) {
        localStorage.setItem(KURULU_RELEASE_ANAHTARI, bekleyen.releaseAnahtari);
        localStorage.removeItem(BEKLEYEN_INDIRME_ANAHTARI);
      }
    }
    return localStorage.getItem(KURULU_RELEASE_ANAHTARI) || '';
  } catch {
    return '';
  }
}

export function useApkGuncelleme() {
  const envObj = (import.meta as unknown as { env?: Record<string, string> }).env || {};
  const envRepo = githubRepoNormalizeEt(envObj.VITE_GITHUB_APK_REPO || '');
  const envReleaseTag = (envObj.VITE_GITHUB_RELEASE_TAG || '').trim();
  const envReleaseId = (envObj.VITE_GITHUB_RELEASE_ID || '').trim();

  const [meta, setMeta] = useState<ApkMetaBilgisi | null>(null);
  const [githubRepo, setGithubRepo] = useState<string>(envRepo);
  const [githubIndirmeUrl, setGithubIndirmeUrl] = useState<string | null>(null);
  const [githubSurumAdi, setGithubSurumAdi] = useState<string | null>(null);
  const [githubYayinTarihi, setGithubYayinTarihi] = useState<string | null>(null);
  const [githubReleaseAnahtari, setGithubReleaseAnahtari] = useState<string | null>(null);
  const [githubGuncellemeHazir, setGithubGuncellemeHazir] = useState(false);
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
          } catch (okumaHatasi) {
            firestoreYetkiHatasiBildir(
              okumaHatasi,
              IslemTipi.GET,
              `${APK_AYAR_KOLEKSIYONU}/${APK_AYAR_BELGESI}`
            );
            etkinRepo = envRepo;
            if (!etkinRepo) {
              setHata('APK güncelleme deposu ayarı Firestore üzerinden okunamadı.');
            }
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
              id?: number;
              tag_name?: string;
              name?: string;
              body?: string;
              published_at?: string;
              assets?: Array<{
                name?: string;
                browser_download_url?: string;
                updated_at?: string;
              }>;
            };
            const varliklar = Array.isArray(release.assets) ? release.assets : [];
            const apkVarlik =
              varliklar.find((a) => a.name?.toLowerCase() === 'afyon-admin.apk') ||
              varliklar.find((a) => a.name?.toLowerCase().endsWith('.apk')) ||
              null;

            const semver = semverAyikla(release.tag_name, release.name, release.body);
            const gorunenEtiket =
              semver || (release.tag_name ? release.tag_name.replace(/^v/i, '') : null);

            if (apkVarlik?.browser_download_url && gorunenEtiket) {
              const yayinTarihi = apkVarlik.updated_at || release.published_at || '';
              const releaseAnahtari = `${release.id || release.tag_name}:${yayinTarihi}`;
              const kuruluAnahtar = kuruluReleaseAnahtariniOku(kuruluSurum?.surumKodu);

              let yeniMi = false;
              const ayniCiReleaseMi =
                (envReleaseId && release.id && envReleaseId === String(release.id)) ||
                (envReleaseTag &&
                  release.tag_name &&
                  envReleaseTag.toLowerCase() === release.tag_name.toLowerCase());

              if (!ayniCiReleaseMi && kuruluAnahtar !== releaseAnahtari) {
                if (semver && kuruluSurum?.surumAdi) {
                  yeniMi = surumKarsilastir(semver, kuruluSurum.surumAdi) > 0;
                } else if (envReleaseTag && release.tag_name) {
                  const uzakSira = etiketSirasiAyikla(release.tag_name);
                  const kuruluSira = etiketSirasiAyikla(envReleaseTag);
                  if (uzakSira !== null && kuruluSira !== null) {
                    yeniMi = uzakSira > kuruluSira;
                  } else {
                    const yayinMs = Date.parse(yayinTarihi);
                    const derlemeMs = Date.parse(DERLEME_ZAMANI);
                    yeniMi =
                      Number.isFinite(yayinMs) && Number.isFinite(derlemeMs)
                        ? yayinMs > derlemeMs - 60_000
                        : true;
                  }
                } else {
                  const yayinMs = Date.parse(yayinTarihi);
                  const derlemeMs = Date.parse(DERLEME_ZAMANI);
                  yeniMi =
                    Number.isFinite(yayinMs) && Number.isFinite(derlemeMs)
                      ? yayinMs > derlemeMs + 15_000
                      : false;
                }
              }

              setGithubIndirmeUrl(apkVarlik.browser_download_url);
              setGithubSurumAdi(gorunenEtiket);
              setGithubYayinTarihi(yayinTarihi || null);
              setGithubReleaseAnahtari(releaseAnahtari);
              setGithubGuncellemeHazir(yeniMi);
            } else {
              setGithubIndirmeUrl(null);
              setGithubSurumAdi(null);
              setGithubYayinTarihi(null);
              setGithubReleaseAnahtari(null);
              setGithubGuncellemeHazir(false);
              setHata('Son GitHub sürümünde (Release) .apk dosyası bulunamadı.');
            }
          } else {
            setGithubIndirmeUrl(null);
            setGithubSurumAdi(null);
            setGithubYayinTarihi(null);
            setGithubReleaseAnahtari(null);
            setGithubGuncellemeHazir(false);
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
          setGithubReleaseAnahtari(null);
          setGithubGuncellemeHazir(false);
        }
      } catch (e) {
        setHata(e instanceof Error ? e.message : 'APK güncelleme kontrolü başarısız oldu.');
      } finally {
        setKontrolEdiliyor(false);
      }
    },
    [envRepo, envReleaseId, envReleaseTag, kuruluSurum?.surumAdi, kuruluSurum?.surumKodu]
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
          setGithubReleaseAnahtari(null);
          setGithubGuncellemeHazir(false);
          return true;
        } catch (e) {
          firestoreYetkiHatasiBildir(
            e,
            IslemTipi.WRITE,
            `${APK_AYAR_KOLEKSIYONU}/${APK_AYAR_BELGESI}`
          );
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
        firestoreYetkiHatasiBildir(
          e,
          IslemTipi.WRITE,
          `${APK_AYAR_KOLEKSIYONU}/${APK_AYAR_BELGESI}`
        );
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
      ((meta && meta.surumKodu > kuruluSurum.surumKodu) || githubGuncellemeHazir)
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

    if (githubReleaseAnahtari && typeof window !== 'undefined') {
      try {
        const kayit: BekleyenGuncellemeKaydi = {
          releaseAnahtari: githubReleaseAnahtari,
          surumKodu: kuruluSurum?.surumKodu || 0,
          derlemeZamani: DERLEME_ZAMANI,
        };
        localStorage.setItem(BEKLEYEN_INDIRME_ANAHTARI, JSON.stringify(kayit));
      } catch {}
    }

    setHata(null);
    if (androidIcindeMi) {
      setIndirDurumMesaji('Güncel APK indiriliyor, lütfen birkaç saniye bekleyin...');
      apkGuncelleIndirVeKur(hedefUrl);
    } else if (typeof window !== 'undefined') {
      const baglanti = document.createElement('a');
      baglanti.href = hedefUrl;
      baglanti.download = meta?.apkDosyaAdi || 'afyon-admin.apk';
      document.body.appendChild(baglanti);
      baglanti.click();
      document.body.removeChild(baglanti);
    }
  }, [androidIcindeMi, githubIndirmeUrl, githubReleaseAnahtari, kuruluSurum?.surumKodu, meta]);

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
