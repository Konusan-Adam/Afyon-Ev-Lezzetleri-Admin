import { Kullanici } from '@/src/veritabani/VeriTipleri';
import { telefonGecerliMi } from '@/src/MalzemeCekmeceleri/Dogrulama/telefonDogrulayici';
import { telefonuOnBirHaneliyeCevir } from './kullaniciAnahtarYardimcisi';
import {
  androidAktifOturumuAl,
  androidOrtamindaMi,
} from '@/src/MalzemeCekmeceleri/Android/AndroidKopruServisi';
import {
  apiUrlOlustur,
  apkOrtamindaMi,
  sunucuApiKullanilabilirMi,
  sunucuJetonuVarMi,
  yetkiliFetch,
  yonetimGuvenlikBayraklariniGuncelle,
  yonetimOturumGecerliMi,
  yonetimOturumunuAyarla,
} from './yonetimOturumHafizasi';
import {
  kasaDurumGetir,
  kasaGirisDogrula,
  kasaIlkKurulumYap,
  kasaOku,
  kasaKritikOtpDogrula,
  kasaSifreSifirla,
  kasaTotpAyarGuncelle,
  kasaTotpKurulumBaslat,
  kasaTotpKurulumOnayla,
} from './yonetimKasaIstemcisi';
import {
  apkYerelOturumuDogrula,
  apkYerelOturumuTemizle,
  tuzDamgasiUret,
} from './apkOturumKasasi';
import {
  phpYonetimGirisDogrula,
  phpYonetimOtpDogrula,
  phpYonetimOtpGonder,
  phpYonetimSifreGuncelle,
} from './yonetimPhpKimlikServisi';

export interface YonetimDurumSonucu {
  basarili: boolean;
  ilkKurulumGerekli: boolean;
  totpAktifMi: boolean;
  kritikIslemOtpZorunlu: boolean;
  maskeliTelefon: string;
  phpYonetimliMi?: boolean;
  baglantiHatasi?: boolean;
}

export interface YonetimGirisSonucu {
  basarili: boolean;
  kullanici?: Kullanici;
  otpGerekli?: boolean;
  otpKanali?: string;
  maskeliTelefon?: string;
  ilkKurulumGerekli?: boolean;
  hata?: string;
}

function kayitliYoneticiTelefonuAl(): string {
  try {
    const ham = localStorage.getItem('afyon_oturum_kullanici');
    if (!ham) return '';
    const parsed = JSON.parse(ham) as { telefon?: string };
    return parsed?.telefon ? telefonuOnBirHaneliyeCevir(parsed.telefon) : '';
  } catch {
    return '';
  }
}

export const YETKISIZ_GIRIS_MESAJI = 'Yetkisiz giriş denemesi.';

async function jsonYanitOku(yanit: Response): Promise<Record<string, any> | null> {
  const icerikTipi = yanit.headers.get('content-type') || '';
  if (!icerikTipi.includes('application/json')) return null;
  try {
    return (await yanit.json()) as Record<string, any>;
  } catch {
    return null;
  }
}

