import { Router } from 'express';
import { paytrApiTokenAl } from './PaytrApiIstemcisi';
import {
  gercekKullaniciIpAl,
  guvenliTabanUrlAl,
  paytrAnahtarlariTamMi,
  paytrAyarlariniOku,
  paytrCanliPosAktifMi,
} from './PaytrAyarOkuyucu';
import {
  merchantOidTemizle,
  paytrSepetKodla,
  tutarKurusaCevir,
  yeniMerchantOidUret,
} from './PaytrImzaYardimcisi';
import {
  paytrOperasyonAyariniGetir,
  siparisOdemeDurumunuGuncelle,
} from './PaytrSiparisSenkronYardimcisi';
import { paytrKaydiGetir, paytrKaydiKaliciSakla } from './PaytrVeritabaniDeposu';
import { yonetimYetkisiGerekli } from '../Guvenlik/YonetimOturumDogrulayici';

const router = Router();

router.get('/paytr/hazirlik', async (_req, res) => {
  const ayar = paytrAyarlariniOku();
  const dbAyar = await paytrOperasyonAyariniGetir();
  return res.json({
    yapilandirildi: paytrAnahtarlariTamMi(ayar),
    testModu: ayar.testModu === '1',
    onlineOdemeAktif: dbAyar.onlineOdemeAktif,
    demoSimulasyonAktif: dbAyar.demoSimulasyonAktif,
  });
});

router.post('/paytr/token', async (req, res) => {
  const {
    tutar, musteriAdi, musteriTelefon, adres, eposta, elemanlar, donusTabanUrl,
    siparisId, siparisKoleksiyon,
  } = req.body || {};

  const dbAyar = await paytrOperasyonAyariniGetir();
  if (!dbAyar.onlineOdemeAktif) {
    return res.status(403).json({ basarili: false, mesaj: 'Online kart ödemesi şu anda kapalı.' });
  }
  const sayisalTutar = Number(tutar || 0);
  if (!Number.isFinite(sayisalTutar) || sayisalTutar <= 0) {
    return res.status(400).json({ basarili: false, mesaj: 'Geçerli bir ödeme tutarı giriniz.' });
  }

  const ayar = paytrAyarlariniOku(dbAyar.testModu);
  const tutarKurus = tutarKurusaCevir(sayisalTutar);
  const merchantOid = yeniMerchantOidUret('AFYPAY');
  const temizSiparisId = siparisId ? String(siparisId).trim().slice(0, 100) : undefined;
  const temizKoleksiyon = siparisKoleksiyon === 'sube_siparisleri' ? 'sube_siparisleri' : 'siparisler';

  if (!paytrAnahtarlariTamMi(ayar)) {
    if (!dbAyar.demoSimulasyonAktif) {
      return res.status(503).json({
        basarili: false,
        yapilandirmaEksik: true,
        mesaj: 'PayTR mağaza bilgileri sunucuda tanımlı değil.',
      });
    }
    await paytrKaydiKaliciSakla({
      merchantOid,
      siparis_id: temizSiparisId,
      siparisKoleksiyon: temizKoleksiyon,
      durum: 'beklemede',
      toplamKurus: tutarKurus,
      testModu: true,
      demoMod: true,
      musteriAdi: String(musteriAdi || 'Afyon Musteri').slice(0, 60),
      guncellemeZamani: Date.now(),
    });
    return res.json({ basarili: true, demoMod: true, merchantOid, tutar: sayisalTutar });
  }

  const temizEposta = (eposta && String(eposta).includes('@') ? String(eposta) : 'musteri@afyonevlezzetleri.com').slice(0, 100);
  try {
    const veri = await paytrApiTokenAl({
      ayar,
      kullaniciIp: gercekKullaniciIpAl(req),
      merchantOid,
      eposta: temizEposta,
      tutarKurus,
      sepetBase64: paytrSepetKodla(Array.isArray(elemanlar) ? elemanlar : []),
      taksitYok: dbAyar.taksitAktif === false ? '1' : '0',
      maxTaksit: dbAyar.taksitAktif === false ? '0' : String(Number(dbAyar.maksimumTaksit || 0)),
      musteriAdi: String(musteriAdi || 'Afyon Musteri').slice(0, 60),
      adres: String(adres || 'Afyonkarahisar').slice(0, 350),
      telefon: String(musteriTelefon || '05000000000').slice(0, 20),
      tabanUrl: guvenliTabanUrlAl(donusTabanUrl),
    });

    if (veri?.status === 'success' && veri?.token) {
      await paytrKaydiKaliciSakla({
        merchantOid,
        siparis_id: temizSiparisId,
        siparisKoleksiyon: temizKoleksiyon,
        durum: 'beklemede',
        toplamKurus: tutarKurus,
        paraBirimi: 'TL',
        testModu: ayar.testModu === '1',
        demoMod: false,
        musteriAdi: String(musteriAdi || 'Afyon Musteri').slice(0, 60),
        guncellemeZamani: Date.now(),
      });
      return res.json({
        basarili: true,
        merchantOid,
        token: veri.token,
        iframeUrl: `https://www.paytr.com/odeme/guvenli/${veri.token}`,
      });
    }
    return res.status(400).json({ basarili: false, mesaj: veri?.reason || 'PayTR token oluşturulamadı.' });
  } catch (err: any) {
    return res.status(502).json({ basarili: false, mesaj: `PayTR bağlantı hatası: ${err?.message || 'Bilinmeyen hata'}` });
  }
});

