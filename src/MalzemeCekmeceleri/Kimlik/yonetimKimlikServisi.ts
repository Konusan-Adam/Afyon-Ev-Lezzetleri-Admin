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
  firestoreDurumGetir,
  firestoreGirisDogrula,
  firestoreIlkKurulumYap,
  firestoreKasaOku,
  firestoreKritikOtpDogrula,
  firestoreSifreSifirla,
  firestoreTotpAyarGuncelle,
  firestoreTotpKurulumBaslat,
  firestoreTotpKurulumOnayla,
} from './yonetimKasaIstemcisi';
import {
  apkYerelOturumuDogrula,
  apkYerelOturumuTemizle,
  tuzDamgasiUret,
} from './apkOturumKasasi';

export interface YonetimDurumSonucu {
  basarili: boolean;
  ilkKurulumGerekli: boolean;
  totpAktifMi: boolean;
  kritikIslemOtpZorunlu: boolean;
  maskeliTelefon: string;
  baglantiHatasi?: boolean;
}

export interface YonetimGirisSonucu {
  basarili: boolean;
  kullanici?: Kullanici;
  otpGerekli?: boolean;
  ilkKurulumGerekli?: boolean;
  hata?: string;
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

export async function yonetimDurumGetir(): Promise<YonetimDurumSonucu> {
  if (sunucuApiKullanilabilirMi()) {
    try {
      const yanit = await fetch(apiUrlOlustur('/api/yonetim/durum'), {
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
      // APK veya cevrimdisi durumda Firestore kasasina gec
    }
  }

  try {
    const fsDurum = await firestoreDurumGetir();
    if ((fsDurum as any).baglantiHatasi) {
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
      totpAktifMi: fsDurum.totpAktifMi,
      kritikIslemOtpZorunlu: fsDurum.kritikIslemOtpZorunlu,
    });
    return fsDurum;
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
      // Firestore yedegine dus
    }
  }

  const fsSonuc = await firestoreIlkKurulumYap(telefon, temizSifre);
  if (!fsSonuc.basarili || !fsSonuc.kullanici) {
    return { basarili: false, hata: fsSonuc.hata || 'İlk kurulum tamamlanamadı.' };
  }
  yonetimOturumunuAyarla({
    istemciOnayli: true,
    totpAktifMi: Boolean(fsSonuc.totpAktifMi),
    kritikIslemOtpZorunlu: Boolean(fsSonuc.kritikIslemOtpZorunlu),
  });
  return { basarili: true, kullanici: fsSonuc.kullanici };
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
      // APK veya AI Studio duvarinda Firestore kasasiyla dogrula
    }
  }

  const fsGiris = await firestoreGirisDogrula(telefon, girilenSifre, secenek);
  if (fsGiris.ilkKurulumGerekli) {
    return { basarili: false, ilkKurulumGerekli: true, hata: fsGiris.hata };
  }
  if (fsGiris.otpGerekli && !fsGiris.basarili) {
    return { basarili: false, otpGerekli: true, hata: fsGiris.hata };
  }
  if (!fsGiris.basarili || !fsGiris.kullanici) {
    return { basarili: false, hata: fsGiris.hata || YETKISIZ_GIRIS_MESAJI };
  }

  yonetimOturumunuAyarla({
    istemciOnayli: true,
    totpAktifMi: Boolean(fsGiris.totpAktifMi),
    kritikIslemOtpZorunlu: Boolean(fsGiris.kritikIslemOtpZorunlu),
  });
  return { basarili: true, kullanici: fsGiris.kullanici };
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
      // Firestore yedegine dus
    }
  }

  return firestoreSifreSifirla(param);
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

  const kasa = await firestoreKasaOku();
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
  const durum = await firestoreDurumGetir();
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

  return firestoreTotpKurulumBaslat();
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

  const sonuc = await firestoreTotpKurulumOnayla(kod);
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

  return firestoreKritikOtpDogrula(kod);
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

  const fsSonuc = await firestoreTotpAyarGuncelle(param);
  if (fsSonuc.basarili) {
    yonetimGuvenlikBayraklariniGuncelle({
      totpAktifMi: Boolean(fsSonuc.totpAktifMi),
      kritikIslemOtpZorunlu: Boolean(fsSonuc.kritikIslemOtpZorunlu),
    });
  }
  return fsSonuc;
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
        const kasa = await firestoreKasaOku();
        if (kasa) {
          const beklenenTel = telefonuOnBirHaneliyeCevir(kasa.telefon);
          const yerelTel = telefonuOnBirHaneliyeCevir(adayTelefon);
          if (beklenenTel && yerelTel && beklenenTel !== yerelTel) {
            await apkYerelOturumuTemizle();
            return { basarili: false };
          }
          if (kasaDogrulama.gecerli && kasaDogrulama.sifreDamgasi) {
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
      const yanit = await fetch(apiUrlOlustur('/api/yonetim/oturum'), {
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
