import { Router } from 'express';
import { yonetimYetkisiGerekli } from '../Guvenlik/YonetimOturumDogrulayici';
import { paytrApiDurumSorgula, paytrApiTokenAl } from './PaytrApiIstemcisi';
import {
  gercekKullaniciIpAl,
  guvenliTabanUrlAl,
  paytrAnahtarlariTamMi,
  paytrAyarlariniOku,
} from './PaytrAyarOkuyucu';
import { paytrIadeIslemiCalistir } from './PaytrIadeServisi';
import {
  merchantOidTemizle,
  paytrSepetKodla,
  yeniMerchantOidUret,
} from './PaytrImzaYardimcisi';
import { iptalEdilenPaytrSiparisleriniTara } from './PaytrOtomatikIadeIzleyici';
import { paytrKaydiGetir, paytrSonIslemleriListele } from './PaytrVeritabaniDeposu';

const router = Router();

router.post('/paytr/test', yonetimYetkisiGerekli, async (req, res) => {
  const { testModu, donusTabanUrl } = req.body || {};
  const ayar = paytrAyarlariniOku(typeof testModu === 'boolean' ? testModu : true);
  if (!paytrAnahtarlariTamMi(ayar)) {
    return res.json({
      basarili: false,
      yapilandirmaEksik: true,
      mesaj: 'Sunucu Secrets içinde PAYTR_MERCHANT_ID, PAYTR_MERCHANT_KEY veya PAYTR_MERCHANT_SALT eksik.',
    });
  }

  try {
    const veri = await paytrApiTokenAl({
      ayar,
      kullaniciIp: gercekKullaniciIpAl(req),
      merchantOid: yeniMerchantOidUret('AFYTEST'),
      eposta: 'test@afyonevlezzetleri.com',
      tutarKurus: 100,
      sepetBase64: paytrSepetKodla([{ ad: 'PayTR Baglanti Testi', fiyat: 1, adet: 1 }]),
      taksitYok: '1',
      maxTaksit: '0',
      musteriAdi: 'Afyon Test',
      adres: 'Afyonkarahisar Merkez',
      telefon: '05000000000',
      tabanUrl: guvenliTabanUrlAl(donusTabanUrl),
    });

    if (veri?.status === 'success' && veri?.token) {
      return res.json({
        basarili: true,
        testModu: ayar.testModu === '1',
        mesaj: 'PayTR sunucusundan 1,00 TL test iFrame tokenı başarıyla alındı! Anahtarlar ve imza doğrulandı.',
      });
    }
    return res.json({ basarili: false, mesaj: `PayTR API reddetti: ${veri?.reason || 'Bilinmeyen PayTR yanıtı'}` });
  } catch (err: any) {
    return res.json({ basarili: false, mesaj: `PayTR sunucusuna ulaşılamadı: ${err?.message || 'Bağlantı hatası'}` });
  }
});

router.post('/paytr/iade', yonetimYetkisiGerekli, async (req, res) => {
  const { merchantOid, siparisId, iadeTutarTl, gerekce } = req.body || {};
  const sonuc = await paytrIadeIslemiCalistir({
    merchantOid: merchantOid ? String(merchantOid) : undefined,
    siparisId: siparisId ? String(siparisId) : undefined,
    iadeTutarTl: typeof iadeTutarTl === 'number' ? iadeTutarTl : undefined,
    gerekce: gerekce ? String(gerekce) : undefined,
  });
  return res.status(sonuc.durumKodu).json(sonuc);
});

router.get('/paytr/sorgula/:merchantOid', yonetimYetkisiGerekli, async (req, res) => {
  const merchantOid = merchantOidTemizle(req.params.merchantOid);
  const kayit = merchantOid ? await paytrKaydiGetir(merchantOid) : null;
  const ayar = paytrAyarlariniOku(kayit?.testModu);
  if (!merchantOid) {
    return res.status(400).json({ basarili: false, mesaj: 'Geçersiz PayTR işlem kodu.' });
  }
  if (!paytrAnahtarlariTamMi(ayar)) {
    return res.json({
      basarili: Boolean(kayit),
      yerelKayit: kayit,
      mesaj: 'PayTR anahtarları tanımlı olmadığı için yalnızca yerel oturum durumu döndürüldü.',
    });
  }

  try {
    const paytrYanit = await paytrApiDurumSorgula({ ayar, merchantOid });
    return res.json({
      basarili: paytrYanit?.status === 'success',
      yerelKayit: kayit,
      paytrYanit,
      mesaj: paytrYanit?.status === 'success' ? 'PayTR canlı işlem durumu doğrulandı.' : paytrYanit?.err_msg || 'Kayıt bulunamadı.',
    });
  } catch (err: any) {
    return res.status(502).json({ basarili: false, mesaj: `PayTR durum sorgusu hatası: ${err?.message || 'Bağlantı hatası'}` });
  }
});

router.get('/paytr/islemler', yonetimYetkisiGerekli, async (req, res) => {
  const maks = Math.min(200, Math.max(10, Number(req.query.maks) || 60));
  const islemler = await paytrSonIslemleriListele(maks);
  return res.json({ basarili: true, islemler });
});

router.post('/paytr/iptal-taramasi', yonetimYetkisiGerekli, async (_req, res) => {
  const islenenAdet = await iptalEdilenPaytrSiparisleriniTara();
  return res.json({ basarili: true, islenenAdet });
});

export default router;