router.post('/paytr/demo-sonuc', yonetimYetkisiGerekli, async (req, res) => {
  const ayar = paytrAyarlariniOku();
  if (paytrAnahtarlariTamMi(ayar) || paytrCanliPosAktifMi(ayar)) {
    return res.status(403).json({ basarili: false, mesaj: 'PayTR anahtarları aktifken demo sonuç işlenemez.' });
  }
  const dbAyar = await paytrOperasyonAyariniGetir();
  if (!dbAyar.demoSimulasyonAktif) {
    return res.status(403).json({ basarili: false, mesaj: 'Demo simülasyonu kapalı.' });
  }

  const merchantOid = merchantOidTemizle(String(req.body?.merchantOid || ''));
  const mevcut = merchantOid ? await paytrKaydiGetir(merchantOid) : null;
  if (!mevcut || !mevcut.demoMod) {
    return res.status(404).json({ basarili: false, mesaj: 'Geçerli demo ödeme oturumu bulunamadı.' });
  }

  const basarili = Boolean(req.body?.basarili);
  const yeniDurum = basarili ? 'odendi' : 'basarisiz';
  await paytrKaydiKaliciSakla({
    ...mevcut,
    durum: yeniDurum,
    hataNedeni: basarili ? undefined : String(req.body?.hataNedeni || 'Demo kart ödemesi reddedildi.'),
    guncellemeZamani: Date.now(),
  });
  await siparisOdemeDurumunuGuncelle({
    siparisId: mevcut.siparis_id,
    koleksiyon: mevcut.siparisKoleksiyon,
    alanlar: { odeme_durumu: yeniDurum, paytr_oid: merchantOid },
  });
  return res.json({ basarili: true, durum: yeniDurum });
});

router.get('/paytr/durum/:merchantOid', async (req, res) => {
  const merchantOid = merchantOidTemizle(req.params.merchantOid);
  const kayit = merchantOid ? await paytrKaydiGetir(merchantOid) : null;
  if (!kayit) return res.json({ durum: 'beklemede' });
  return res.json({
    merchantOid: kayit.merchantOid,
    durum: kayit.durum,
    toplamKurus: kayit.toplamKurus,
    iadeEdilenKurus: kayit.iadeEdilenKurus || 0,
    hataNedeni: kayit.hataNedeni,
    guncellemeZamani: kayit.guncellemeZamani,
  });
});

export default router;
