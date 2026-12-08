import { Router, type Request } from 'express';
import QRCode from 'qrcode';
import {
  base32AnahtarUret,
  otpauthUriOlustur,
  totpKoduDogrula,
} from './Guvenlik/TotpDogrulamaYardimcisi';
import {
  cookieCsrfKorumasiGecerliMi,
  istekJetonunuCikar,
  oturumCereziAyarla,
  oturumCereziTemizle,
  yonetimJetonuDogrula,
  yonetimJetonuOlustur,
  yonetimYetkisiGerekli,
} from './Guvenlik/YonetimOturumDogrulayici';
import {
  aktifYonetimKasasiniEsitle,
  envYonetimBilgisiAl,
  gizliMetniCoz,
  gizliMetniSifrele,
  ilkKurulumGerekliMi,
  ilkKurulumYap,
  kasadakiSifreyiGuncelle,
  kasayiKaydet,
  kurtarmaKodunuTuket,
  sifreKarsilastir,
  telefonuMaskele,
  telefonuStandartlastir,
  yeniKurtarmaKodlariAta,
} from './Guvenlik/YonetimKasaDeposu';
import { gercekIpAdresiniAl } from './ZamanDamgasi/ZamanDamgasiServisi';

const router = Router();

interface DenemeDurumu {
  sayac: number;
  kilitBitis: number;
}

const denemeKayitlari = new Map<string, DenemeDurumu>();
const MAKSIMUM_HATALI_DENEME = 5;
const KILIT_SURESI_MS = 5 * 60 * 1000;

function denemeAnahtari(req: Request, eylem: string): string {
  return `${eylem}:${gercekIpAdresiniAl(req)}`;
}

function kilitKontrolEt(anahtar: string): number {
  const kayit = denemeKayitlari.get(anahtar);
  if (!kayit) return 0;
  if (kayit.kilitBitis > Date.now()) {
    return Math.ceil((kayit.kilitBitis - Date.now()) / 1000);
  }
  if (kayit.kilitBitis > 0 && kayit.kilitBitis <= Date.now()) {
    denemeKayitlari.delete(anahtar);
  }
  return 0;
}

function hataliDenemeEkle(anahtar: string): void {
  const mevcut = denemeKayitlari.get(anahtar) || { sayac: 0, kilitBitis: 0 };
  const yeniSayac = mevcut.sayac + 1;
  denemeKayitlari.set(anahtar, {
    sayac: yeniSayac,
    kilitBitis: yeniSayac >= MAKSIMUM_HATALI_DENEME ? Date.now() + KILIT_SURESI_MS : 0,
  });
}

function denemeyiSifirla(anahtar: string): void {
  denemeKayitlari.delete(anahtar);
}

function yoneticiProfilNesnesi(telefon: string) {
  return {
    id: `tel_${telefon}_super_admin`,
    kimlik: `tel_${telefon}_super_admin`,
    ad_soyad: 'Süper Admin (Patron)',
    telefon,
    rol: 'super_admin' as const,
    isletme_adi: 'Afyon Ev Lezzetleri Genel Merkez',
    ilce: 'Merkez',
    onayli_mi: true,
    onay_durumu: 'onaylandi' as const,
    askida_mi: false,
  };
}

router.get('/yonetim/durum', async (_req, res) => {
  const kasa = await aktifYonetimKasasiniEsitle();
  const envBilgi = envYonetimBilgisiAl();
  const telefon = kasa?.telefon || envBilgi?.telefon || '';
  return res.json({
    basarili: true,
    ilkKurulumGerekli: ilkKurulumGerekliMi(),
    totpAktifMi: Boolean(kasa?.totpAktifMi),
    kritikIslemOtpZorunlu: Boolean(kasa?.kritikIslemOtpZorunlu),
    maskeliTelefon: telefon ? telefonuMaskele(telefon) : '',
  });
});

router.get('/yonetim/oturum', async (req, res) => {
  const { jeton } = istekJetonunuCikar(req);
  const oturum = yonetimJetonuDogrula(jeton);
  if (!oturum) {
    return res.status(401).json({
      basarili: false,
      mesaj: 'Aktif yönetici oturumu bulunamadı.',
    });
  }

  const kasa = await aktifYonetimKasasiniEsitle();
  if (!kasa || kasa.telefon !== oturum.telefon) {
    oturumCereziTemizle(res);
    return res.status(401).json({
      basarili: false,
      mesaj: 'Yönetici oturumu geçersiz.',
    });
  }

  const yeniJeton = yonetimJetonuOlustur({
    telefon: kasa.telefon,
    rol: 'super_admin',
    totpDogrulandiMi: Boolean(oturum.totpDogrulandiMi),
  });
  oturumCereziAyarla(res, yeniJeton);

  return res.json({
    basarili: true,
    jeton: yeniJeton,
    kullanici: yoneticiProfilNesnesi(kasa.telefon),
    totpAktifMi: Boolean(kasa.totpAktifMi),
    kritikIslemOtpZorunlu: Boolean(kasa.kritikIslemOtpZorunlu),
  });
});

