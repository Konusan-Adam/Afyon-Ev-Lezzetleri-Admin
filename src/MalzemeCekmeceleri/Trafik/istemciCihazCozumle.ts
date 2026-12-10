export interface IstemciCihazBilgisi {
  cihaz: 'Mobil' | 'Tablet' | 'Masaüstü' | 'Bot';
  tarayici: string;
  isletimSistemi: string;
  ekran: string;
  dil: string;
  tur: 'musteri' | 'bot' | 'supheli_bot';
  botAdi?: string;
  userAgent: string;
}

const OTURUM_ANAHTARI = 'afyon_yonetim_trafik_oturum_id';

export function yonetimOturumKimligiAl(): string {
  if (typeof window === 'undefined') return 'yon_sunucu';
  try {
    const mevcut = window.sessionStorage.getItem(OTURUM_ANAHTARI);
    if (mevcut && /^[a-zA-Z0-9_-]{6,80}$/.test(mevcut)) {
      return mevcut;
    }
    const yeniId = `yon_${Date.now()}_${Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8)}`;
    window.sessionStorage.setItem(OTURUM_ANAHTARI, yeniId);
    return yeniId;
  } catch {
    return `yon_${Date.now()}`;
  }
}

export function istemciCihazBilgisiniAl(): IstemciCihazBilgisi {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') {
    return {
      cihaz: 'Masaüstü',
      tarayici: 'Bilinmiyor',
      isletimSistemi: 'Bilinmiyor',
      ekran: '-',
      dil: 'tr-TR',
      tur: 'musteri',
      userAgent: '',
    };
  }

  const ua = (navigator.userAgent || '').slice(0, 300);
  let tur: 'musteri' | 'bot' | 'supheli_bot' = 'musteri';
  let botAdi: string | undefined;

  if (/headlesschrome|puppeteer|playwright|selenium|phantomjs/i.test(ua)) {
    tur = 'supheli_bot';
    botAdi = 'Otomasyon / Headless';
  } else if (/googlebot|bingbot|yandexbot|bot|crawler|spider/i.test(ua)) {
    tur = 'bot';
    botAdi = 'Tarayıcı Botu';
  }

  let cihaz: 'Mobil' | 'Tablet' | 'Masaüstü' | 'Bot' = 'Masaüstü';
  if (tur !== 'musteri') {
    cihaz = 'Bot';
  } else if (/ipad|tablet|playbook|silk/i.test(ua)) {
    cihaz = 'Tablet';
  } else if (/mobile|iphone|ipod|android.*mobile|windows phone/i.test(ua)) {
    cihaz = 'Mobil';
  } else if (/android/i.test(ua)) {
    cihaz = 'Tablet';
  }

  let tarayici = 'Diğer';
  if (/edg\//i.test(ua)) tarayici = 'Edge';
  else if (/opr\/|opera/i.test(ua)) tarayici = 'Opera';
  else if (/samsungbrowser/i.test(ua)) tarayici = 'Samsung Internet';
  else if (/wv\)|appassets/i.test(ua)) tarayici = 'Android WebView';
  else if (/chrome|crios/i.test(ua)) tarayici = 'Chrome';
  else if (/firefox|fxios/i.test(ua)) tarayici = 'Firefox';
  else if (/safari/i.test(ua)) tarayici = 'Safari';

  let isletimSistemi = 'Diğer';
  if (/android/i.test(ua)) isletimSistemi = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) isletimSistemi = 'iOS';
  else if (/windows/i.test(ua)) isletimSistemi = 'Windows';
  else if (/mac os x|macintosh/i.test(ua)) isletimSistemi = 'macOS';
  else if (/linux/i.test(ua)) isletimSistemi = 'Linux';

  const ekran = window.screen ? `${window.screen.width}x${window.screen.height}`.slice(0, 32) : '-';
  const dil = (navigator.language || 'tr-TR').slice(0, 24);

  return {
    cihaz,
    tarayici,
    isletimSistemi,
    ekran,
    dil,
    tur,
    botAdi,
    userAgent: ua,
  };
}
