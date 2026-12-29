import { canliFirebaseAktifMi, belgeKaydet } from '@/src/veritabani/VeritabaniServisi';
import {
  mariaDbZamanDamgasiDogrula,
  mariaDbZamanDamgasiOlustur,
} from '@/src/veritabani/MariaDbServisi';
import { sha256MetinOzetiHesapla } from './hukukiDelilCiktiServisi';
import { DamgaDurumu, HukukiIslemTuru, HukukiOnayLogu } from './tipler';
import { apiUrlOlustur } from '@/src/MalzemeCekmeceleri/Kimlik/yonetimOturumHafizasi';
import { turkiyeTarihSaatBicimlendir } from '@/src/MalzemeCekmeceleri/Yardimcilar/turkiyeTarihYardimcisi';

const YEREL_LOGLAR_ANAHTARI = 'afyon_hukuki_onay_loglari_v2';

export interface HukukiDelilOlusturmaGirdisi {
  sozlesmeTuru: string;
  sozlesmeVersiyonu?: string;
  sozlesmeMetin?: string;
  sozlesmeMetinHash?: string;
  islemTuru: HukukiIslemTuru;
  onaylandiMi: boolean;
  ilgiliKayitId?: string;
  kullaniciKimlik?: string;
  kullaniciTelefon?: string;
  kullaniciAdSoyad?: string;
  ekDetay?: Record<string, unknown> | string;
}

export interface SunucuDogrulamaSonucu {
  basarili: boolean;
  gecerli: boolean;
  ozetHashGecerli: boolean;
  rfc3161: {
    mevcut: boolean;
    gecerliDer: boolean;
    pkiDurumu: number | null;
    onayliMi: boolean;
    ozetEslesiyorMu: boolean;
  };
  sunucuImzasiGecerli: boolean | null;
  mesaj?: string;
}

function oturumKullanicisiniOku(): {
  kullaniciKimlik?: string;
  kullaniciTelefon?: string;
  kullaniciAdSoyad?: string;
} {
  if (typeof window === 'undefined') return {};
  try {
    const ham = localStorage.getItem('afyon_oturum_kullanici');
    if (!ham) return {};
    const parsed = JSON.parse(ham);
    return {
      kullaniciKimlik: parsed?.kimlik || parsed?.id || undefined,
      kullaniciTelefon: parsed?.telefon || undefined,
      kullaniciAdSoyad: parsed?.ad_soyad || parsed?.adSoyad || undefined,
    };
  } catch {
    return {};
  }
}

function tanimsizlariTemizle<T extends Record<string, unknown>>(nesne: T): T {
  const sonuc: Record<string, unknown> = {};
  for (const anahtar of Object.keys(nesne)) {
    const deger = nesne[anahtar];
    if (deger !== undefined) {
      sonuc[anahtar] = deger;
    }
  }
  return sonuc as T;
}

function yerelLogaEkle(log: HukukiOnayLogu): void {
  if (typeof window === 'undefined') return;
  try {
    const mevcut: HukukiOnayLogu[] = JSON.parse(localStorage.getItem(YEREL_LOGLAR_ANAHTARI) || '[]');
    const guncel = [log, ...mevcut.filter((m) => m.kimlik !== log.kimlik)].slice(0, 500);
    localStorage.setItem(YEREL_LOGLAR_ANAHTARI, JSON.stringify(guncel));
  } catch {
    // Yerel depolama doluysa sessizce geç
  }
}

function delilUyarisiYayinla(mesaj: string): void {
  console.warn(mesaj);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('afyon-hukuki-delil-uyari', { detail: { mesaj } }));
  }
}

/**
 * Verilen işlem için SHA-256 özeti hesaplar, öncelikle Vitrin/PHP API
 * (islem=zaman_damgasi_olustur) üzerinden gerçek IP + Sunucu UTC + Europe/Istanbul +
 * RFC 3161 / HMAC mührü alır; gerekirse Node yedek sunucusunu kullanır.
 */
