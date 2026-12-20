import crypto from 'node:crypto';

export interface PaytrSepetElemani {
  ad: string;
  fiyat: number;
  adet: number;
}

export function merchantOidTemizle(hamOid: string): string {
  return String(hamOid || '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 64);
}

export function yeniMerchantOidUret(onek = 'AFYPAY'): string {
  const temizOnek = merchantOidTemizle(onek) || 'AFYPAY';
  const rasgele = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${temizOnek}${Date.now()}${rasgele}`.slice(0, 64);
}

export function paytrSepetKodla(elemanlar: PaytrSepetElemani[]): string {
  const matris = (
    elemanlar.length > 0 ? elemanlar : [{ ad: 'Afyon Ev Lezzetleri Siparisi', fiyat: 0, adet: 1 }]
  ).map((e) => [
    String(e.ad || 'Urun').slice(0, 80),
    Number(e.fiyat || 0).toFixed(2),
    Math.max(1, Number(e.adet || 1)),
  ]);
  return Buffer.from(JSON.stringify(matris)).toString('base64');
}

export function tutarKurusaCevir(tutarTl: number): number {
  return Math.max(100, Math.round(Number(tutarTl || 0) * 100));
}

export function kurusuTlMetnineCevir(tutarKurus: number): string {
  return (Math.max(0, Number(tutarKurus || 0)) / 100).toFixed(2);
}

function hmacBase64Uret(veri: string, merchantKey: string): string {
  return crypto.createHmac('sha256', merchantKey).update(veri, 'utf8').digest('base64');
}

export function paytrTokenImzala(param: {
  merchantId: string;
  merchantKey: string;
  merchantSalt: string;
  kullaniciIp: string;
  merchantOid: string;
  eposta: string;
  tutarKurus: number;
  sepetBase64: string;
  taksitYok: string;
  maxTaksit: string;
  paraBirimi: string;
  testModu: string;
}): string {
  const hamMetin = [
    param.merchantId,
    param.kullaniciIp,
    param.merchantOid,
    param.eposta,
    String(param.tutarKurus),
    param.sepetBase64,
    param.taksitYok,
    param.maxTaksit,
    param.paraBirimi,
    param.testModu,
  ].join('');
  return hmacBase64Uret(hamMetin + param.merchantSalt, param.merchantKey);
}

export function paytrCallbackDogrula(veri: {
  merchantOid: string;
  status: string;
  totalAmount: string;
  hash: string;
  merchantKey: string;
  merchantSalt: string;
}): boolean {
  if (!veri.hash || !veri.merchantKey || !veri.merchantSalt) return false;
  const beklenen = hmacBase64Uret(
    veri.merchantOid + veri.merchantSalt + veri.status + veri.totalAmount,
    veri.merchantKey
  );
  const a = Buffer.from(beklenen);
  const b = Buffer.from(String(veri.hash));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function paytrIadeImzala(param: {
  merchantId: string;
  merchantOid: string;
  returnAmountTl: string;
  merchantKey: string;
  merchantSalt: string;
}): string {
  return hmacBase64Uret(
    param.merchantId + param.merchantOid + param.returnAmountTl + param.merchantSalt,
    param.merchantKey
  );
}

export function paytrDurumSorguImzala(param: {
  merchantId: string;
  merchantOid: string;
  merchantKey: string;
  merchantSalt: string;
}): string {
  return hmacBase64Uret(
    param.merchantId + param.merchantOid + param.merchantSalt,
    param.merchantKey
  );
}
