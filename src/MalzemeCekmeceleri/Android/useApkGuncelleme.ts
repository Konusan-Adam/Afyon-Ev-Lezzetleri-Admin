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
const VARSAYILAN_GITHUB_REPO = 'Konusan-Adam/Afyon-Ev-Lezzetleri-Admin';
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
    const eslesme = kaynak.match(/(?:^|[^0-9.])v?(\d+\.\d+\.\d+)(?:[^0-9.]|$)/i);
    if (eslesme?.[1]) return eslesme[1];
  }
  return null;
}

function sayiVektoruAyikla(metin?: string | null): number[] | null {
  if (!metin) return null;
  const eslesmeler = metin.match(/\d+/g);
  if (!eslesmeler || eslesmeler.length === 0) return null;
  return eslesmeler.map((n) => parseInt(n, 10));
}

function vektorKarsilastir(a: number[], b: number[]): number {
  const enUzun = Math.max(a.length, b.length);
  for (let i = 0; i < enUzun; i++) {
    const fark = (a[i] || 0) - (b[i] || 0);
    if (fark !== 0) return fark;
  }
  return 0;
}

function surumKarsilastir(yeni: string, mevcut: string): number {
  const a = yeni.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const b = mevcut.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  return vektorKarsilastir(a, b);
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

        let yerelMetaVeri: ApkMetaBilgisi | null = null;
        if (yereldeSunucuVarMi) {
          try {
            const yerelYanit = await fetch('/api/apk/meta', { cache: 'no-store' });
            const icerikTipi = yerelYanit.headers.get('content-type') || '';
            if (yerelYanit.ok && icerikTipi.includes('application/json')) {
              yerelMetaVeri = (await yerelYanit.json()) as ApkMetaBilgisi;
              setMeta(yerelMetaVeri);
            } else {
              setMeta(null);
            }
          } catch {
            setMeta(null);
          }
        } else {
          setMeta(null);
        }

        let surumHaritasi: Record<string, number> = {};
        let etkinRepo = zorlaRepo ? githubRepoNormalizeEt(zorlaRepo) : '';
        try {
          const ayarSnap = await getDoc(doc(db, APK_AYAR_KOLEKSIYONU, APK_AYAR_BELGESI));
          const ayarVeri = ayarSnap.exists() ? ayarSnap.data() : undefined;
          const hamHarita = ayarVeri?.surumHaritasi;
          if (hamHarita && typeof hamHarita === 'object') {
            for (const [k, v] of Object.entries(hamHarita as Record<string, unknown>)) {
              if (typeof v === 'number' && Number.isFinite(v)) {
                surumHaritasi[k.toLowerCase()] = v;
              }
            }
          }

          if (!etkinRepo) {
            const dbRepo = ayarVeri
              ? githubRepoNormalizeEt(String(ayarVeri.githubRepo || ''))
              : '';
            etkinRepo = dbRepo || envRepo || VARSAYILAN_GITHUB_REPO;
          }

          // Sunucuda yeni bir APK derlendiyse sha256 -> surumKodu eslesmesini bir kez kaydet (en fazla 10 kayit)
          const yerelSha = yerelMetaVeri?.sha256?.trim().toLowerCase();
          if (
            yerelSha &&
            typeof yerelMetaVeri?.surumKodu === 'number' &&
            surumHaritasi[yerelSha] !== yerelMetaVeri.surumKodu
          ) {
            const guncelHaritaEntries = Object.entries({
              ...surumHaritasi,
              [yerelSha]: yerelMetaVeri.surumKodu,
            })
              .sort(([, a], [, b]) => b - a)
              .slice(0, 10);
            surumHaritasi = Object.fromEntries(guncelHaritaEntries);
            void setDoc(
              doc(db, APK_AYAR_KOLEKSIYONU, APK_AYAR_BELGESI),
              {
                surumHaritasi,
                guncellemeTarihi: new Date().toISOString(),
              },
              { merge: true }
            ).catch(() => {});
          }
        } catch (okumaHatasi) {
          firestoreYetkiHatasiBildir(
            okumaHatasi,
            IslemTipi.GET,
            `${APK_AYAR_KOLEKSIYONU}/${APK_AYAR_BELGESI}`
          );
          if (!etkinRepo) {
            etkinRepo = envRepo || VARSAYILAN_GITHUB_REPO;
          }
        }
        setGithubRepo(etkinRepo);

        if (etkinRepo) {
          type GithubRelease = {
            id?: number;
            draft?: boolean;
            tag_name?: string;
            name?: string;
            body?: string;
            published_at?: string;
            created_at?: string;
            assets?: Array<{
              id?: number;
              name?: string;
              size?: number;
              digest?: string | null;
              browser_download_url?: string;
              updated_at?: string;
              created_at?: string;
            }>;
          };

          const releaseCek = async (repoAdi: string) => {
            const yanit = await fetch(
              `https://api.github.com/repos/${repoAdi}/releases?per_page=8`,
              {
                headers: { Accept: 'application/vnd.github+json' },
                cache: 'no-store',
              }
            );
            let bulunan: GithubRelease | null = null;
            if (yanit.ok) {
              const liste = (await yanit.json()) as GithubRelease[];
              if (Array.isArray(liste)) {
                bulunan =
                  liste.find(
                    (r) =>
                      !r.draft &&
                      Array.isArray(r.assets) &&
                      r.assets.some((a) => a.name?.toLowerCase().endsWith('.apk'))
                  ) ||
                  liste.find((r) => !r.draft) ||
                  null;
              }
            }
            return { status: yanit.status, release: bulunan };
          };

          let { status: sonStatus, release } = await releaseCek(etkinRepo);

          if (
            !zorlaRepo &&
            (!release || sonStatus === 404) &&
            etkinRepo.toLowerCase() !== VARSAYILAN_GITHUB_REPO.toLowerCase()
          ) {
            const yedekSonuc = await releaseCek(VARSAYILAN_GITHUB_REPO);
            if (yedekSonuc.release) {
              etkinRepo = VARSAYILAN_GITHUB_REPO;
              setGithubRepo(VARSAYILAN_GITHUB_REPO);
              sonStatus = yedekSonuc.status;
              release = yedekSonuc.release;
            }
          }

          if (release) {
            const varliklar = Array.isArray(release.assets) ? release.assets : [];
            const apkVarliklar = varliklar.filter((a) =>
              a.name?.toLowerCase().endsWith('.apk')
            );
            const apkVarlik =
              [...apkVarliklar].sort(
                (a, b) =>
                  (Date.parse(b.updated_at || b.created_at || '') || 0) -
                  (Date.parse(a.updated_at || a.created_at || '') || 0)
              )[0] || null;

            const semver = semverAyikla(release.tag_name, release.name);
            const gorunenEtiket =
              semver ||
              release.tag_name?.trim() ||
              release.name?.trim() ||
              (apkVarlik ? 'Güncel' : null);

            if (apkVarlik?.browser_download_url && gorunenEtiket) {
              const yayinTarihi =
                apkVarlik.updated_at ||
                release.published_at ||
                apkVarlik.created_at ||
                release.created_at ||
                '';
              const uzakSha256 = String(apkVarlik.digest || '')
                .replace(/^sha256:/i, '')
                .trim()
                .toLowerCase();
              const releaseAnahtari = `${release.id || release.tag_name}:${apkVarlik.id || ''}:${uzakSha256 || yayinTarihi}`;
              const kuruluAnahtar = kuruluReleaseAnahtariniOku(kuruluSurum?.surumKodu);

              const yayinMs = Date.parse(yayinTarihi);
              const derlemeMs = Date.parse(DERLEME_ZAMANI);
              const varlikSonradanYuklendi =
                Number.isFinite(yayinMs) &&
                Number.isFinite(derlemeMs) &&
                yayinMs > derlemeMs + 300_000;

              const ayniCiReleaseMi =
                !varlikSonradanYuklendi &&
                Boolean(
                  (envReleaseId && release.id && envReleaseId === String(release.id)) ||
                    (envReleaseTag &&
                      release.tag_name &&
                      envReleaseTag.trim().toLowerCase() ===
                        release.tag_name.trim().toLowerCase())
                );

              const uzakSurumKodu = uzakSha256 ? surumHaritasi[uzakSha256] : undefined;
              const kuruluShaEslesiyorMu = Boolean(
                uzakSha256 &&
                  kuruluSurum?.apkSha256 &&
                  uzakSha256 === kuruluSurum.apkSha256.trim().toLowerCase()
              );

              let yeniMi = false;

              if (kuruluShaEslesiyorMu) {
                yeniMi = false;
              } else if (
                typeof uzakSurumKodu === 'number' &&
                typeof kuruluSurum?.surumKodu === 'number'
              ) {
                yeniMi = uzakSurumKodu > kuruluSurum.surumKodu;
              } else if (!ayniCiReleaseMi && kuruluAnahtar !== releaseAnahtari) {
                if (semver && kuruluSurum?.surumAdi) {
                  const semverFark = surumKarsilastir(semver, kuruluSurum.surumAdi);
                  if (semverFark > 0) {
                    yeniMi = true;
                  } else if (semverFark === 0) {
                    yeniMi =
                      Number.isFinite(yayinMs) && Number.isFinite(derlemeMs)
                        ? yayinMs > derlemeMs + 30_000
                        : Boolean(envReleaseId && release.id && envReleaseId !== String(release.id));
                  } else {
                    yeniMi = false;
                  }
                } else if (envReleaseTag && release.tag_name) {
                  const uzakVektor = sayiVektoruAyikla(release.tag_name);
                  const kuruluVektor = sayiVektoruAyikla(envReleaseTag);
                  if (uzakVektor && kuruluVektor) {
                    const vektorFark = vektorKarsilastir(uzakVektor, kuruluVektor);
                    if (vektorFark > 0) {
                      yeniMi = true;
                    } else if (vektorFark < 0) {
                      yeniMi = false;
                    } else {
                      yeniMi =
                        Number.isFinite(yayinMs) && Number.isFinite(derlemeMs)
                          ? yayinMs > derlemeMs + 30_000
                          : true;
                    }
                  } else {
                    yeniMi =
                      Number.isFinite(yayinMs) && Number.isFinite(derlemeMs)
                        ? yayinMs > derlemeMs - 60_000
                        : true;
                  }
                } else {
                  yeniMi =
                    Number.isFinite(yayinMs) && Number.isFinite(derlemeMs)
                      ? yayinMs > derlemeMs + 15_000
                      : !Number.isFinite(derlemeMs);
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
            if (sonStatus === 404) {
              setHata('GitHub deposunda henüz yayınlanmış (Release) APK bulunamadı.');
            } else if (sonStatus === 403) {
              setHata('GitHub API istek sınırına ulaşıldı. Bir süre sonra tekrar deneyin.');
            } else {
              setHata(`GitHub sürüm kontrolü başarısız (HTTP ${sonStatus}).`);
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
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('afyon_apk_repo_guncellendi'));
        }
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

  const yerelIndirmeUrl =
    !androidIcindeMi && typeof window !== 'undefined' && meta?.indirmeYolu
      ? `${window.location.origin}${meta.indirmeYolu}`
      : '';

  const githubDahaYeniMi = (() => {
    if (!githubIndirmeUrl) return false;
    if (!meta) return true;
    const ghSemver = semverAyikla(githubSurumAdi);
    if (ghSemver && meta.surumAdi) {
      const fark = surumKarsilastir(ghSemver, meta.surumAdi);
      if (fark !== 0) return fark > 0;
    }
    const ghMs = Date.parse(githubYayinTarihi || '');
    const yerelMs = Date.parse(meta.olusturmaTarihi || '');
    if (Number.isFinite(ghMs) && Number.isFinite(yerelMs)) {
      return ghMs > yerelMs + 60_000;
    }
    return false;
  })();

  const indirilecekUrl = androidIcindeMi
    ? githubIndirmeUrl || ''
    : yerelIndirmeUrl && !githubDahaYeniMi
      ? yerelIndirmeUrl
      : githubIndirmeUrl || yerelIndirmeUrl;

  const indirilecekSurum =
    indirilecekUrl === yerelIndirmeUrl && meta?.surumAdi
      ? meta.surumAdi
      : githubSurumAdi || meta?.surumAdi || null;

  const indirVeKur = useCallback(async () => {
    const hedefUrl = indirilecekUrl;

    if (!hedefUrl) {
      setHata('İndirilecek APK bağlantısı bulunamadı. Önce GitHub deposunu kaydedin veya APK derleyin.');
      return;
    }

    if (githubReleaseAnahtari && typeof window !== 'undefined' && hedefUrl === githubIndirmeUrl) {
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
      return;
    }

    if (typeof window === 'undefined') return;

    const dosyaAdi = meta?.apkDosyaAdi || 'afyon-admin.apk';
    if (hedefUrl === yerelIndirmeUrl) {
      setIndirDurumMesaji(`APK hazırlanıyor (${dosyaAdi})...`);
      try {
        const yanit = await fetch(hedefUrl, {
          cache: 'no-store',
          credentials: 'same-origin',
        });
        const icerikTipi = (yanit.headers.get('content-type') || '').toLowerCase();
        if (!yanit.ok || icerikTipi.includes('text/html')) {
          throw new Error('Sunucu APK dosyası yerine HTML döndürdü.');
        }
        const tampon = await yanit.arrayBuffer();
        const baytlar = new Uint8Array(tampon);
        if (baytlar.length < 100_000 || baytlar[0] !== 0x50 || baytlar[1] !== 0x4b) {
          throw new Error('İndirilen dosya geçerli bir APK paketi değil.');
        }
        const blobUrl = URL.createObjectURL(
          new Blob([tampon], { type: 'application/vnd.android.package-archive' })
        );
        const baglanti = document.createElement('a');
        baglanti.href = blobUrl;
        baglanti.download = dosyaAdi;
        document.body.appendChild(baglanti);
        baglanti.click();
        document.body.removeChild(baglanti);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
        setIndirDurumMesaji(`${dosyaAdi} (${(baytlar.length / (1024 * 1024)).toFixed(2)} MB) indirildi.`);
        return;
      } catch (e) {
        if (githubIndirmeUrl) {
          setIndirDurumMesaji('GitHub Release üzerinden indirme başlatılıyor...');
          const baglanti = document.createElement('a');
          baglanti.href = githubIndirmeUrl;
          baglanti.download = dosyaAdi;
          baglanti.target = '_blank';
          baglanti.rel = 'noopener noreferrer';
          document.body.appendChild(baglanti);
          baglanti.click();
          document.body.removeChild(baglanti);
          return;
        }
        setIndirDurumMesaji(null);
        setHata(e instanceof Error ? e.message : 'APK indirilemedi.');
        return;
      }
    }

    const baglanti = document.createElement('a');
    baglanti.href = hedefUrl;
    baglanti.download = dosyaAdi;
    baglanti.target = '_blank';
    baglanti.rel = 'noopener noreferrer';
    document.body.appendChild(baglanti);
    baglanti.click();
    document.body.removeChild(baglanti);
  }, [
    androidIcindeMi,
    githubIndirmeUrl,
    githubReleaseAnahtari,
    indirilecekUrl,
    kuruluSurum?.surumKodu,
    meta,
    yerelIndirmeUrl,
  ]);

  return {
    meta,
    kuruluSurum,
    androidIcindeMi,
    guncellemeVarMi,
    guncelSurumAdi,
    indirilecekSurum,
    githubRepo,
    githubIndirmeUrl,
    githubSurumAdi,
    githubYayinTarihi,
    githubReleaseAnahtari,
    kontrolEdiliyor,
    kaydediliyor,
    indirDurumMesaji,
    hata,
    indirVeKur,
    simdiKontrolEt,
    githubRepoKaydet,
  };
}
