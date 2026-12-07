import { Kullanici } from '@/src/veritabani/VeriTipleri';
import { telefonGecerliMi } from '@/src/MalzemeCekmeceleri/Dogrulama/telefonDogrulayici';
import { telefonuOnBirHaneliyeCevir } from './kullaniciAnahtarYardimcisi';
import {
  apiUrlOlustur,
  yetkiliFetch,
  yonetimGuvenlikBayraklariniGuncelle,
  yonetimOturumunuAyarla,
} from './yonetimOturumHafizasi';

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

export async function yonetimDurumGetir(): Promise<YonetimDurumSonucu> {
  try {
    const yanit = await fetch(apiUrlOlustur('/api/yonetim/durum'));
    if (!yanit.ok) {
      return {
        basarili: false,
        ilkKurulumGerekli: false,
        totpAktifMi: false,
        kritikIslemOtpZorunlu: false,
        maskeliTelefon: '',
        baglantiHatasi: true,
      };
    }
    const veri = await yanit.json();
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
    return { basarili: false, hata: 'Güvenlik için şifre en az 8 karakter olmalıdır.' };
  }

  try {
    const yanit = await fetch(apiUrlOlustur('/api/yonetim/ilk-kurulum'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telefon: telefonuOnBirHaneliyeCevir(telefon),
        sifre: temizSifre,
      }),
    });
    const veri = await yanit.json();
    if (!yanit.ok || !veri.basarili || !veri.jeton || !veri.kullanici) {
      return { basarili: false, hata: veri.mesaj || 'İlk kurulum tamamlanamadı.' };
    }
    yonetimOturumunuAyarla({
      jeton: veri.jeton,
      totpAktifMi: Boolean(veri.totpAktifMi),
      kritikIslemOtpZorunlu: Boolean(veri.kritikIslemOtpZorunlu),
    });
    return { basarili: true, kullanici: veri.kullanici };
  } catch {
    return { basarili: false, hata: 'Yönetim sunucusuna bağlanılamadı.' };
  }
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

  try {
    const yanit = await fetch(apiUrlOlustur('/api/yonetim/giris'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telefon: telefonuOnBirHaneliyeCevir(telefon),
        sifre: girilenSifre,
        totpKodu: secenek?.totpKodu?.trim() || '',
        kurtarmaKodu: secenek?.kurtarmaKodu?.trim() || '',
      }),
    });
    const veri = await yanit.json();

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
  } catch {
    return { basarili: false, hata: 'Yönetim doğrulama sunucusuna ulaşılamadı.' };
  }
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

  try {
    const yanit = await fetch(apiUrlOlustur('/api/yonetim/sifre-sifirla'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telefon: telefonuOnBirHaneliyeCevir(param.telefon),
        yeniSifre: temizYeni,
        mevcutSifre: param.mevcutSifre?.trim() || '',
        totpKodu: param.totpKodu?.trim() || '',
        kurtarmaKodu: param.kurtarmaKodu?.trim() || '',
      }),
    });
    const veri = await yanit.json();
    if (!yanit.ok || !veri.basarili) {
      return { basarili: false, hata: veri.mesaj || 'Şifre güncellenemedi.' };
    }
    return { basarili: true };
  } catch {
    return { basarili: false, hata: 'Şifre sıfırlama sunucusuna ulaşılamadı.' };
  }
}

export async function yonetimGuvenlikAyariniGetir(): Promise<{
  basarili: boolean;
  totpAktifMi: boolean;
  kritikIslemOtpZorunlu: boolean;
  kalanKurtarmaKoduSayisi: number;
  maskeliTelefon: string;
  hata?: string;
}> {
  try {
    const yanit = await yetkiliFetch('/api/yonetim/guvenlik-ayari');
    const veri = await yanit.json();
    if (!yanit.ok || !veri.basarili) {
      return {
        basarili: false,
        totpAktifMi: false,
        kritikIslemOtpZorunlu: false,
        kalanKurtarmaKoduSayisi: 0,
        maskeliTelefon: '',
        hata: veri.mesaj || 'Güvenlik ayarları okunamadı.',
      };
    }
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
  } catch {
    return {
      basarili: false,
      totpAktifMi: false,
      kritikIslemOtpZorunlu: false,
      kalanKurtarmaKoduSayisi: 0,
      maskeliTelefon: '',
      hata: 'Sunucu bağlantısı kurulamadı.',
    };
  }
}

export async function yonetimTotpKurulumBaslat(): Promise<{
  basarili: boolean;
  gizliAnahtar?: string;
  qrVeriUrl?: string;
  hata?: string;
}> {
  try {
    const yanit = await yetkiliFetch('/api/yonetim/totp/baslat', { method: 'POST' });
    const veri = await yanit.json();
    if (!yanit.ok || !veri.basarili) {
      return { basarili: false, hata: veri.mesaj || 'OTP kurulumu başlatılamadı.' };
    }
    return { basarili: true, gizliAnahtar: veri.gizliAnahtar, qrVeriUrl: veri.qrVeriUrl };
  } catch {
    return { basarili: false, hata: 'Sunucuya erişilemedi.' };
  }
}

export async function yonetimTotpKurulumOnayla(kod: string): Promise<{
  basarili: boolean;
  kurtarmaKodlari?: string[];
  hata?: string;
}> {
  try {
    const yanit = await yetkiliFetch('/api/yonetim/totp/onayla', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kod.trim() }),
    });
    const veri = await yanit.json();
    if (!yanit.ok || !veri.basarili) {
      return { basarili: false, hata: veri.mesaj || 'Doğrulama kodu geçersiz.' };
    }
    yonetimGuvenlikBayraklariniGuncelle({ totpAktifMi: true, kritikIslemOtpZorunlu: true });
    return { basarili: true, kurtarmaKodlari: veri.kurtarmaKodlari || [] };
  } catch {
    return { basarili: false, hata: 'Sunucuya erişilemedi.' };
  }
}

export async function yonetimKritikOtpDogrula(kod: string): Promise<{
  basarili: boolean;
  otpAtlandi?: boolean;
  hata?: string;
}> {
  try {
    const yanit = await yetkiliFetch('/api/yonetim/totp/dogrula', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kod.trim() }),
    });
    const veri = await yanit.json();
    if (!yanit.ok || !veri.basarili) {
      return { basarili: false, hata: veri.mesaj || 'Doğrulama kodu geçersiz.' };
    }
    return { basarili: true, otpAtlandi: Boolean(veri.otpAtlandi) };
  } catch {
    return { basarili: false, hata: 'Doğrulama sunucusuna ulaşılamadı.' };
  }
}

export async function yonetimTotpAyarGuncelle(param: {
  eylem?: 'kapat';
  kritikIslemOtpZorunlu?: boolean;
  kod?: string;
}): Promise<{ basarili: boolean; totpAktifMi?: boolean; kritikIslemOtpZorunlu?: boolean; hata?: string }> {
  try {
    const yanit = await yetkiliFetch('/api/yonetim/totp/ayar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(param),
    });
    const veri = await yanit.json();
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
  } catch {
    return { basarili: false, hata: 'Sunucuya erişilemedi.' };
  }
}