router.post('/yonetim/cikis', (req, res) => {
  if (!cookieCsrfKorumasiGecerliMi(req)) {
    return res.status(403).json({ basarili: false, mesaj: 'Geçersiz istek kaynağı.' });
  }
  oturumCereziTemizle(res);
  return res.json({ basarili: true });
});

router.post('/yonetim/ilk-kurulum', async (req, res) => {
  await aktifYonetimKasasiniEsitle();
  if (!ilkKurulumGerekliMi()) {
    return res.status(409).json({
      basarili: false,
      mesaj: 'Süper Admin ilk kurulumu zaten tamamlanmış.',
    });
  }

  const telefon = telefonuStandartlastir(req.body?.telefon || '');
  const sifre = String(req.body?.sifre || '').trim();

  if (!/^05\d{9}$/.test(telefon)) {
    return res.status(400).json({
      basarili: false,
      mesaj: 'Geçerli bir 11 haneli cep telefonu giriniz (05XX...).',
    });
  }
  if (sifre.length < 8) {
    return res.status(400).json({
      basarili: false,
      mesaj: 'Güvenlik için Süper Admin şifresi en az 8 karakter olmalıdır.',
    });
  }

  const kasa = ilkKurulumYap(telefon, sifre);
  const jeton = yonetimJetonuOlustur({
    telefon: kasa.telefon,
    rol: 'super_admin',
    totpDogrulandiMi: false,
  });
  oturumCereziAyarla(res, jeton);

  return res.json({
    basarili: true,
    jeton,
    kullanici: yoneticiProfilNesnesi(kasa.telefon),
    totpAktifMi: false,
    kritikIslemOtpZorunlu: false,
  });
});

router.post('/yonetim/giris', async (req, res) => {
  const anahtar = denemeAnahtari(req, 'giris');
  const kalanSaniye = kilitKontrolEt(anahtar);
  if (kalanSaniye > 0) {
    return res.status(429).json({
      basarili: false,
      mesaj: `Çok fazla hatalı deneme yapıldı. Lütfen ${kalanSaniye} saniye sonra tekrar deneyiniz.`,
    });
  }

  await aktifYonetimKasasiniEsitle();
  if (ilkKurulumGerekliMi()) {
    return res.status(409).json({
      basarili: false,
      ilkKurulumGerekli: true,
      mesaj: 'Önce ilk Süper Admin hesabını oluşturunuz.',
    });
  }

  const telefon = telefonuStandartlastir(req.body?.telefon || '');
  const sifre = String(req.body?.sifre || '').trim();
  const totpKodu = String(req.body?.totpKodu || '').trim();
  const kurtarmaKodu = String(req.body?.kurtarmaKodu || '').trim();

  if (!telefon || !sifre) {
    return res.status(400).json({
      basarili: false,
      mesaj: 'Telefon numarası ve şifre zorunludur.',
    });
  }

  const { eslesti, kasa } = sifreKarsilastir(telefon, sifre);
  if (!eslesti || !kasa) {
    hataliDenemeEkle(anahtar);
    return res.status(401).json({
      basarili: false,
      mesaj: 'Telefon numarası veya yönetici şifresi hatalı.',
    });
  }

  let otpDogrulandi = false;
  if (kasa.totpAktifMi) {
    if (!totpKodu && !kurtarmaKodu) {
      return res.json({
        basarili: false,
        otpGerekli: true,
        mesaj: 'Authenticator uygulamasındaki 6 haneli doğrulama kodunu giriniz.',
      });
    }

    const gizli = gizliMetniCoz(kasa.totpGizliSifreli, kasa);
    const totpGecerli = totpKodu ? totpKoduDogrula(gizli, totpKodu) : false;
    const kurtarmaGecerli = kurtarmaKodu ? kurtarmaKodunuTuket(kasa, kurtarmaKodu) : false;

    if (!totpGecerli && !kurtarmaGecerli) {
      hataliDenemeEkle(anahtar);
      return res.status(401).json({
        basarili: false,
        otpGerekli: true,
        mesaj: 'Doğrulama (OTP) veya kurtarma kodu geçersiz.',
      });
    }
    otpDogrulandi = true;
  }

  denemeyiSifirla(anahtar);
  const jeton = yonetimJetonuOlustur({
    telefon: kasa.telefon,
    rol: 'super_admin',
    totpDogrulandiMi: otpDogrulandi,
  });
  oturumCereziAyarla(res, jeton);

  return res.json({
    basarili: true,
    jeton,
    kullanici: yoneticiProfilNesnesi(kasa.telefon),
    totpAktifMi: kasa.totpAktifMi,
    kritikIslemOtpZorunlu: kasa.kritikIslemOtpZorunlu,
  });
});

