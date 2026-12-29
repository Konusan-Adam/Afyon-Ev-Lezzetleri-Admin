import { Kullanici } from '@/src/veritabani/VeriTipleri';
import { MYSQL_API_URL, phpApiBasliklariniOlustur } from '@/src/veritabani/MariaDbServisi';
import { telefonuOnBirHaneliyeCevir } from './kullaniciAnahtarYardimcisi';
import { apkYerelOturumuKaydet, apkYerelOturumuTemizle } from './apkOturumKasasi';

export interface PhpIstemciYanit {
  ucTanimli: boolean;
  basarili: boolean;
  otpGerekli?: boolean;
  ilkKurulumGerekli?: boolean;
  totpAktifMi?: boolean;
  kritikIslemOtpZorunlu?: boolean;
  otpAtlandi?: boolean;
  otpKanali?: string;
  maskeliHedef?: string;
  gecerlilikSaniye?: number;
  jeton?: string;
  kullanici?: Kullanici;
  hata?: string;
}

function yoneticiProfiliNormalizeEt(ham: Record<string, any> | undefined, telefon: string): Kullanici {
  const temizTel = telefonuOnBirHaneliyeCevir(String(ham?.telefon || telefon));
  return {
    ...(ham || {}),
    id: String(ham?.id || `tel_${temizTel}_super_admin`),
    kimlik: String(ham?.kimlik || ham?.id || `tel_${temizTel}_super_admin`),
    ad_soyad: String(ham?.ad_soyad || 'Süper Admin (Patron)'),
    telefon: temizTel,
    rol: 'super_admin',
    isletme_adi: String(ham?.isletme_adi || 'Afyon Ev Lezzetleri Genel Merkez'),
    ilce: String(ham?.ilce || 'Merkez'),
    onayli_mi: true,
    onay_durumu: 'onaylandi',
    askida_mi: false,
  } as Kullanici;
}

function ucTanimsizMi(durumKodu: number, json: Record<string, any> | null): boolean {
  const mesaj = String(json?.mesaj || '').toLowerCase();
  return durumKodu === 400 && mesaj.includes('bilinmeyen islem');
}