async function kisaZamanliFetch(url: string, init: RequestInit, ms = 5000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function yonetimDurumGetir(): Promise<YonetimDurumSonucu> {
  if (sunucuApiKullanilabilirMi()) {
    try {
      const yanit = await kisaZamanliFetch(apiUrlOlustur('/api/yonetim/durum'), {
        credentials: 'include',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
      const veri = await jsonYanitOku(yanit);
      if (yanit.ok && veri) {
        yonetimGuvenlikBayraklariniGuncelle({
          totpAktifMi: Boolean(veri.totpAktifMi),
          kritikIslemOtpZorunlu: Boolean(veri.kritikIslemOtpZorunlu),
        });
        return {
          basarili: true,
          ilkKurulumGerekli: Boolean(veri.ilkKurulumGerekli),
          totpAktifMi: Boolean(veri.totpAktifMi),
          kritikIslemOtpZorunlu: Boolean(veri.kritikIslemOtpZorunlu),
          maskeliTelefon: String(veri.maskeliTelefon || ''),
        };
      }
    } catch {
      // APK veya cevrimdisi durumda MySQL kasasina gec
    }
  }

  try {
    const kasaDurumu = await kasaDurumGetir();
    if ((kasaDurumu as any).baglantiHatasi) {
      return {
        basarili: false,
        ilkKurulumGerekli: false,
        totpAktifMi: false,
        kritikIslemOtpZorunlu: false,
        maskeliTelefon: '',
        baglantiHatasi: true,
      };
    }
    yonetimGuvenlikBayraklariniGuncelle({
      totpAktifMi: kasaDurumu.totpAktifMi,
      kritikIslemOtpZorunlu: kasaDurumu.kritikIslemOtpZorunlu,
    });
    return kasaDurumu;
  } catch {
    return {
      basarili: false,
      ilkKurulumGerekli: false,
      totpAktifMi: false,
      kritikIslemOtpZorunlu: false,
      maskeliTelefon: '',
      baglantiHatasi: true,
    };
  }
}

export async function yonetimIlkKurulumYap(
  telefon: string,
  sifre: string
): Promise<YonetimGirisSonucu> {
  const dogrulama = telefonGecerliMi(telefon);
  if (!dogrulama.gecerli) {
    return { basarili: false, hata: dogrulama.hata || 'Geçerli bir telefon numarası giriniz.' };
  }

  const temizSifre = sifre.trim();
  if (temizSifre.length < 8) {
    return { basarili: false, hata: 'Güvenlik için Süper Admin şifresi en az 8 karakter olmalıdır.' };
  }

  if (sunucuApiKullanilabilirMi()) {
    try {
      const yanit = await fetch(apiUrlOlustur('/api/yonetim/ilk-kurulum'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          telefon: telefonuOnBirHaneliyeCevir(telefon),
          sifre: temizSifre,
        }),
      });
      const veri = await jsonYanitOku(yanit);
      if (veri) {
        if (!yanit.ok || !veri.basarili || !veri.jeton || !veri.kullanici) {
          return { basarili: false, hata: veri.mesaj || 'İlk kurulum tamamlanamadı.' };
        }
        yonetimOturumunuAyarla({
          jeton: veri.jeton,
          totpAktifMi: Boolean(veri.totpAktifMi),
          kritikIslemOtpZorunlu: Boolean(veri.kritikIslemOtpZorunlu),
        });
        return { basarili: true, kullanici: veri.kullanici };
      }
    } catch {
      // MySQL kasa yedegine dus
    }
  }

  const kasaSonuc = await kasaIlkKurulumYap(telefon, temizSifre);
  if (!kasaSonuc.basarili || !kasaSonuc.kullanici) {
    return { basarili: false, hata: kasaSonuc.hata || 'İlk kurulum tamamlanamadı.' };
  }
  yonetimOturumunuAyarla({
    istemciOnayli: true,
    totpAktifMi: Boolean(kasaSonuc.totpAktifMi),
    kritikIslemOtpZorunlu: Boolean(kasaSonuc.kritikIslemOtpZorunlu),
  });
  return { basarili: true, kullanici: kasaSonuc.kullanici };
}

export async function yonetimGirisDogrula(
  telefon: string,
  sifre: string,
  secenek?: { totpKodu?: string; kurtarmaKodu?: string }
): Promise<YonetimGirisSonucu> {
  const dogrulama = telefonGecerliMi(telefon);
  if (!dogrulama.gecerli) {
    return { basarili: false, hata: dogrulama.hata || 'Geçerli bir telefon numarası giriniz.' };
  }

  const girilenSifre = sifre.trim();
  if (!girilenSifre) {
    return { basarili: false, hata: 'Lütfen şifrenizi giriniz.' };
  }

  if (sunucuApiKullanilabilirMi()) {
    try {
      const yanit = await fetch(apiUrlOlustur('/api/yonetim/giris'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          telefon: telefonuOnBirHaneliyeCevir(telefon),
          sifre: girilenSifre,
          totpKodu: secenek?.totpKodu?.trim() || '',
          kurtarmaKodu: secenek?.kurtarmaKodu?.trim() || '',
        }),
      });
      const veri = await jsonYanitOku(yanit);

      if (veri) {
        if (veri.ilkKurulumGerekli) {
          return {
            basarili: false,
            ilkKurulumGerekli: true,
            hata: veri.mesaj || 'Önce ilk Süper Admin hesabını oluşturunuz.',
          };
        }

        if (veri.otpGerekli && !veri.basarili) {
          return {
            basarili: false,
            otpGerekli: true,
            otpKanali: veri.otpKanali ? String(veri.otpKanali) : undefined,
            maskeliTelefon: veri.maskeliTelefon ? String(veri.maskeliTelefon) : undefined,
            hata: veri.mesaj || '6 haneli doğrulama kodunu giriniz.',
          };
        }

        if (!yanit.ok || !veri.basarili || !veri.jeton || !veri.kullanici) {
          return { basarili: false, hata: veri.mesaj || YETKISIZ_GIRIS_MESAJI };
        }

        yonetimOturumunuAyarla({
          jeton: veri.jeton,
          totpAktifMi: Boolean(veri.totpAktifMi),
          kritikIslemOtpZorunlu: Boolean(veri.kritikIslemOtpZorunlu),
        });

        return { basarili: true, kullanici: veri.kullanici };
      }
    } catch {
      // APK veya uzak istemci duvarinda PHP / MySQL kasasiyla dogrula
    }
  }

  const phpGiris = await phpYonetimGirisDogrula(telefon, girilenSifre, secenek);
  if (phpGiris.ucTanimli) {
    if (phpGiris.ilkKurulumGerekli) {
      return { basarili: false, ilkKurulumGerekli: true, hata: phpGiris.hata };
    }
    if (phpGiris.otpGerekli && !phpGiris.basarili) {
      const aktifKod = (secenek?.totpKodu || secenek?.kurtarmaKodu || '').trim();
      if (aktifKod) {
        const otpSonuc = await phpYonetimOtpDogrula({
          telefon,
          kod: aktifKod,
          amac: 'giris',
        });
        if (otpSonuc.ucTanimli && otpSonuc.basarili && otpSonuc.kullanici) {
          yonetimOturumunuAyarla({
            jeton: otpSonuc.jeton,
            istemciOnayli: true,
            totpAktifMi: Boolean(otpSonuc.totpAktifMi ?? true),
            kritikIslemOtpZorunlu: Boolean(otpSonuc.kritikIslemOtpZorunlu),
          });
          return { basarili: true, kullanici: otpSonuc.kullanici };
        }
        return {
          basarili: false,
          otpGerekli: true,
          otpKanali: phpGiris.otpKanali,
          maskeliTelefon: phpGiris.maskeliHedef,
          hata: otpSonuc.hata || phpGiris.hata || 'Doğrulama (OTP) kodu geçersiz.',
        };
      }
      return {
        basarili: false,
        otpGerekli: true,
        otpKanali: phpGiris.otpKanali,
        maskeliTelefon: phpGiris.maskeliHedef,
        hata: phpGiris.hata,
      };
    }
    if (!phpGiris.basarili || !phpGiris.kullanici) {
      return { basarili: false, hata: phpGiris.hata || YETKISIZ_GIRIS_MESAJI };
    }

    yonetimOturumunuAyarla({
      jeton: phpGiris.jeton,
      istemciOnayli: true,
      totpAktifMi: Boolean(phpGiris.totpAktifMi),
      kritikIslemOtpZorunlu: Boolean(phpGiris.kritikIslemOtpZorunlu),
    });
    return { basarili: true, kullanici: phpGiris.kullanici };
  }

  const kasaGiris = await kasaGirisDogrula(telefon, girilenSifre, secenek);
  if (kasaGiris.ilkKurulumGerekli) {
    return { basarili: false, ilkKurulumGerekli: true, hata: kasaGiris.hata };
  }
  if (kasaGiris.otpGerekli && !kasaGiris.basarili) {
    return { basarili: false, otpGerekli: true, hata: kasaGiris.hata };
  }
  if (!kasaGiris.basarili || !kasaGiris.kullanici) {
    return { basarili: false, hata: kasaGiris.hata || YETKISIZ_GIRIS_MESAJI };
  }

  yonetimOturumunuAyarla({
    istemciOnayli: true,
    totpAktifMi: Boolean(kasaGiris.totpAktifMi),
    kritikIslemOtpZorunlu: Boolean(kasaGiris.kritikIslemOtpZorunlu),
  });
  return { basarili: true, kullanici: kasaGiris.kullanici };
}