export async function hukukiDelilDamgalaVeKaydet(
  girdi: HukukiDelilOlusturmaGirdisi
): Promise<HukukiOnayLogu> {
  const kimlik = `delil_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const oturum = oturumKullanicisiniOku();

  const kullaniciKimlik = girdi.kullaniciKimlik || oturum.kullaniciKimlik;
  const kullaniciTelefon = girdi.kullaniciTelefon || oturum.kullaniciTelefon;
  const kullaniciAdSoyad = girdi.kullaniciAdSoyad || oturum.kullaniciAdSoyad;

  const sozlesmeVersiyonu = girdi.sozlesmeVersiyonu || '1.0.0';
  const cihazBilgisi =
    typeof navigator !== 'undefined' ? String(navigator.userAgent || '').slice(0, 160) : 'Sunucu/Bilinmiyor';
  const simdiTarih = new Date();
  const yerelTarih = turkiyeTarihSaatBicimlendir(simdiTarih);

  const sozlesmeMetinHash =
    girdi.sozlesmeMetinHash ||
    (girdi.sozlesmeMetin ? await sha256MetinOzetiHesapla(girdi.sozlesmeMetin) : undefined);

  const kanonikVeri = {
    kimlik,
    islemTuru: girdi.islemTuru,
    olayTuru: girdi.islemTuru,
    sozlesmeTuru: girdi.sozlesmeTuru || girdi.islemTuru,
    sozlesmeVersiyonu,
    sozlesmeMetinHash: sozlesmeMetinHash || '',
    ilgiliKayitId: girdi.ilgiliKayitId || '',
    kullaniciKimlik: kullaniciKimlik || '',
    kullaniciTelefon: kullaniciTelefon || '',
    kullaniciAdSoyad: kullaniciAdSoyad || '',
    onaylandiMi: Boolean(girdi.onaylandiMi),
    ekDetay: girdi.ekDetay ?? null,
    olusturmaZamani: simdiTarih.toISOString(),
  };

  let ozetHash = await sha256MetinOzetiHesapla(JSON.stringify(kanonikVeri));
  let tarihSaat = yerelTarih;
  let sunucuUtc: string | undefined;
  let ipAdresi = 'Bilinmiyor';
  let damgaDurumu: DamgaDurumu = 'yerel_ozet';
  let tsaSaglayici: string | undefined = 'Yerel-SHA256';
  let tsaTokenBase64: string | undefined;
  let sunucuImzasi: string | undefined;
  let phpKaydetti = false;

  // 1. Öncelikli merkez: PHP API zaman_damgasi_olustur (Web + APK ortak sunucu mührü)
  if (typeof fetch !== 'undefined') {
    try {
      const phpSonuc = await mariaDbZamanDamgasiOlustur({
        olayTuru: girdi.islemTuru,
        cihazBilgisi,
        veri: kanonikVeri,
        kaydet: true,
      });

      if (phpSonuc.basarili) {
        ozetHash = phpSonuc.ozetHash || ozetHash;
        sunucuUtc = phpSonuc.sunucuUtc || undefined;
        tarihSaat =
          phpSonuc.sunucuYerelTr ||
          phpSonuc.tarihSaat ||
          (sunucuUtc ? turkiyeTarihSaatBicimlendir(sunucuUtc) : yerelTarih);
        ipAdresi = phpSonuc.ipAdresi || 'Bilinmiyor';
        damgaDurumu = phpSonuc.damgaDurumu || (phpSonuc.tsaTokenBase64 ? 'rfc3161_onayli' : 'sunucu_muhurlu');
        tsaSaglayici = phpSonuc.tsaSaglayici || 'PHP-Sunucu-HMAC-SHA256';
        tsaTokenBase64 = phpSonuc.tsaTokenBase64 || undefined;
        sunucuImzasi = phpSonuc.sunucuImzasi || undefined;
        phpKaydetti = Boolean(phpSonuc.kaydedildi && kanonikVeri.sozlesmeTuru);
      }
    } catch {
      // Yedek Node zaman damgası servisine düş
    }
  }

  // 2. Yedek: Yerel Node zaman damgası servisi (PHP ulaşılamadıysa)
  if (!sunucuImzasi && typeof fetch !== 'undefined') {
    try {
      const yanit = await fetch(apiUrlOlustur('/api/zaman-damgasi/damgala'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ozetHash: ozetHash || undefined,
          veri: kanonikVeri,
        }),
      });
      if (yanit.ok) {
        const sonuc = await yanit.json();
        if (sonuc?.basarili) {
          ozetHash = sonuc.ozetHash || ozetHash;
          sunucuUtc = sonuc.sunucuUtc || undefined;
          tarihSaat =
            sonuc.tarihSaat || (sunucuUtc ? turkiyeTarihSaatBicimlendir(sunucuUtc) : yerelTarih);
          ipAdresi = sonuc.ipAdresi || 'Bilinmiyor';
          damgaDurumu = sonuc.damgaDurumu || 'sunucu_muhurlu';
          tsaSaglayici = sonuc.tsaSaglayici || 'Sunucu-HMAC-SHA256';
          tsaTokenBase64 = sonuc.tsaTokenBase64 || undefined;
          sunucuImzasi = sonuc.sunucuImzasi || undefined;
        }
      }
    } catch {
      // Sunucuya erişilemezse yerel SHA-256 özeti ile devam et
    }
  }

  const yerelLog: HukukiOnayLogu = tanimsizlariTemizle({
    kimlik,
    sozlesmeTuru: girdi.sozlesmeTuru || girdi.islemTuru,
    sozlesmeVersiyonu,
    islemTuru: girdi.islemTuru,
    tarihSaat,
    ipAdresi,
    cihazBilgisi,
    onaylandiMi: Boolean(girdi.onaylandiMi),
    sunucuUtc,
    ozetHash: ozetHash || undefined,
    sozlesmeMetinHash,
    tsaSaglayici,
    tsaTokenBase64,
    damgaDurumu,
    sunucuImzasi,
    ilgiliKayitId: girdi.ilgiliKayitId,
    kullaniciKimlik,
    kullaniciTelefon,
    kullaniciAdSoyad,
    ekDetay: girdi.ekDetay,
  });

  yerelLogaEkle(yerelLog);

  if (canliFirebaseAktifMi() && !phpKaydetti) {
    const kayitBelgesi = tanimsizlariTemizle({
      ...yerelLog,
      sunucuKayitZamani: yerelLog.sunucuUtc || new Date().toISOString(),
    });
    try {
      const yazildi = await belgeKaydet('hukuki_onay_loglari', kimlik, kayitBelgesi);
      if (!yazildi) {
        delilUyarisiYayinla(
          `Hukuki delil kaydı (${kimlik}) veritabanına yazılamadı; yalnızca yerel önbellekte tutuldu.`
        );
      }
    } catch (hata: any) {
      delilUyarisiYayinla(
        `MariaDB hukuki_onay_loglari yazma hatası (${kimlik}): ${hata?.message || 'Bilinmeyen hata'}`
      );
    }
  }

  return yerelLog;
}

/**
 * Bir log kaydındaki sunucu HMAC imzasını PHP API (islem=zaman_damgasi_dogrula) üzerinden,
 * varsa RFC 3161 (.tsr) jetonunu da ASN.1 DER çözümleyici üzerinden doğrular.
 */
export async function sunucudaZamanDamgasiDogrula(
  log: HukukiOnayLogu
): Promise<SunucuDogrulamaSonucu> {
  if (!log.ozetHash) {
    return {
      basarili: false,
      gecerli: false,
      ozetHashGecerli: false,
      rfc3161: {
        mevcut: false,
        gecerliDer: false,
        pkiDurumu: null,
        onayliMi: false,
        ozetEslesiyorMu: false,
      },
      sunucuImzasiGecerli: null,
      mesaj: 'Kayıtta ozetHash alanı bulunmadığı için doğrulama yapılamadı.',
    };
  }

  const ozetHashGecerli = /^[0-9a-f]{64}$/i.test(log.ozetHash.trim());

  const phpIstegi: Promise<{ basarili: boolean; gecerli: boolean; mesaj?: string } | null> =
    log.sunucuImzasi && log.sunucuUtc && log.ipAdresi
      ? mariaDbZamanDamgasiDogrula({
          ozetHash: log.ozetHash,
          sunucuUtc: log.sunucuUtc,
          ipAdresi: log.ipAdresi,
          sunucuImzasi: log.sunucuImzasi,
        }).catch(() => null)
      : Promise.resolve(null);

  const nodeIstegi: Promise<SunucuDogrulamaSonucu | null> =
    log.tsaTokenBase64 || !log.sunucuImzasi
      ? fetch(apiUrlOlustur('/api/zaman-damgasi/dogrula'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ozetHash: log.ozetHash,
            tsaTokenBase64: log.tsaTokenBase64,
            sunucuUtc: log.sunucuUtc,
            ipAdresi: log.ipAdresi,
            sunucuImzasi: log.sunucuImzasi,
          }),
        })
          .then((r) => r.json() as Promise<SunucuDogrulamaSonucu>)
          .catch(() => null)
      : Promise.resolve(null);

  const [phpSonuc, nodeSonucİlk] = await Promise.all([phpIstegi, nodeIstegi]);
  let nodeSonuc = nodeSonucİlk;

  if (!phpSonuc && !nodeSonuc && log.sunucuImzasi && !log.tsaTokenBase64) {
    nodeSonuc = await fetch(apiUrlOlustur('/api/zaman-damgasi/dogrula'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ozetHash: log.ozetHash,
        sunucuUtc: log.sunucuUtc,
        ipAdresi: log.ipAdresi,
        sunucuImzasi: log.sunucuImzasi,
      }),
    })
      .then((r) => r.json() as Promise<SunucuDogrulamaSonucu>)
      .catch(() => null);
  }

  if (!phpSonuc && !nodeSonuc) {
    return {
      basarili: false,
      gecerli: false,
      ozetHashGecerli,
      rfc3161: {
        mevcut: Boolean(log.tsaTokenBase64),
        gecerliDer: false,
        pkiDurumu: null,
        onayliMi: false,
        ozetEslesiyorMu: false,
      },
      sunucuImzasiGecerli: null,
      mesaj: 'Doğrulama sunucularına ulaşılamadı.',
    };
  }

  const rfc3161 = nodeSonuc?.rfc3161 || {
    mevcut: Boolean(log.tsaTokenBase64),
    gecerliDer: false,
    pkiDurumu: null,
    onayliMi: false,
    ozetEslesiyorMu: false,
  };

  let sunucuImzasiGecerli: boolean | null = null;
  if (log.sunucuImzasi) {
    if (phpSonuc?.basarili && phpSonuc.gecerli) sunucuImzasiGecerli = true;
    else if (nodeSonuc?.sunucuImzasiGecerli === true) sunucuImzasiGecerli = true;
    else if (phpSonuc?.basarili || nodeSonuc?.sunucuImzasiGecerli === false) sunucuImzasiGecerli = false;
  }

  const rfcGecerli = rfc3161.mevcut && rfc3161.onayliMi && rfc3161.ozetEslesiyorMu;
  const gecerli = ozetHashGecerli && (rfcGecerli || sunucuImzasiGecerli === true);

  return {
    basarili: true,
    gecerli,
    ozetHashGecerli,
    rfc3161,
    sunucuImzasiGecerli,
    mesaj: gecerli ? undefined : phpSonuc?.mesaj || nodeSonuc?.mesaj,
  };
}