async function phpIstemciIstekAt(
  islem: string,
  govde: Record<string, unknown>
): Promise<{ durumKodu: number; json: Record<string, any> | null }> {
  const controller = new AbortController();
  const zamanlayici = setTimeout(() => controller.abort(), 7000);
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=${encodeURIComponent(islem)}`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify(govde),
      signal: controller.signal,
    });
    const json = (await yanit.json().catch(() => null)) as Record<string, any> | null;
    return { durumKodu: yanit.status, json };
  } finally {
    clearTimeout(zamanlayici);
  }
}

export async function phpYonetimGirisDogrula(
  telefon: string,
  sifre: string,
  secenek?: { totpKodu?: string; kurtarmaKodu?: string }
): Promise<PhpIstemciYanit> {
  const temizTel = telefonuOnBirHaneliyeCevir(telefon);
  const kod = (secenek?.totpKodu || secenek?.kurtarmaKodu || '').trim();
  const kurtarmaKodu = (secenek?.kurtarmaKodu || '').trim();

  try {
    const { durumKodu, json } = await phpIstemciIstekAt('yonetim_giris_dogrula', {
      telefon: temizTel,
      sifre,
      kod,
      otp_kodu: kod,
      totp_kodu: secenek?.totpKodu?.trim() || '',
      kurtarma_kodu: kurtarmaKodu,
    });

    if (!json || ucTanimsizMi(durumKodu, json)) {
      return { ucTanimli: false, basarili: false };
    }

    const ilkKurulum = Boolean(json.ilk_kurulum_gerekli ?? json.ilkKurulumGerekli);
    const otpGerekli = Boolean(json.otp_gerekli ?? json.otpGerekli ?? json.durum === 'otp_gerekli');
    const basarili =
      durumKodu >= 200 &&
      durumKodu < 300 &&
      (json.durum === 'basarili' || json.basarili === true) &&
      !otpGerekli;

    if (!basarili) {
      return {
        ucTanimli: true,
        basarili: false,
        ilkKurulumGerekli: ilkKurulum,
        otpGerekli,
        otpKanali: json.otp_kanali ? String(json.otp_kanali) : undefined,
        maskeliHedef: json.maskeli_hedef || json.maskeli_telefon ? String(json.maskeli_hedef || json.maskeli_telefon) : undefined,
        hata: String(json.mesaj || (otpGerekli ? '6 haneli doğrulama kodunu giriniz.' : 'Giriş doğrulanamadı.')),
      };
    }

    const kullanici = yoneticiProfiliNormalizeEt(json.kullanici, temizTel);
    await apkYerelOturumuKaydet(kullanici.telefon, 'php_yonetim_v1');

    return {
      ucTanimli: true,
      basarili: true,
      jeton: String(json.jeton || json.token || ''),
      totpAktifMi: Boolean(json.totp_aktif_mi ?? json.totpAktifMi ?? Boolean(kod)),
      kritikIslemOtpZorunlu: Boolean(json.kritik_islem_otp_zorunlu ?? json.kritikIslemOtpZorunlu),
      kullanici,
    };
  } catch {
    return { ucTanimli: false, basarili: false };
  }
}

export async function phpYonetimOtpGonder(
  telefon: string,
  amac: 'giris' | 'sifre_guncelle' | 'kritik_islem' = 'giris'
): Promise<PhpIstemciYanit> {
  const temizTel = telefonuOnBirHaneliyeCevir(telefon);
  try {
    const { durumKodu, json } = await phpIstemciIstekAt('yonetim_otp_gonder', {
      telefon: temizTel,
      amac,
    });

    if (!json || ucTanimsizMi(durumKodu, json)) {
      return { ucTanimli: false, basarili: false, hata: 'OTP gönderme servisi sunucuda aktif değil.' };
    }

    const basarili = durumKodu >= 200 && durumKodu < 300 && (json.durum === 'basarili' || json.basarili === true);
    return {
      ucTanimli: true,
      basarili,
      maskeliHedef: json.maskeli_hedef || json.maskeli_telefon ? String(json.maskeli_hedef || json.maskeli_telefon) : undefined,
      gecerlilikSaniye: Number(json.gecerlilik_saniye || json.gecerlilikSaniye || 0) || undefined,
      hata: basarili ? undefined : String(json.mesaj || 'OTP kodu gönderilemedi.'),
    };
  } catch {
    return { ucTanimli: false, basarili: false, hata: 'OTP servisine bağlanılamadı.' };
  }
}

export async function phpYonetimOtpDogrula(param: {
  telefon: string;
  kod: string;
  amac?: 'giris' | 'sifre_guncelle' | 'kritik_islem';
}): Promise<PhpIstemciYanit> {
  const temizTel = telefonuOnBirHaneliyeCevir(param.telefon);
  const temizKod = param.kod.trim();
  try {
    const { durumKodu, json } = await phpIstemciIstekAt('yonetim_otp_dogrula', {
      telefon: temizTel,
      kod: temizKod,
      otp_kodu: temizKod,
      totp_kodu: temizKod,
      kurtarma_kodu: temizKod,
      amac: param.amac || 'kritik_islem',
    });

    if (!json || ucTanimsizMi(durumKodu, json)) {
      return { ucTanimli: false, basarili: false };
    }

    const basarili =
      durumKodu >= 200 &&
      durumKodu < 300 &&
      (json.durum === 'basarili' || json.basarili === true || json.gecerli === true);

    if (!basarili) {
      return {
        ucTanimli: true,
        basarili: false,
        hata: String(json.mesaj || 'Doğrulama kodu geçersiz.'),
      };
    }

    const kullanici = json.kullanici ? yoneticiProfiliNormalizeEt(json.kullanici, temizTel) : undefined;
    if (param.amac === 'giris' && temizTel) {
      await apkYerelOturumuKaydet(temizTel, 'php_yonetim_v1');
    }

    return {
      ucTanimli: true,
      basarili: true,
      otpAtlandi: Boolean(json.otp_atlandi ?? json.otpAtlandi),
      jeton: String(json.jeton || json.token || ''),
      totpAktifMi: json.totp_aktif_mi !== undefined ? Boolean(json.totp_aktif_mi) : json.totpAktifMi,
      kritikIslemOtpZorunlu: json.kritik_islem_otp_zorunlu !== undefined
        ? Boolean(json.kritik_islem_otp_zorunlu)
        : json.kritikIslemOtpZorunlu,
      kullanici,
    };
  } catch {
    return { ucTanimli: false, basarili: false };
  }
}

export async function phpYonetimSifreGuncelle(param: {
  telefon: string;
  yeniSifre: string;
  mevcutSifre?: string;
  totpKodu?: string;
  kurtarmaKodu?: string;
}): Promise<PhpIstemciYanit> {
  const temizTel = telefonuOnBirHaneliyeCevir(param.telefon);
  const kod = (param.totpKodu || param.kurtarmaKodu || '').trim();
  try {
    const { durumKodu, json } = await phpIstemciIstekAt('yonetim_sifre_guncelle', {
      telefon: temizTel,
      yeni_sifre: param.yeniSifre.trim(),
      yeniSifre: param.yeniSifre.trim(),
      mevcut_sifre: param.mevcutSifre?.trim() || '',
      mevcutSifre: param.mevcutSifre?.trim() || '',
      kod,
      otp_kodu: kod,
      totp_kodu: param.totpKodu?.trim() || '',
      kurtarma_kodu: param.kurtarmaKodu?.trim() || '',
    });

    if (!json || ucTanimsizMi(durumKodu, json)) {
      return { ucTanimli: false, basarili: false };
    }

    const basarili = durumKodu >= 200 && durumKodu < 300 && (json.durum === 'basarili' || json.basarili === true);
    if (basarili) {
      await apkYerelOturumuTemizle();
    }

    return {
      ucTanimli: true,
      basarili,
      hata: basarili ? undefined : String(json.mesaj || 'Şifre güncellenemedi.'),
    };
  } catch {
    return { ucTanimli: false, basarili: false };
  }
}