export async function yonetimOtpGonder(
  telefon: string,
  amac: 'giris' | 'sifre_guncelle' | 'kritik_islem' = 'giris'
): Promise<{
  basarili: boolean;
  maskeliHedef?: string;
  gecerlilikSaniye?: number;
  mesaj?: string;
}> {
  const adayTel = telefon.trim() || kayitliYoneticiTelefonuAl();
  const dogrulama = telefonGecerliMi(adayTel);
  if (!dogrulama.gecerli) {
    return { basarili: false, mesaj: dogrulama.hata || 'Geçerli bir telefon numarası giriniz.' };
  }
  const temizTel = telefonuOnBirHaneliyeCevir(adayTel);

  if (sunucuApiKullanilabilirMi()) {
    try {
      const yanit = await fetch(apiUrlOlustur('/api/yonetim/otp/gonder'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ telefon: temizTel, amac }),
      });
      const veri = await jsonYanitOku(yanit);
      if (veri && veri.basarili) {
        return {
          basarili: true,
          maskeliHedef: veri.maskeliHedef ? String(veri.maskeliHedef) : undefined,
          gecerlilikSaniye: Number(veri.gecerlilikSaniye || 0) || undefined,
          mesaj: String(veri.mesaj || 'Doğrulama kodu gönderildi.'),
        };
      }
      if (veri && yanit.status !== 503) {
        return { basarili: false, mesaj: String(veri.mesaj || 'OTP gönderilemedi.') };
      }
    } catch {
      // Dogrudan PHP API'ye dus
    }
  }

  const phpOtp = await phpYonetimOtpGonder(temizTel, amac);
  return {
    basarili: phpOtp.basarili,
    maskeliHedef: phpOtp.maskeliHedef,
    gecerlilikSaniye: phpOtp.gecerlilikSaniye,
    mesaj: phpOtp.basarili ? 'Doğrulama kodu gönderildi.' : phpOtp.hata || 'OTP gönderilemedi.',
  };
}