router.post('/yonetim/sifre-sifirla', async (req, res) => {
  const anahtar = denemeAnahtari(req, 'sifirla');
  const kalanSaniye = kilitKontrolEt(anahtar);
  if (kalanSaniye > 0) {
    return res.status(429).json({
      basarili: false,
      mesaj: `Çok fazla hatalı deneme yapıldı. ${kalanSaniye} saniye sonra tekrar deneyiniz.`,
    });
  }

  const telefon = telefonuStandartlastir(req.body?.telefon || '');
  const yeniSifre = String(req.body?.yeniSifre || '').trim();
  const mevcutSifre = String(req.body?.mevcutSifre || '').trim();
  const totpKodu = String(req.body?.totpKodu || '').trim();
  const kurtarmaKodu = String(req.body?.kurtarmaKodu || '').trim();

  if (yeniSifre.length < 8) {
    return res.status(400).json({
      basarili: false,
      mesaj: 'Yeni şifre güvenlik için en az 8 karakter olmalıdır.',
    });
  }

  let kasa = await aktifYonetimKasasiniEsitle();
  const envBilgi = envYonetimBilgisiAl();
  if (!kasa && envBilgi && envBilgi.telefon === telefon) {
    kasa = ilkKurulumYap(envBilgi.telefon, envBilgi.sifre);
  }

  if (!kasa || kasa.telefon !== telefon) {
    hataliDenemeEkle(anahtar);
    return res.status(403).json({
      basarili: false,
      mesaj: 'Yetkisiz şifre sıfırlama denemesi.',
    });
  }

  if (kasa.totpAktifMi) {
    const gizli = gizliMetniCoz(kasa.totpGizliSifreli, kasa);
    const totpGecerli = totpKodu ? totpKoduDogrula(gizli, totpKodu) : false;
    const kurtarmaGecerli = kurtarmaKodu ? kurtarmaKodunuTuket(kasa, kurtarmaKodu) : false;
    if (!totpGecerli && !kurtarmaGecerli) {
      hataliDenemeEkle(anahtar);
      return res.status(401).json({
        basarili: false,
        mesaj: 'Şifre sıfırlamak için geçerli 6 haneli Authenticator OTP kodu veya tek kullanımlık kurtarma kodu gereklidir.',
      });
    }
  } else {
    const { eslesti } = sifreKarsilastir(telefon, mevcutSifre);
    if (!eslesti) {
      hataliDenemeEkle(anahtar);
      return res.status(401).json({
        basarili: false,
        mesaj: 'Authenticator (OTP) henüz kurulmadığı için şifre değişikliğinde mevcut şifrenizi doğru girmelisiniz.',
      });
    }
  }

  kasadakiSifreyiGuncelle(kasa, yeniSifre);
  denemeyiSifirla(anahtar);
  return res.json({
    basarili: true,
    mesaj: 'Süper Admin şifresi güvenli şekilde güncellendi.',
  });
});

router.get('/yonetim/guvenlik-ayari', yonetimYetkisiGerekli, async (_req, res) => {
  const kasa = await aktifYonetimKasasiniEsitle();
  return res.json({
    basarili: true,
    totpAktifMi: Boolean(kasa?.totpAktifMi),
    kritikIslemOtpZorunlu: Boolean(kasa?.kritikIslemOtpZorunlu),
    kalanKurtarmaKoduSayisi: kasa?.kurtarmaKodlariHash?.length || 0,
    maskeliTelefon: kasa?.telefon ? telefonuMaskele(kasa.telefon) : '',
  });
});

router.post('/yonetim/totp/baslat', yonetimYetkisiGerekli, async (_req, res) => {
  const kasa = await aktifYonetimKasasiniEsitle();
  if (!kasa) {
    return res.status(404).json({ basarili: false, mesaj: 'Yönetici kasası bulunamadı.' });
  }

  const gizliAnahtar = base32AnahtarUret(20);
  const uri = otpauthUriOlustur(kasa.telefon, gizliAnahtar);
  const qrVeriUrl = await QRCode.toDataURL(uri, { width: 220, margin: 1 });

  kasayiKaydet({
    ...kasa,
    bekleyenTotpSifreli: gizliMetniSifrele(gizliAnahtar, kasa),
    guncellemeTarihi: new Date().toISOString(),
  });

  return res.json({
    basarili: true,
    gizliAnahtar,
    qrVeriUrl,
  });
});

