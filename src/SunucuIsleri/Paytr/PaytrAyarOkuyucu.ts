import type { Request } from 'express';

export interface PaytrSunucuAyari {
  merchantId: string;
  merchantKey: string;
  merchantSalt: string;
  testModu: '0' | '1';
}

export function paytrAyarlariniOku(istekTestModu?: boolean): PaytrSunucuAyari {
  const envTest = (process.env.PAYTR_TEST_MODU || '1').trim() === '0' ? '0' : '1';
  const testModu: '0' | '1' =
    typeof istekTestModu === 'boolean' ? (istekTestModu ? '1' : '0') : envTest;
  return {
    merchantId: (process.env.PAYTR_MERCHANT_ID || '').trim(),
    merchantKey: (process.env.PAYTR_MERCHANT_KEY || '').trim(),
    merchantSalt: (process.env.PAYTR_MERCHANT_SALT || '').trim(),
    testModu,
  };
}

export function paytrAnahtarlariTamMi(ayar = paytrAyarlariniOku()): boolean {
  return Boolean(ayar.merchantId && ayar.merchantKey && ayar.merchantSalt);
}

export function paytrCanliPosAktifMi(ayar = paytrAyarlariniOku()): boolean {
  return paytrAnahtarlariTamMi(ayar) && ayar.testModu === '0';
}

export function guvenliTabanUrlAl(hamUrl?: string): string {
  const aday = String(hamUrl || process.env.APP_URL || 'http://localhost:3000').trim();
  try {
    const parsed = new URL(aday);
    if (
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))
    ) {
      return parsed.origin;
    }
  } catch {
    // Geçersiz URL durumunda güvenli varsayılana dön
  }
  return 'http://localhost:3000';
}

export function gercekKullaniciIpAl(req: Request): string {
  const cfIp = req.headers['cf-connecting-ip'];
  const forwarded = req.headers['x-forwarded-for'];
  const ham =
    (typeof cfIp === 'string' && cfIp) ||
    (typeof forwarded === 'string' && forwarded.split(',')[0]) ||
    req.socket.remoteAddress ||
    '127.0.0.1';
  const temiz = String(ham).replace(/^::ffff:/i, '').trim();
  return temiz === '::1' ? '127.0.0.1' : temiz || '127.0.0.1';
}
