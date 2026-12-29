const MARIADB_API_URL = 'https://api.afyonevlezzetleri.com.tr/api.php';

export interface PhpYonetimYanit {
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
  kullanici?: Record<string, any>;
  mesaj?: string;
}

export function phpSunucuGizliAnahtariAl(): string {
  return (
    process.env.PHP_API_GIZLI_ANAHTARI ||
    process.env.VITE_PHP_API_GIZLI_ANAHTARI ||
    '5v2rJMA9'
  ).trim();
}

export function vitrinMariaDbApiUrlAl(): string {
  return MARIADB_API_URL;
}

async function phpYonetimIstekGonder(
  islem: string,
  govde: Record<string, unknown>
): Promise<{ durumKodu: number; json: Record<string, any> | null }> {
  const anahtar = phpSunucuGizliAnahtariAl();
  const basliklar: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (anahtar) {
    basliklar['X-Api-Key'] = anahtar;
  }

  const yanit = await fetch(`${MARIADB_API_URL}?islem=${encodeURIComponent(islem)}`, {
    method: 'POST',
    headers: basliklar,
    signal: AbortSignal.timeout(5000),
    body: JSON.stringify(govde),
  });

  const json = (await yanit.json().catch(() => null)) as Record<string, any> | null;
  return { durumKodu: yanit.status, json };
}

function ucTanimsizMi(durumKodu: number, json: Record<string, any> | null): boolean {
  const mesaj = String(json?.mesaj || '').toLowerCase();
  return durumKodu === 400 && mesaj.includes('bilinmeyen islem');
}

export async function vitrinPhpYonetimGirisDogrula(param: {
  telefon: string;
  sifre: string;
  kod?: string;
  kurtarmaKodu?: string;
}): Promise<PhpYonetimYanit> {
  try {
    const { durumKodu, json } = await phpYonetimIstekGonder('yonetim_giris_dogrula', {
      telefon: param.telefon,
      sifre: param.sifre,
      kod: param.kod || '',
      otp_kodu: param.kod || '',
      totp_kodu: param.kod || '',
      kurtarma_kodu: param.kurtarmaKodu || '',
    });

    if (!json || ucTanimsizMi(durumKodu, json)) {
      return { ucTanimli: false, basarili: false };
    }

    const ilkKurulum = Boolean(json.ilk_kurulum_gerekli ?? json.ilkKurulumGerekli);
    const otpGerekli = Boolean(json.otp_gerekli ?? json.otpGerekli ?? json.durum === 'otp_gerekli');
    const basarili = durumKodu >= 200 && durumKodu < 300 && (json.durum === 'basarili' || json.basarili === true) && !otpGerekli;

    return {
      ucTanimli: true,
      basarili,
      otpGerekli,
      ilkKurulumGerekli: ilkKurulum,
      totpAktifMi: Boolean(json.totp_aktif_mi ?? json.totpAktifMi ?? otpGerekli),
      kritikIslemOtpZorunlu: Boolean(json.kritik_islem_otp_zorunlu ?? json.kritikIslemOtpZorunlu),
      otpKanali: json.otp_kanali ? String(json.otp_kanali) : undefined,
      maskeliHedef: json.maskeli_hedef || json.maskeli_telefon ? String(json.maskeli_hedef || json.maskeli_telefon) : undefined,
      kullanici: json.kullanici && typeof json.kullanici === 'object' ? json.kullanici : undefined,
      mesaj: json.mesaj ? String(json.mesaj) : undefined,
    };
  } catch {
    return { ucTanimli: false, basarili: false };
  }
}

export async function vitrinPhpYonetimOtpGonder(param: {
  telefon: string;
  amac?: 'giris' | 'sifre_guncelle' | 'kritik_islem';
}): Promise<PhpYonetimYanit> {
  try {
    const { durumKodu, json } = await phpYonetimIstekGonder('yonetim_otp_gonder', {
      telefon: param.telefon,
      amac: param.amac || 'giris',
    });

    if (!json || ucTanimsizMi(durumKodu, json)) {
      return { ucTanimli: false, basarili: false, mesaj: 'OTP gönderme servisi henüz aktif değil.' };
    }

    const basarili = durumKodu >= 200 && durumKodu < 300 && (json.durum === 'basarili' || json.basarili === true);
    return {
      ucTanimli: true,
      basarili,
      maskeliHedef: json.maskeli_hedef || json.maskeli_telefon ? String(json.maskeli_hedef || json.maskeli_telefon) : undefined,
      gecerlilikSaniye: Number(json.gecerlilik_saniye || json.gecerlilikSaniye || 0) || undefined,
      mesaj: json.mesaj ? String(json.mesaj) : undefined,
    };
  } catch {
    return { ucTanimli: false, basarili: false, mesaj: 'OTP sunucusuna ulaşılamadı.' };
  }
}

export async function vitrinPhpYonetimOtpDogrula(param: {
  telefon: string;
  kod: string;
  amac?: 'giris' | 'sifre_guncelle' | 'kritik_islem';
}): Promise<PhpYonetimYanit> {
  try {
    const { durumKodu, json } = await phpYonetimIstekGonder('yonetim_otp_dogrula', {
      telefon: param.telefon,
      kod: param.kod,
      otp_kodu: param.kod,
      totp_kodu: param.kod,
      kurtarma_kodu: param.kod,
      amac: param.amac || 'kritik_islem',
    });

    if (!json || ucTanimsizMi(durumKodu, json)) {
      return { ucTanimli: false, basarili: false };
    }

    const basarili = durumKodu >= 200 && durumKodu < 300 && (json.durum === 'basarili' || json.basarili === true || json.gecerli === true);
    return {
      ucTanimli: true,
      basarili,
      otpAtlandi: Boolean(json.otp_atlandi ?? json.otpAtlandi),
      totpAktifMi: json.totp_aktif_mi !== undefined ? Boolean(json.totp_aktif_mi) : json.totpAktifMi,
      kritikIslemOtpZorunlu: json.kritik_islem_otp_zorunlu !== undefined
        ? Boolean(json.kritik_islem_otp_zorunlu)
        : json.kritikIslemOtpZorunlu,
      kullanici: json.kullanici && typeof json.kullanici === 'object' ? json.kullanici : undefined,
      mesaj: json.mesaj ? String(json.mesaj) : undefined,
    };
  } catch {
    return { ucTanimli: false, basarili: false };
  }
}

export async function vitrinPhpYonetimSifreGuncelle(param: {
  telefon: string;
  yeniSifre: string;
  mevcutSifre?: string;
  kod?: string;
  kurtarmaKodu?: string;
}): Promise<PhpYonetimYanit> {
  try {
    const { durumKodu, json } = await phpYonetimIstekGonder('yonetim_sifre_guncelle', {
      telefon: param.telefon,
      yeni_sifre: param.yeniSifre,
      yeniSifre: param.yeniSifre,
      mevcut_sifre: param.mevcutSifre || '',
      mevcutSifre: param.mevcutSifre || '',
      kod: param.kod || '',
      otp_kodu: param.kod || '',
      totp_kodu: param.kod || '',
      kurtarma_kodu: param.kurtarmaKodu || '',
    });

    if (!json || ucTanimsizMi(durumKodu, json)) {
      return { ucTanimli: false, basarili: false };
    }

    const basarili = durumKodu >= 200 && durumKodu < 300 && (json.durum === 'basarili' || json.basarili === true);
    return {
      ucTanimli: true,
      basarili,
      mesaj: json.mesaj ? String(json.mesaj) : undefined,
    };
  } catch {
    return { ucTanimli: false, basarili: false };
  }
}