export async function yonetimSifreSifirla(param: {
  telefon: string;
  yeniSifre: string;
  mevcutSifre?: string;
  totpKodu?: string;
  kurtarmaKodu?: string;
}): Promise<{ basarili: boolean; hata?: string }> {
  const dogrulama = telefonGecerliMi(param.telefon);
  if (!dogrulama.gecerli) {
    return { basarili: false, hata: dogrulama.hata || 'Geçerli bir telefon numarası giriniz.' };
  }

  const temizYeni = param.yeniSifre.trim();
  if (temizYeni.length < 8) {
    return { basarili: false, hata: 'Yeni şifre güvenlik için en az 8 karakter olmalıdır.' };
  }

  if (sunucuApiKullanilabilirMi()) {
    try {
      const yanit = await fetch(apiUrlOlustur('/api/yonetim/sifre-sifirla'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          telefon: telefonuOnBirHaneliyeCevir(param.telefon),
          yeniSifre: temizYeni,
          mevcutSifre: param.mevcutSifre?.trim() || '',
          totpKodu: param.totpKodu?.trim() || '',
          kurtarmaKodu: param.kurtarmaKodu?.trim() || '',
        }),
      });
      const veri = await jsonYanitOku(yanit);
      if (veri) {
        if (!yanit.ok || !veri.basarili) {
          return { basarili: false, hata: veri.mesaj || 'Şifre güncellenemedi.' };
        }
        return { basarili: true };
      }
    } catch {
      // MySQL kasa yedegine dus
    }
  }

  const phpSifre = await phpYonetimSifreGuncelle(param);
  if (phpSifre.ucTanimli) {
    return phpSifre.basarili
      ? { basarili: true }
      : { basarili: false, hata: phpSifre.hata || 'Şifre güncellenemedi.' };
  }

  return kasaSifreSifirla(param);
}

