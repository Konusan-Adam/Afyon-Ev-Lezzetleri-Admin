import QRCode from 'qrcode';
import {
  mariaDbBelgeGetirDetayli,
  mariaDbBelgeKaydet,
} from '@/src/veritabani/MariaDbServisi';
import { telefonuOnBirHaneliyeCevir } from './kullaniciAnahtarYardimcisi';
import { apkYerelOturumuKaydet, apkYerelOturumuTemizle } from './apkOturumKasasi';

const PBKDF2_TUR = 150_000;
const BASE32_ALFABE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const KASA_KOLEKSIYON = 'yonetim_guvenlik_kasasi';
const KASA_BELGE_ID = 'super_admin';
const KASA_TOHUM_PROJE_KIMLIGI = 'tfy-smart-fishing-511521';

export interface IstemciKasaVerisi {
  id: string;
  telefon: string;
  sifreTuzu: string;
  sifreOzeti: string;
  totpAktifMi: boolean;
  totpGizliSifreli?: string;
  bekleyenTotpSifreli?: string;
  kritikIslemOtpZorunlu: boolean;
  kurtarmaKodlariHash?: string[];
  guncellemeTarihi: string;
}

const istemciDenemeDurumu = {
  sayac: 0,
  kilitBitis: 0,
};

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padLen = (4 - (b64url.length % 4)) % 4;
  const norm = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  const binary = atob(norm);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function sabitZamanliEsitMi(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let fark = 0;
  for (let i = 0; i < a.length; i++) {
    fark |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return fark === 0;
}

async function sha256Hex(metin: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await window.crypto.subtle.digest('SHA-256', enc.encode(metin));
  return bytesToHex(new Uint8Array(digest));
}

async function pbkdf2Ozetle(sifre: string, tuz: string, tur = PBKDF2_TUR): Promise<string> {
  const enc = new TextEncoder();
  const temelAnahtar = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(sifre),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bitler = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(tuz),
      iterations: tur,
      hash: 'SHA-256',
    },
    temelAnahtar,
    256
  );
  return bytesToHex(new Uint8Array(bitler));
}

export async function istemciSifreDogrula(sifre: string, tuz: string, beklenenOzet: string): Promise<boolean> {
  if (!sifre || !tuz || !beklenenOzet || !beklenenOzet.startsWith('pbkdf2_sha256$')) {
    return false;
  }
  const parcalar = beklenenOzet.split('$');
  const tur = Number(parcalar[1] || PBKDF2_TUR);
  const hedefHex = parcalar[2] || '';
  if (!hedefHex) return false;
  const hesaplanan = await pbkdf2Ozetle(sifre, tuz, tur);
  return sabitZamanliEsitMi(hesaplanan, hedefHex);
}

async function v2AnahtarAl(telefon: string, sifreTuzu: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const tohum = `${KASA_TOHUM_PROJE_KIMLIGI}:${telefon}:${sifreTuzu}`;
  const hamAnahtar = await window.crypto.subtle.digest('SHA-256', enc.encode(tohum));
  return window.crypto.subtle.importKey('raw', hamAnahtar, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

async function v2Sifrele(duzMetin: string, telefon: string, sifreTuzu: string): Promise<string> {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const anahtar = await v2AnahtarAl(telefon, sifreTuzu);
  const enc = new TextEncoder();
  const sifreliTam = new Uint8Array(
    await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, anahtar, enc.encode(duzMetin))
  );
  const veri = sifreliTam.slice(0, sifreliTam.length - 16);
  const etiket = sifreliTam.slice(sifreliTam.length - 16);
  return `v2:${bytesToBase64Url(iv)}.${bytesToBase64Url(etiket)}.${bytesToBase64Url(veri)}`;
}

async function v2Coz(paket: string | undefined, telefon: string, sifreTuzu: string): Promise<string> {
  if (!paket || !paket.startsWith('v2:')) return '';
  const parcalar = paket.slice(3).split('.');
  if (parcalar.length !== 3) return '';
  try {
    const iv = base64UrlToBytes(parcalar[0]);
    const etiket = base64UrlToBytes(parcalar[1]);
    const veri = base64UrlToBytes(parcalar[2]);
    const birlesik = new Uint8Array(veri.length + etiket.length);
    birlesik.set(veri, 0);
    birlesik.set(etiket, veri.length);
    const anahtar = await v2AnahtarAl(telefon, sifreTuzu);
    const cozulmus = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
      anahtar,
      birlesik.buffer as ArrayBuffer
    );
    return new TextDecoder().decode(cozulmus);
  } catch {
    return '';
  }
}

