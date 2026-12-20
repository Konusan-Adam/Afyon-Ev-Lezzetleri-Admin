import { Router } from 'express';
import { paytrAnahtarlariTamMi, paytrAyarlariniOku } from './PaytrAyarOkuyucu';
import { merchantOidTemizle, paytrCallbackDogrula } from './PaytrImzaYardimcisi';
import { siparisOdemeDurumunuGuncelle } from './PaytrSiparisSenkronYardimcisi';
import { paytrKaydiGetir, paytrKaydiKaliciSakla } from './PaytrVeritabaniDeposu';

const router = Router();

router.post('/paytr/callback', async (req, res) => {
  const ayar = paytrAyarlariniOku();
  if (!paytrAnahtarlariTamMi(ayar)) {
    return res.status(503).type('text/plain').send('PAYTR configuration missing');
  }

  const {
    merchant_oid,
    status,
    total_amount,
    hash,
    failed_reason_msg,
    payment_type,
    currency,
  } = req.body || {};

  const hamOid = String(merchant_oid || '');
  const temizOid = merchantOidTemizle(hamOid);
  if (
    !temizOid ||
    !paytrCallbackDogrula({
      merchantOid: hamOid,
      status: String(status || ''),
      totalAmount: String(total_amount || ''),
      hash: String(hash || ''),
      merchantKey: ayar.merchantKey,
      merchantSalt: ayar.merchantSalt,
    })
  ) {
    return res.status(400).type('text/plain').send('PAYTR notification failed: bad hash');
  }

  const mevcut = await paytrKaydiGetir(temizOid);
  if (mevcut?.durum === 'iade_edildi' || mevcut?.durum === 'kismi_iade') {
    return res.type('text/plain').send('OK');
  }

  const odendiMi = String(status) === 'success';
  if (mevcut?.durum === 'odendi') {
    return res.type('text/plain').send('OK');
  }

  const yeniDurum = odendiMi ? 'odendi' : 'basarisiz';
  const toplamKurus = Number(total_amount || mevcut?.toplamKurus || 0);

  const oturumKayitOk = await paytrKaydiKaliciSakla({
    ...mevcut,
    merchantOid: temizOid,
    durum: yeniDurum,
    toplamKurus,
    odemeTipi: payment_type ? String(payment_type) : mevcut?.odemeTipi,
    paraBirimi: currency ? String(currency) : mevcut?.paraBirimi || 'TL',
    hataNedeni: odendiMi ? undefined : String(failed_reason_msg || 'Ödeme PayTR tarafından onaylanmadı.'),
    guncellemeZamani: Date.now(),
  });

  if (!oturumKayitOk) {
    return res.status(500).type('text/plain').send('PAYTR callback retry: session persist failed');
  }

  if (mevcut?.siparis_id) {
    const siparisKayitOk = await siparisOdemeDurumunuGuncelle({
      siparisId: mevcut.siparis_id,
      koleksiyon: mevcut.siparisKoleksiyon,
      alanlar: {
        odeme_durumu: yeniDurum,
        paytr_oid: temizOid,
      },
    });
    if (!siparisKayitOk) {
      return res.status(500).type('text/plain').send('PAYTR callback retry: order sync failed');
    }
  }

  return res.type('text/plain').send('OK');
});

export default router;