export async function yonetimGuvenlikAyariniGetir(): Promise<{
  basarili: boolean;
  totpAktifMi: boolean;
  kritikIslemOtpZorunlu: boolean;
  kalanKurtarmaKoduSayisi: number;
  maskeliTelefon: string;
  hata?: string;
}> {
  if (sunucuApiKullanilabilirMi() && sunucuJetonuVarMi()) {
    try {
      const yanit = await yetkiliFetch('/api/yonetim/guvenlik-ayari');
      const veri = await jsonYanitOku(yanit);
      if (yanit.ok && veri?.basarili) {
        yonetimGuvenlikBayraklariniGuncelle({
          totpAktifMi: Boolean(veri.totpAktifMi),
          kritikIslemOtpZorunlu: Boolean(veri.kritikIslemOtpZorunlu),
        });
        return {
          basarili: true,
          totpAktifMi: Boolean(veri.totpAktifMi),
          kritikIslemOtpZorunlu: Boolean(veri.kritikIslemOtpZorunlu),
          kalanKurtarmaKoduSayisi: Number(veri.kalanKurtarmaKoduSayisi || 0),
          maskeliTelefon: String(veri.maskeliTelefon || ''),
        };
      }
    } catch {}
  }

  const kasa = await kasaOku();
  if (!kasa) {
    return {
      basarili: false,
      totpAktifMi: false,
      kritikIslemOtpZorunlu: false,
      kalanKurtarmaKoduSayisi: 0,
      maskeliTelefon: '',
      hata: 'Yönetici güvenlik kaydı bulunamadı.',
    };
  }
  const durum = await kasaDurumGetir();
  return {
    basarili: true,
    totpAktifMi: durum.totpAktifMi,
    kritikIslemOtpZorunlu: durum.kritikIslemOtpZorunlu,
    kalanKurtarmaKoduSayisi: kasa.kurtarmaKodlariHash?.length || 0,
    maskeliTelefon: durum.maskeliTelefon,
  };
}

export async function yonetimTotpKurulumBaslat(): Promise<{
  basarili: boolean;
  gizliAnahtar?: string;
  qrVeriUrl?: string;
  hata?: string;
}> {
  if (sunucuApiKullanilabilirMi() && sunucuJetonuVarMi()) {
    try {
      const yanit = await yetkiliFetch('/api/yonetim/totp/baslat', { method: 'POST' });
      const veri = await jsonYanitOku(yanit);
      if (veri) {
        if (!yanit.ok || !veri.basarili) {
          return { basarili: false, hata: veri.mesaj || 'OTP kurulumu başlatılamadı.' };
        }
        return { basarili: true, gizliAnahtar: veri.gizliAnahtar, qrVeriUrl: veri.qrVeriUrl };
      }
    } catch {}
  }

  return kasaTotpKurulumBaslat();
}