router.post('/yonetim/totp/onayla', yonetimYetkisiGerekli, async (req, res) => {
  const kasa = await aktifYonetimKasasiniEsitle();
  if (!kasa || !kasa.bekleyenTotpSifreli) {
    return res.status(400).json({ basarili: false, mesaj: 'Aktif bir OTP kurulum oturumu bulunamadı.' });
  }

  const kod = String(req.body?.kod || '').trim();
  const bekleyenGizli = gizliMetniCoz(kasa.bekleyenTotpSifreli, kasa);
  if (!totpKoduDogrula(bekleyenGizli, kod)) {
    return res.status(400).json({ basarili: false, mesaj: '6 haneli doğrulama kodu eşleşmedi.' });
  }

  const { duzKodlar } = yeniKurtarmaKodlariAta({
    ...kasa,
    totpAktifMi: true,
    totpGizliSifreli: kasa.bekleyenTotpSifreli,
    bekleyenTotpSifreli: undefined,
    kritikIslemOtpZorunlu: true,
  });

  return res.json({
    basarili: true,
    kurtarmaKodlari: duzKodlar,
    mesaj: 'Authenticator (OTP) koruması başarıyla etkinleştirildi.',
  });
});

router.post('/yonetim/totp/dogrula', yonetimYetkisiGerekli, async (req, res) => {
  const anahtar = denemeAnahtari(req, 'kritik-otp');
  const kalanSaniye = kilitKontrolEt(anahtar);
  if (kalanSaniye > 0) {
    return res.status(429).json({
      basarili: false,
      mesaj: `Çok fazla hatalı kod denendi. ${kalanSaniye} saniye sonra tekrar deneyiniz.`,
    });
  }

  const kasa = await aktifYonetimKasasiniEsitle();
  if (!kasa || !kasa.totpAktifMi) {
    return res.json({ basarili: true, otpAtlandi: true });
  }

  const kod = String(req.body?.kod || '').trim();
  const gizli = gizliMetniCoz(kasa.totpGizliSifreli, kasa);
  const gecerli = totpKoduDogrula(gizli, kod) || kurtarmaKodunuTuket(kasa, kod);

  if (!gecerli) {
    hataliDenemeEkle(anahtar);
    return res.status(401).json({ basarili: false, mesaj: 'OTP veya kurtarma kodu hatalı.' });
  }

  denemeyiSifirla(anahtar);
  return res.json({
    basarili: true,
    mesaj: 'Kritik işlem OTP doğrulaması onaylandı.',
  });
});

router.post('/yonetim/totp/ayar', yonetimYetkisiGerekli, async (req, res) => {
  const kasa = await aktifYonetimKasasiniEsitle();
  if (!kasa) {
    return res.status(404).json({ basarili: false, mesaj: 'Yönetici kasası bulunamadı.' });
  }

  const { eylem, kritikIslemOtpZorunlu, kod } = req.body || {};

  if (eylem === 'kapat') {
    const gizli = gizliMetniCoz(kasa.totpGizliSifreli, kasa);
    if (!totpKoduDogrula(gizli, String(kod || '')) && !kurtarmaKodunuTuket(kasa, String(kod || ''))) {
      return res.status(401).json({ basarili: false, mesaj: 'OTP korumasını kapatmak için geçerli kod giriniz.' });
    }
    kasayiKaydet({
      ...kasa,
      totpAktifMi: false,
      totpGizliSifreli: undefined,
      bekleyenTotpSifreli: undefined,
      kritikIslemOtpZorunlu: false,
      kurtarmaKodlariHash: [],
      guncellemeTarihi: new Date().toISOString(),
    });
    return res.json({ basarili: true, totpAktifMi: false, kritikIslemOtpZorunlu: false });
  }

  if (typeof kritikIslemOtpZorunlu === 'boolean' && kasa.totpAktifMi) {
    if (!kritikIslemOtpZorunlu) {
      const gizli = gizliMetniCoz(kasa.totpGizliSifreli, kasa);
      if (!totpKoduDogrula(gizli, String(kod || '')) && !kurtarmaKodunuTuket(kasa, String(kod || ''))) {
        return res.status(401).json({ basarili: false, mesaj: 'Kritik işlem OTP kilidini kapatmak için geçerli kod giriniz.' });
      }
    }
    kasayiKaydet({
      ...kasa,
      kritikIslemOtpZorunlu,
      guncellemeTarihi: new Date().toISOString(),
    });
    return res.json({ basarili: true, totpAktifMi: kasa.totpAktifMi, kritikIslemOtpZorunlu });
  }

  return res.status(400).json({ basarili: false, mesaj: 'Geçersiz güvenlik ayarı isteği.' });
});

export default router;