function base32Uret(baytUzunluk = 20): string {
  const tampon = window.crypto.getRandomValues(new Uint8Array(baytUzunluk));
  let cikti = '';
  let bitler = 0;
  let deger = 0;
  for (const bayt of tampon) {
    deger = (deger << 8) | bayt;
    bitler += 8;
    while (bitler >= 5) {
      cikti += BASE32_ALFABE[(deger >>> (bitler - 5)) & 31];
      bitler -= 5;
    }
  }
  if (bitler > 0) cikti += BASE32_ALFABE[(deger << (5 - bitler)) & 31];
  return cikti;
}

function base32Coz(metin: string): Uint8Array {
  const temiz = metin.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bitler = 0;
  let deger = 0;
  const baytlar: number[] = [];
  for (const ch of temiz) {
    const idx = BASE32_ALFABE.indexOf(ch);
    if (idx === -1) continue;
    deger = (deger << 5) | idx;
    bitler += 5;
    if (bitler >= 8) {
      baytlar.push((deger >>> (bitler - 8)) & 0xff);
      bitler -= 8;
    }
  }
  return new Uint8Array(baytlar);
}

async function totpUret(gizli: string, sayac: number): Promise<string> {
  const anahtarBayt = base32Coz(gizli);
  const hmacAnahtar = await window.crypto.subtle.importKey(
    'raw',
    anahtarBayt.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sayacTampon = new Uint8Array(8);
  const view = new DataView(sayacTampon.buffer);
  view.setUint32(0, Math.floor(sayac / 0x100000000), false);
  view.setUint32(4, sayac >>> 0, false);

  const ozet = new Uint8Array(await window.crypto.subtle.sign('HMAC', hmacAnahtar, sayacTampon));
  const ofset = ozet[ozet.length - 1] & 0x0f;
  const ikili =
    ((ozet[ofset] & 0x7f) << 24) |
    ((ozet[ofset + 1] & 0xff) << 16) |
    ((ozet[ofset + 2] & 0xff) << 8) |
    (ozet[ofset + 3] & 0xff);
  return String(ikili % 1_000_000).padStart(6, '0');
}

async function totpDogrula(gizli: string, girilenKod: string): Promise<boolean> {
  const temiz = String(girilenKod || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(temiz) || !gizli) return false;
  const adim = Math.floor(Date.now() / 1000 / 30);
  for (let sapma = -1; sapma <= 1; sapma++) {
    const beklenen = await totpUret(gizli, adim + sapma);
    if (sabitZamanliEsitMi(temiz, beklenen)) return true;
  }
  return false;
}

function baglantiHatasiMetniOlustur(httpDurumu?: number, hataMesaji?: string): string {
  if (httpDurumu === 403) {
    return `API yetki hatası (HTTP 403): ${hataMesaji || 'X-Api-Key anahtarı reddedildi.'}`;
  }
  if (httpDurumu === 429) {
    return 'API hız sınırı aşıldı (HTTP 429). Lütfen birkaç saniye bekleyip tekrar deneyiniz.';
  }
  if (httpDurumu && httpDurumu >= 500) {
    return `Sunucu hatası (HTTP ${httpDurumu}): ${hataMesaji || 'Veritabanı API geçici olarak yanıt veremiyor.'}`;
  }
  if (httpDurumu) {
    return `Veritabanı API hatası (HTTP ${httpDurumu}): ${hataMesaji || 'Beklenmeyen yanıt.'}`;
  }
  return `Veritabanı sunucusuna ulaşılamıyor (${hataMesaji || 'Ağ veya CORS engeli'}).`;
}

async function kasaDetayliOku(): Promise<{
  kasa: IstemciKasaVerisi | null;
  baglantiHatasi: boolean;
  httpDurumu?: number;
  hataMesaji?: string;
}> {
  const sonuc = await mariaDbBelgeGetirDetayli<IstemciKasaVerisi>(KASA_KOLEKSIYON, KASA_BELGE_ID);
  return {
    kasa: sonuc.veri,
    baglantiHatasi: sonuc.baglantiHatasi,
    httpDurumu: sonuc.httpDurumu,
    hataMesaji: sonuc.hataMesaji,
  };
}

export async function kasaOku(): Promise<IstemciKasaVerisi | null> {
  const { kasa } = await kasaDetayliOku();
  return kasa;
}

function profilUret(telefon: string) {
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

export async function kasaDurumGetir() {
  const { kasa, baglantiHatasi, httpDurumu } = await kasaDetayliOku();
  if (baglantiHatasi) {
    if (httpDurumu === 401 || httpDurumu === 403) {
      return {
        basarili: true,
        ilkKurulumGerekli: false,
        totpAktifMi: false,
        kritikIslemOtpZorunlu: false,
        maskeliTelefon: '',
        phpYonetimliMi: true,
      };
    }
    return {
      basarili: false,
      ilkKurulumGerekli: false,
      totpAktifMi: false,
      kritikIslemOtpZorunlu: false,
      maskeliTelefon: '',
      baglantiHatasi: true,
    };
  }
  if (!kasa) {
    return {
      basarili: true,
      ilkKurulumGerekli: true,
      totpAktifMi: false,
      kritikIslemOtpZorunlu: false,
      maskeliTelefon: '',
    };
  }
  const temiz = telefonuOnBirHaneliyeCevir(kasa.telefon);
  return {
    basarili: true,
    ilkKurulumGerekli: false,
    totpAktifMi: Boolean(kasa.totpAktifMi),
    kritikIslemOtpZorunlu: Boolean(kasa.kritikIslemOtpZorunlu),
    maskeliTelefon: temiz.length >= 7 ? `${temiz.slice(0, 4)} *** ${temiz.slice(-2)}` : '***',
  };
}

export async function kasaIlkKurulumYap(telefon: string, sifre: string) {
  const { kasa: mevcut, baglantiHatasi, httpDurumu, hataMesaji } = await kasaDetayliOku();
  if (baglantiHatasi) {
    return { basarili: false, hata: baglantiHatasiMetniOlustur(httpDurumu, hataMesaji) };
  }
  if (mevcut) {
    return { basarili: false, hata: 'Süper Admin hesabı zaten kurulu.' };
  }
  const temizTel = telefonuOnBirHaneliyeCevir(telefon);
  const tuz = bytesToHex(window.crypto.getRandomValues(new Uint8Array(16)));
  const ozetHex = await pbkdf2Ozetle(sifre.trim(), tuz, PBKDF2_TUR);
  const yeniKasa: IstemciKasaVerisi = {
    id: KASA_BELGE_ID,
    telefon: temizTel,
    sifreTuzu: tuz,
    sifreOzeti: `pbkdf2_sha256$${PBKDF2_TUR}$${ozetHex}`,
    totpAktifMi: false,
    kritikIslemOtpZorunlu: false,
    kurtarmaKodlariHash: [],
    guncellemeTarihi: new Date().toISOString(),
  };
  const kaydedildi = await mariaDbBelgeKaydet(KASA_KOLEKSIYON, KASA_BELGE_ID, yeniKasa, true);
  if (!kaydedildi) {
    return { basarili: false, hata: 'Yönetici kasası MySQL sunucusuna kaydedilemedi.' };
  }
  await apkYerelOturumuKaydet(temizTel, yeniKasa.sifreTuzu);
  return {
    basarili: true,
    kullanici: profilUret(temizTel),
    totpAktifMi: false,
    kritikIslemOtpZorunlu: false,
  };
}

export async function kasaGirisDogrula(
  telefon: string,
  sifre: string,
  secenek?: { totpKodu?: string; kurtarmaKodu?: string }
) {
  if (istemciDenemeDurumu.kilitBitis > Date.now()) {
    const kalan = Math.ceil((istemciDenemeDurumu.kilitBitis - Date.now()) / 1000);
    return { basarili: false, hata: `Çok fazla hatalı deneme yapıldı. Lütfen ${kalan} saniye sonra tekrar deneyiniz.` };
  }

  const { kasa, baglantiHatasi, httpDurumu, hataMesaji } = await kasaDetayliOku();
  if (baglantiHatasi) {
    return { basarili: false, hata: baglantiHatasiMetniOlustur(httpDurumu, hataMesaji) };
  }
  if (!kasa) {
    return { basarili: false, ilkKurulumGerekli: true, hata: 'Önce ilk Süper Admin hesabını oluşturunuz.' };
  }

  const temizTel = telefonuOnBirHaneliyeCevir(telefon);
  const sifreEslesiyor = kasa.telefon === temizTel && (await istemciSifreDogrula(sifre.trim(), kasa.sifreTuzu, kasa.sifreOzeti));

  if (!sifreEslesiyor) {
    istemciDenemeDurumu.sayac += 1;
    if (istemciDenemeDurumu.sayac >= 5) {
      istemciDenemeDurumu.kilitBitis = Date.now() + 5 * 60 * 1000;
    }
    return { basarili: false, hata: 'Telefon numarası veya yönetici şifresi hatalı.' };
  }

  if (kasa.totpAktifMi) {
    const totpKodu = secenek?.totpKodu?.trim() || '';
    const kurtarmaKodu = secenek?.kurtarmaKodu?.trim() || '';
    if (!totpKodu && !kurtarmaKodu) {
      return { basarili: false, otpGerekli: true, hata: 'Authenticator uygulamasındaki 6 haneli doğrulama kodunu giriniz.' };
    }
    const gizli = await v2Coz(kasa.totpGizliSifreli, kasa.telefon, kasa.sifreTuzu);
    let gecerli = totpKodu ? await totpDogrula(gizli, totpKodu) : false;

    if (!gecerli && kurtarmaKodu && Array.isArray(kasa.kurtarmaKodlariHash)) {
      const kurtarmaHash = await sha256Hex(kurtarmaKodu.toUpperCase());
      const idx = kasa.kurtarmaKodlariHash.indexOf(kurtarmaHash);
      if (idx !== -1) {
        gecerli = true;
        const kalanlar = [...kasa.kurtarmaKodlariHash];
        kalanlar.splice(idx, 1);
        await mariaDbBelgeKaydet(
          KASA_KOLEKSIYON,
          KASA_BELGE_ID,
          {
            kurtarmaKodlariHash: kalanlar,
            guncellemeTarihi: new Date().toISOString(),
          },
          true
        ).catch(() => {});
      }
    }

    if (!gecerli) {
      istemciDenemeDurumu.sayac += 1;
      if (istemciDenemeDurumu.sayac >= 5) {
        istemciDenemeDurumu.kilitBitis = Date.now() + 5 * 60 * 1000;
      }
      return { basarili: false, otpGerekli: true, hata: 'Doğrulama (OTP) veya kurtarma kodu geçersiz.' };
    }
  }

  istemciDenemeDurumu.sayac = 0;
  istemciDenemeDurumu.kilitBitis = 0;
  await apkYerelOturumuKaydet(kasa.telefon, kasa.sifreTuzu);

  return {
    basarili: true,
    kullanici: profilUret(kasa.telefon),
    totpAktifMi: Boolean(kasa.totpAktifMi),
    kritikIslemOtpZorunlu: Boolean(kasa.kritikIslemOtpZorunlu),
  };
}

export async function kasaSifreSifirla(param: {
  telefon: string;
  yeniSifre: string;
  mevcutSifre?: string;
  totpKodu?: string;
  kurtarmaKodu?: string;
}): Promise<{ basarili: boolean; hata?: string }> {
  const kasa = await kasaOku();
  const temizTel = telefonuOnBirHaneliyeCevir(param.telefon);
  if (!kasa || kasa.telefon !== temizTel) {
    return { basarili: false, hata: 'Yetkisiz şifre sıfırlama denemesi.' };
  }

  let eskiTotp = '';
  if (kasa.totpAktifMi) {
    eskiTotp = await v2Coz(kasa.totpGizliSifreli, kasa.telefon, kasa.sifreTuzu);
    let gecerli = param.totpKodu ? await totpDogrula(eskiTotp, param.totpKodu) : false;
    if (!gecerli && param.kurtarmaKodu && Array.isArray(kasa.kurtarmaKodlariHash)) {
      const kh = await sha256Hex(param.kurtarmaKodu.trim().toUpperCase());
      gecerli = kasa.kurtarmaKodlariHash.includes(kh);
    }
    if (!gecerli) {
      return { basarili: false, hata: '6 haneli Authenticator OTP kodu veya kurtarma kodu geçersiz.' };
    }
  } else {
    const mevcutEslesiyor = await istemciSifreDogrula(
      (param.mevcutSifre || '').trim(),
      kasa.sifreTuzu,
      kasa.sifreOzeti
    );
    if (!mevcutEslesiyor) {
      return { basarili: false, hata: 'Mevcut yönetici şifreniz hatalı.' };
    }
  }

  const yeniTuz = bytesToHex(window.crypto.getRandomValues(new Uint8Array(16)));
  const yeniOzet = `pbkdf2_sha256$${PBKDF2_TUR}$${await pbkdf2Ozetle(param.yeniSifre.trim(), yeniTuz, PBKDF2_TUR)}`;
  const guncel: Partial<IstemciKasaVerisi> = {
    sifreTuzu: yeniTuz,
    sifreOzeti: yeniOzet,
    guncellemeTarihi: new Date().toISOString(),
  };
  if (eskiTotp) {
    guncel.totpGizliSifreli = await v2Sifrele(eskiTotp, kasa.telefon, yeniTuz);
  }
  const guncelleOk = await mariaDbBelgeKaydet(KASA_KOLEKSIYON, KASA_BELGE_ID, guncel as Record<string, any>, true);
  if (!guncelleOk) {
    return { basarili: false, hata: 'Şifre güncellenemedi.' };
  }
  await apkYerelOturumuTemizle();
  return { basarili: true };
}

export async function kasaTotpKurulumBaslat() {
  const kasa = await kasaOku();
  if (!kasa) return { basarili: false, hata: 'Yönetici kasası bulunamadı.' };
  const gizliAnahtar = base32Uret(20);
  const etiket = encodeURIComponent(`AfyonEvLezzetleri:${kasa.telefon}`);
  const uri = `otpauth://totp/${etiket}?secret=${gizliAnahtar}&issuer=AfyonEvLezzetleri&algorithm=SHA1&digits=6&period=30`;
  const qrVeriUrl = await QRCode.toDataURL(uri, { width: 220, margin: 1 });
  const bekleyen = await v2Sifrele(gizliAnahtar, kasa.telefon, kasa.sifreTuzu);
  const kayitOk = await mariaDbBelgeKaydet(
    KASA_KOLEKSIYON,
    KASA_BELGE_ID,
    {
      bekleyenTotpSifreli: bekleyen,
      guncellemeTarihi: new Date().toISOString(),
    },
    true
  );
  if (!kayitOk) return { basarili: false, hata: 'OTP kurulumu başlatılamadı.' };
  return { basarili: true, gizliAnahtar, qrVeriUrl };
}

export async function kasaTotpKurulumOnayla(kod: string) {
  const kasa = await kasaOku();
  if (!kasa?.bekleyenTotpSifreli) return { basarili: false, hata: 'Aktif OTP kurulum oturumu bulunamadı.' };
  const bekleyenGizli = await v2Coz(kasa.bekleyenTotpSifreli, kasa.telefon, kasa.sifreTuzu);
  if (!(await totpDogrula(bekleyenGizli, kod))) {
    return { basarili: false, hata: '6 haneli doğrulama kodu eşleşmedi.' };
  }
  const duzKodlar: string[] = [];
  for (let i = 0; i < 6; i++) {
    const b1 = bytesToHex(window.crypto.getRandomValues(new Uint8Array(2))).toUpperCase();
    const b2 = bytesToHex(window.crypto.getRandomValues(new Uint8Array(2))).toUpperCase();
    duzKodlar.push(`AFY-${b1}-${b2}`);
  }
  const hashler = await Promise.all(duzKodlar.map((k) => sha256Hex(k.toUpperCase())));
  const kayitOk = await mariaDbBelgeKaydet(
    KASA_KOLEKSIYON,
    KASA_BELGE_ID,
    {
      totpAktifMi: true,
      totpGizliSifreli: kasa.bekleyenTotpSifreli,
      bekleyenTotpSifreli: '',
      kritikIslemOtpZorunlu: true,
      kurtarmaKodlariHash: hashler,
      guncellemeTarihi: new Date().toISOString(),
    },
    true
  );
  if (!kayitOk) return { basarili: false, hata: 'OTP kurulumu onaylanamadı.' };
  return { basarili: true, kurtarmaKodlari: duzKodlar };
}

export async function kasaKritikOtpDogrula(kod: string) {
  const kasa = await kasaOku();
  if (!kasa || !kasa.totpAktifMi) return { basarili: true, otpAtlandi: true };
  const gizli = await v2Coz(kasa.totpGizliSifreli, kasa.telefon, kasa.sifreTuzu);
  if (await totpDogrula(gizli, kod)) return { basarili: true, otpAtlandi: false };
  if (Array.isArray(kasa.kurtarmaKodlariHash)) {
    const kh = await sha256Hex(kod.trim().toUpperCase());
    const idx = kasa.kurtarmaKodlariHash.indexOf(kh);
    if (idx !== -1) {
      const kalanlar = [...kasa.kurtarmaKodlariHash];
      kalanlar.splice(idx, 1);
      await mariaDbBelgeKaydet(
        KASA_KOLEKSIYON,
        KASA_BELGE_ID,
        {
          kurtarmaKodlariHash: kalanlar,
          guncellemeTarihi: new Date().toISOString(),
        },
        true
      ).catch(() => {});
      return { basarili: true, otpAtlandi: false };
    }
  }
  return { basarili: false, hata: 'OTP veya kurtarma kodu hatalı.' };
}

export async function kasaTotpAyarGuncelle(param: {
  eylem?: 'kapat';
  kritikIslemOtpZorunlu?: boolean;
  kod?: string;
}) {
  const kasa = await kasaOku();
  if (!kasa) return { basarili: false, hata: 'Yönetici kasası bulunamadı.' };
  const gizli = await v2Coz(kasa.totpGizliSifreli, kasa.telefon, kasa.sifreTuzu);

  if (param.eylem === 'kapat') {
    const dogru = (await totpDogrula(gizli, param.kod || '')) ||
      (await kasaKritikOtpDogrula(param.kod || '')).basarili;
    if (!dogru) return { basarili: false, hata: 'OTP korumasını kapatmak için geçerli kod giriniz.' };
    const kayitOk = await mariaDbBelgeKaydet(
      KASA_KOLEKSIYON,
      KASA_BELGE_ID,
      {
        totpAktifMi: false,
        totpGizliSifreli: '',
        bekleyenTotpSifreli: '',
        kritikIslemOtpZorunlu: false,
        kurtarmaKodlariHash: [],
        guncellemeTarihi: new Date().toISOString(),
      },
      true
    );
    if (!kayitOk) return { basarili: false, hata: 'OTP ayarı güncellenemedi.' };
    return { basarili: true, totpAktifMi: false, kritikIslemOtpZorunlu: false };
  }

  if (typeof param.kritikIslemOtpZorunlu === 'boolean' && kasa.totpAktifMi) {
    if (!param.kritikIslemOtpZorunlu) {
      const dogru = (await totpDogrula(gizli, param.kod || '')) ||
        (await kasaKritikOtpDogrula(param.kod || '')).basarili;
      if (!dogru) return { basarili: false, hata: 'Kritik işlem OTP kilidini kapatmak için geçerli kod giriniz.' };
    }
    const kayitOk = await mariaDbBelgeKaydet(
      KASA_KOLEKSIYON,
      KASA_BELGE_ID,
      {
        kritikIslemOtpZorunlu: param.kritikIslemOtpZorunlu,
        guncellemeTarihi: new Date().toISOString(),
      },
      true
    );
    if (!kayitOk) return { basarili: false, hata: 'OTP ayarı güncellenemedi.' };
    return { basarili: true, totpAktifMi: kasa.totpAktifMi, kritikIslemOtpZorunlu: param.kritikIslemOtpZorunlu };
  }
  return { basarili: false, hata: 'Geçersiz güvenlik ayarı isteği.' };
}