export async function yonetimTotpKurulumOnayla(kod: string): Promise<{
  basarili: boolean;
  kurtarmaKodlari?: string[];
  hata?: string;
}> {
  if (sunucuApiKullanilabilirMi() && sunucuJetonuVarMi()) {
    try {
      const yanit = await yetkiliFetch('/api/yonetim/totp/onayla', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kod.trim() }),
      });
      const veri = await jsonYanitOku(yanit);
      if (veri) {
        if (!yanit.ok || !veri.basarili) {
          return { basarili: false, hata: veri.mesaj || 'Doğrulama kodu geçersiz.' };
        }
        yonetimGuvenlikBayraklariniGuncelle({ totpAktifMi: true, kritikIslemOtpZorunlu: true });
        return { basarili: true, kurtarmaKodlari: veri.kurtarmaKodlari || [] };
      }
    } catch {}
  }

  const sonuc = await kasaTotpKurulumOnayla(kod);
  if (sonuc.basarili) {
    yonetimGuvenlikBayraklariniGuncelle({ totpAktifMi: true, kritikIslemOtpZorunlu: true });
  }
  return sonuc;
}

export async function yonetimKritikOtpDogrula(kod: string): Promise<{
  basarili: boolean;
  otpAtlandi?: boolean;
  hata?: string;
}> {
  if (sunucuApiKullanilabilirMi() && sunucuJetonuVarMi()) {
    try {
      const yanit = await yetkiliFetch('/api/yonetim/totp/dogrula', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kod.trim() }),
      });
      const veri = await jsonYanitOku(yanit);
      if (veri) {
        if (!yanit.ok || !veri.basarili) {
          return { basarili: false, hata: veri.mesaj || 'Doğrulama kodu geçersiz.' };
        }
        return { basarili: true, otpAtlandi: Boolean(veri.otpAtlandi) };
      }
    } catch {}
  }

  const aktifTelefon = kayitliYoneticiTelefonuAl();
  if (aktifTelefon) {
    const phpOtp = await phpYonetimOtpDogrula({
      telefon: aktifTelefon,
      kod,
      amac: 'kritik_islem',
    });
    if (phpOtp.ucTanimli) {
      return phpOtp.basarili || phpOtp.otpAtlandi
        ? { basarili: true, otpAtlandi: Boolean(phpOtp.otpAtlandi) }
        : { basarili: false, hata: phpOtp.hata || 'OTP veya kurtarma kodu hatalı.' };
    }
  }

  return kasaKritikOtpDogrula(kod);
}

export async function yonetimTotpAyarGuncelle(param: {
  eylem?: 'kapat';
  kritikIslemOtpZorunlu?: boolean;
  kod?: string;
}): Promise<{ basarili: boolean; totpAktifMi?: boolean; kritikIslemOtpZorunlu?: boolean; hata?: string }> {
  if (sunucuApiKullanilabilirMi() && sunucuJetonuVarMi()) {
    try {
      const yanit = await yetkiliFetch('/api/yonetim/totp/ayar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(param),
      });
      const veri = await jsonYanitOku(yanit);
      if (veri) {
        if (!yanit.ok || !veri.basarili) {
          return { basarili: false, hata: veri.mesaj || 'Güvenlik ayarı güncellenemedi.' };
        }
        yonetimGuvenlikBayraklariniGuncelle({
          totpAktifMi: Boolean(veri.totpAktifMi),
          kritikIslemOtpZorunlu: Boolean(veri.kritikIslemOtpZorunlu),
        });
        return {
          basarili: true,
          totpAktifMi: Boolean(veri.totpAktifMi),
          kritikIslemOtpZorunlu: Boolean(veri.kritikIslemOtpZorunlu),
        };
      }
    } catch {}
  }

  const kasaSonuc = await kasaTotpAyarGuncelle(param);
  if (kasaSonuc.basarili) {
    yonetimGuvenlikBayraklariniGuncelle({
      totpAktifMi: Boolean(kasaSonuc.totpAktifMi),
      kritikIslemOtpZorunlu: Boolean(kasaSonuc.kritikIslemOtpZorunlu),
    });
  }
  return kasaSonuc;
}

