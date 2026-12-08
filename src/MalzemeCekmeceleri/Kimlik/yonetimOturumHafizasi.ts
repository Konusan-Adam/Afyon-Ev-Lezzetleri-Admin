let bellekJetonu = '';
let istemciOturumuOnayli = false;
let aktifTotpDurumu = false;
let aktifKritikOtpDurumu = false;

const APK_SUNUCU_URL_ANAHTARI = 'afyon_sunucu_taban_url';

export function apkOrtamindaMi(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.origin === 'https://appassets.androidplatform.net';
}

export function apkSunucuAdresiniAl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const kayitli = (localStorage.getItem(APK_SUNUCU_URL_ANAHTARI) || '').trim();
    if (
      /^https:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(kayitli) &&
      !kayitli.includes('ais-dev-')
    ) {
      return kayitli.replace(/\/+$/, '');
    }
  } catch {}
  if (window.location.origin && window.location.origin !== 'https://appassets.androidplatform.net') {
    return window.location.origin;
  }
  return '';
}

export function apkSunucuAdresiniKaydet(adres: string): boolean {
  if (typeof window === 'undefined') return false;
  const temiz = adres.trim().replace(/\/+$/, '');
  if (!temiz) {
    try {
      localStorage.removeItem(APK_SUNUCU_URL_ANAHTARI);
    } catch {}
    return true;
  }
  if (!/^https:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(temiz)) {
    return false;
  }
  try {
    localStorage.setItem(APK_SUNUCU_URL_ANAHTARI, temiz);
    return true;
  } catch {
    return false;
  }
}

export function apiUrlOlustur(yol: string): string {
  const normYol = yol.startsWith('/') ? yol : `/${yol}`;
  const taban = apkSunucuAdresiniAl();
  if (taban) {
    return `${taban}${normYol}`;
  }
  return normYol;
}

export function sunucuApiKullanilabilirMi(): boolean {
  if (typeof window === 'undefined') return false;
  if (!apkOrtamindaMi()) return true;
  return Boolean(apkSunucuAdresiniAl());
}

export function yonetimOturumunuAyarla(param: {
  jeton?: string;
  istemciOnayli?: boolean;
  totpAktifMi: boolean;
  kritikIslemOtpZorunlu: boolean;
}): void {
  bellekJetonu = String(param.jeton || '').trim();
  istemciOturumuOnayli = Boolean(param.istemciOnayli || bellekJetonu.length > 20);
  aktifTotpDurumu = Boolean(param.totpAktifMi);
  aktifKritikOtpDurumu = Boolean(param.kritikIslemOtpZorunlu);
}

export function yonetimGuvenlikBayraklariniGuncelle(param: {
  totpAktifMi?: boolean;
  kritikIslemOtpZorunlu?: boolean;
}): void {
  if (typeof param.totpAktifMi === 'boolean') {
    aktifTotpDurumu = param.totpAktifMi;
  }
  if (typeof param.kritikIslemOtpZorunlu === 'boolean') {
    aktifKritikOtpDurumu = param.kritikIslemOtpZorunlu;
  }
}

export function yonetimJetonunuTemizle(): void {
  bellekJetonu = '';
  istemciOturumuOnayli = false;
  aktifTotpDurumu = false;
  aktifKritikOtpDurumu = false;
}

export function yonetimOturumGecerliMi(): boolean {
  return bellekJetonu.length > 20 || istemciOturumuOnayli;
}

export function sunucuJetonuVarMi(): boolean {
  return bellekJetonu.length > 20;
}

export function yonetimTotpEtkinMi(): boolean {
  return aktifTotpDurumu;
}

export function kritikIslemOtpGerekliMi(): boolean {
  return aktifTotpDurumu && aktifKritikOtpDurumu;
}

export function yetkiliBasliklariGetir(ekBasliklar?: Record<string, string>): Record<string, string> {
  const basliklar: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...(ekBasliklar || {}),
  };
  if (bellekJetonu) {
    basliklar['Authorization'] = `Bearer ${bellekJetonu}`;
  }
  return basliklar;
}

export async function yetkiliFetch(yol: string, ayarlar?: RequestInit): Promise<Response> {
  const mevcutBasliklar =
    ayarlar?.headers && !(ayarlar.headers instanceof Headers) && !Array.isArray(ayarlar.headers)
      ? (ayarlar.headers as Record<string, string>)
      : {};
  return fetch(apiUrlOlustur(yol), {
    ...ayarlar,
    credentials: 'include',
    headers: yetkiliBasliklariGetir(mevcutBasliklar),
  });
}
