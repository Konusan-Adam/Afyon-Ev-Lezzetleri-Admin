import type { PaytrSunucuAyari } from './PaytrAyarOkuyucu';
import {
  paytrDurumSorguImzala,
  paytrIadeImzala,
  paytrTokenImzala,
} from './PaytrImzaYardimcisi';

export async function paytrApiTokenAl(param: {
  ayar: PaytrSunucuAyari;
  kullaniciIp: string;
  merchantOid: string;
  eposta: string;
  tutarKurus: number;
  sepetBase64: string;
  taksitYok: string;
  maxTaksit: string;
  musteriAdi: string;
  adres: string;
  telefon: string;
  tabanUrl: string;
}): Promise<Record<string, any>> {
  const paytrToken = paytrTokenImzala({
    merchantId: param.ayar.merchantId,
    merchantKey: param.ayar.merchantKey,
    merchantSalt: param.ayar.merchantSalt,
    kullaniciIp: param.kullaniciIp,
    merchantOid: param.merchantOid,
    eposta: param.eposta,
    tutarKurus: param.tutarKurus,
    sepetBase64: param.sepetBase64,
    taksitYok: param.taksitYok,
    maxTaksit: param.maxTaksit,
    paraBirimi: 'TL',
    testModu: param.ayar.testModu,
  });

  const govde = new URLSearchParams({
    merchant_id: param.ayar.merchantId,
    user_ip: param.kullaniciIp,
    merchant_oid: param.merchantOid,
    email: param.eposta,
    payment_amount: String(param.tutarKurus),
    paytr_token: paytrToken,
    user_basket: param.sepetBase64,
    debug_on: param.ayar.testModu,
    no_installment: param.taksitYok,
    max_installment: param.maxTaksit,
    user_name: param.musteriAdi,
    user_address: param.adres,
    user_phone: param.telefon,
    merchant_ok_url: `${param.tabanUrl}/?paytr=basarili&oid=${encodeURIComponent(param.merchantOid)}`,
    merchant_fail_url: `${param.tabanUrl}/?paytr=hata&oid=${encodeURIComponent(param.merchantOid)}`,
    timeout_limit: '30',
    currency: 'TL',
    test_mode: param.ayar.testModu,
    lang: 'tr',
  });

  const yanit = await fetch('https://www.paytr.com/odeme/api/get-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: govde.toString(),
    signal: AbortSignal.timeout(15000),
  });
  return (await yanit.json()) as Record<string, any>;
}

export async function paytrApiIadeYap(param: {
  ayar: PaytrSunucuAyari;
  merchantOid: string;
  returnAmountTl: string;
  referansNo?: string;
}): Promise<Record<string, any>> {
  const paytrToken = paytrIadeImzala({
    merchantId: param.ayar.merchantId,
    merchantOid: param.merchantOid,
    returnAmountTl: param.returnAmountTl,
    merchantKey: param.ayar.merchantKey,
    merchantSalt: param.ayar.merchantSalt,
  });

  const govde = new URLSearchParams({
    merchant_id: param.ayar.merchantId,
    merchant_oid: param.merchantOid,
    return_amount: param.returnAmountTl,
    paytr_token: paytrToken,
  });
  if (param.referansNo) {
    govde.set('reference_no', param.referansNo);
  }

  const yanit = await fetch('https://www.paytr.com/odeme/iade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: govde.toString(),
    signal: AbortSignal.timeout(15000),
  });
  return (await yanit.json()) as Record<string, any>;
}

export async function paytrApiDurumSorgula(param: {
  ayar: PaytrSunucuAyari;
  merchantOid: string;
}): Promise<Record<string, any>> {
  const paytrToken = paytrDurumSorguImzala({
    merchantId: param.ayar.merchantId,
    merchantOid: param.merchantOid,
    merchantKey: param.ayar.merchantKey,
    merchantSalt: param.ayar.merchantSalt,
  });

  const govde = new URLSearchParams({
    merchant_id: param.ayar.merchantId,
    merchant_oid: param.merchantOid,
    paytr_token: paytrToken,
  });

  const yanit = await fetch('https://www.paytr.com/odeme/durum-sorgu', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: govde.toString(),
    signal: AbortSignal.timeout(15000),
  });
  return (await yanit.json()) as Record<string, any>;
}