export async function yonetimOturumuGeriYukle(): Promise<YonetimGirisSonucu> {
  if (yonetimOturumGecerliMi()) {
    return { basarili: true };
  }

  if (androidOrtamindaMi() || apkOrtamindaMi()) {
    const yerel = androidAktifOturumuAl();
    const kasaDogrulama = await apkYerelOturumuDogrula();
    const adayTelefon = yerel.kullanici?.telefon || kasaDogrulama.telefon || '';

    if ((yerel.aktif && yerel.kullanici) || (kasaDogrulama.gecerli && kasaDogrulama.telefon)) {
      let totpAktifMi = false;
      let kritikIslemOtpZorunlu = false;
      try {
        const kasa = await kasaOku();
        if (kasa) {
          const beklenenTel = telefonuOnBirHaneliyeCevir(kasa.telefon);
          const yerelTel = telefonuOnBirHaneliyeCevir(adayTelefon);
          if (beklenenTel && yerelTel && beklenenTel !== yerelTel) {
            await apkYerelOturumuTemizle();
            return { basarili: false };
          }
          const phpModDamgasi = await tuzDamgasiUret('php_yonetim_v1');
          if (
            kasaDogrulama.gecerli &&
            kasaDogrulama.sifreDamgasi &&
            kasaDogrulama.sifreDamgasi !== phpModDamgasi
          ) {
            const guncelDamga = await tuzDamgasiUret(kasa.sifreTuzu);
            if (guncelDamga !== kasaDogrulama.sifreDamgasi) {
              await apkYerelOturumuTemizle();
              return { basarili: false };
            }
          }
          totpAktifMi = Boolean(kasa.totpAktifMi);
          kritikIslemOtpZorunlu = Boolean(kasa.kritikIslemOtpZorunlu);
        }
      } catch {
        // Cevrimdisi acilista yerel APK oturumunu koru
      }

      const kullanici: Kullanici = (yerel.aktif && yerel.kullanici
        ? yerel.kullanici
        : {
            id: `tel_${adayTelefon}_super_admin`,
            kimlik: `tel_${adayTelefon}_super_admin`,
            ad_soyad: 'Süper Admin (Patron)',
            telefon: adayTelefon,
            rol: 'super_admin',
            isletme_adi: 'Afyon Ev Lezzetleri Genel Merkez',
            ilce: 'Merkez',
            onayli_mi: true,
            onay_durumu: 'onaylandi',
            askida_mi: false,
          }) as Kullanici;

      yonetimOturumunuAyarla({
        istemciOnayli: true,
        totpAktifMi,
        kritikIslemOtpZorunlu,
      });
      return { basarili: true, kullanici };
    }
  }

  if (sunucuApiKullanilabilirMi()) {
    try {
      const yanit = await kisaZamanliFetch(apiUrlOlustur('/api/yonetim/oturum'), {
        method: 'GET',
        credentials: 'include',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
      const veri = await jsonYanitOku(yanit);
      if (yanit.ok && veri?.basarili && veri.jeton && veri.kullanici) {
        yonetimOturumunuAyarla({
          jeton: veri.jeton,
          totpAktifMi: Boolean(veri.totpAktifMi),
          kritikIslemOtpZorunlu: Boolean(veri.kritikIslemOtpZorunlu),
        });
        return { basarili: true, kullanici: veri.kullanici as Kullanici };
      }
    } catch {
      // Oturum cerezi yok veya gecersiz
    }
  }

  return { basarili: false };
}

export async function yonetimCikisBildir(): Promise<void> {
  await apkYerelOturumuTemizle();
  if (!sunucuApiKullanilabilirMi()) return;
  try {
    await fetch(apiUrlOlustur('/api/yonetim/cikis'), {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    });
  } catch {}
}
