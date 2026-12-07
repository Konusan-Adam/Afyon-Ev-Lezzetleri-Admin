import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { kurtarmaKoduOzetle, kurtarmaKodlariUret } from './TotpDogrulamaYardimcisi';
import { sunucuOturumAnahtariAl } from './YonetimOturumDogrulayici';

const KASA_DIZINI = path.resolve('.guvenlik');
const KASA_DOSYA_YOLU = path.join(KASA_DIZINI, 'yonetim_kasasi.json');

export interface KasaVerisi {
  telefon: string;
  sifreTuzu: string;
  sifreOzeti: string;
  totpAktifMi: boolean;
  totpGizliSifreli?: string;
  bekleyenTotpSifreli?: string;
  kritikIslemOtpZorunlu: boolean;
  kurtarmaKodlariHash: string[];
  guncellemeTarihi: string;
}

let bellekKasasi: KasaVerisi | null = null;

export function telefonuStandartlastir(telefon: string): string {
  const rakam = String(telefon || '').replace(/\D/g, '');
  if (!rakam) return '';
  if (rakam.length === 10) return `0${rakam}`;
  if (rakam.length === 12 && rakam.startsWith('90')) return `0${rakam.slice(2)}`;
  return rakam;
}

export function telefonuMaskele(telefon: string): string {
  const temiz = telefonuStandartlastir(telefon);
  if (temiz.length < 7) return '***';
  return `${temiz.slice(0, 4)} *** ${temiz.slice(-2)}`;
}

function sifreOzetle(sifre: string, tuz?: string): { tuz: string; ozet: string } {
  const aktifTuz = tuz || crypto.randomBytes(16).toString('hex');
  const ozet = crypto.scryptSync(sifre, aktifTuz, 64).toString('hex');
  return { tuz: aktifTuz, ozet };
}

export function sifreOzetDogrula(sifre: string, tuz: string, beklenenOzet: string): boolean {
  if (!sifre || !tuz || !beklenenOzet) return false;
  const hesaplanan = crypto.scryptSync(sifre, tuz, 64).toString('hex');
  const a = Buffer.from(hesaplanan, 'hex');
  const b = Buffer.from(beklenenOzet, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function aesAnahtariTuret(): Buffer {
  const kaynak = sunucuOturumAnahtariAl();
  return crypto.createHash('sha256').update(kaynak).digest();
}

export function gizliMetniSifrele(duzMetin: string): string {
  const iv = crypto.randomBytes(12);
  const sifreleyici = crypto.createCipheriv('aes-256-gcm', aesAnahtariTuret(), iv);
  const sifreli = Buffer.concat([sifreleyici.update(duzMetin, 'utf8'), sifreleyici.final()]);
  const etiket = sifreleyici.getAuthTag();
  return `${iv.toString('base64url')}.${etiket.toString('base64url')}.${sifreli.toString('base64url')}`;
}

export function gizliMetniCoz(sifreliPaket?: string): string {
  if (!sifreliPaket) return '';
  const parcalar = sifreliPaket.split('.');
  if (parcalar.length !== 3) return '';
  try {
    const iv = Buffer.from(parcalar[0], 'base64url');
    const etiket = Buffer.from(parcalar[1], 'base64url');
    const veri = Buffer.from(parcalar[2], 'base64url');
    const cozucu = crypto.createDecipheriv('aes-256-gcm', aesAnahtariTuret(), iv);
    cozucu.setAuthTag(etiket);
    return Buffer.concat([cozucu.update(veri), cozucu.final()]).toString('utf8');
  } catch {
    return '';
  }
}

function kasayiDisktenYukle(): KasaVerisi | null {
  if (bellekKasasi) return bellekKasasi;
  try {
    if (fs.existsSync(KASA_DOSYA_YOLU)) {
      const ham = fs.readFileSync(KASA_DOSYA_YOLU, 'utf8');
      const ayrilmis = JSON.parse(ham) as KasaVerisi;
      if (ayrilmis?.telefon && ayrilmis?.sifreOzeti) {
        bellekKasasi = ayrilmis;
        return ayrilmis;
      }
    }
  } catch {
    // Disk okunamazsa bellek durumuna devam et
  }
  return null;
}

export function kasayiKaydet(veri: KasaVerisi): void {
  bellekKasasi = veri;
  try {
    if (!fs.existsSync(KASA_DIZINI)) {
      fs.mkdirSync(KASA_DIZINI, { recursive: true, mode: 0o700 });
    }
    fs.writeFileSync(KASA_DOSYA_YOLU, JSON.stringify(veri, null, 2), { encoding: 'utf8', mode: 0o600 });
  } catch {
    // Salt-okunur dosya sistemlerinde bellekte tutulur
  }
}

export function envYonetimBilgisiAl(): { telefon: string; sifre: string } | null {
  const sifre = (process.env.YONETIM_BASLANGIC_SIFRESI || '').trim();
  const telefon = telefonuStandartlastir(process.env.YONETIM_TELEFON || '');
  if (!sifre || !telefon) return null;
  return { telefon, sifre };
}

export function aktifYonetimKasasiniGetir(): KasaVerisi | null {
  return kasayiDisktenYukle();
}

export function ilkKurulumGerekliMi(): boolean {
  const kasa = aktifYonetimKasasiniGetir();
  if (kasa) return false;
  return envYonetimBilgisiAl() === null;
}

export function ilkKurulumYap(telefon: string, sifre: string): KasaVerisi {
  const temizTel = telefonuStandartlastir(telefon);
  const { tuz, ozet } = sifreOzetle(sifre);
  const yeniKasa: KasaVerisi = {
    telefon: temizTel,
    sifreTuzu: tuz,
    sifreOzeti: ozet,
    totpAktifMi: false,
    kritikIslemOtpZorunlu: false,
    kurtarmaKodlariHash: [],
    guncellemeTarihi: new Date().toISOString(),
  };
  kasayiKaydet(yeniKasa);
  return yeniKasa;
}

export function sifreKarsilastir(telefon: string, girilenSifre: string): {
  eslesti: boolean;
  kasa: KasaVerisi | null;
} {
  const temizTel = telefonuStandartlastir(telefon);
  const envBilgi = envYonetimBilgisiAl();
  const kasa = aktifYonetimKasasiniGetir();

  if (envBilgi && envBilgi.telefon === temizTel) {
    const a = Buffer.from(envBilgi.sifre, 'utf8');
    const b = Buffer.from(girilenSifre, 'utf8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      if (!kasa) {
        const { tuz, ozet } = sifreOzetle(envBilgi.sifre);
        const baslangicKasa: KasaVerisi = {
          telefon: envBilgi.telefon,
          sifreTuzu: tuz,
          sifreOzeti: ozet,
          totpAktifMi: false,
          kritikIslemOtpZorunlu: false,
          kurtarmaKodlariHash: [],
          guncellemeTarihi: new Date().toISOString(),
        };
        kasayiKaydet(baslangicKasa);
        return { eslesti: true, kasa: baslangicKasa };
      }
      return { eslesti: true, kasa };
    }
  }

  if (kasa && kasa.telefon === temizTel) {
    return {
      eslesti: sifreOzetDogrula(girilenSifre, kasa.sifreTuzu, kasa.sifreOzeti),
      kasa,
    };
  }

  return { eslesti: false, kasa: kasa || null };
}

export function kasadakiSifreyiGuncelle(kasa: KasaVerisi, yeniSifre: string): KasaVerisi {
  const { tuz, ozet } = sifreOzetle(yeniSifre);
  const guncel: KasaVerisi = {
    ...kasa,
    sifreTuzu: tuz,
    sifreOzeti: ozet,
    guncellemeTarihi: new Date().toISOString(),
  };
  kasayiKaydet(guncel);
  return guncel;
}

export function kurtarmaKodunuTuket(kasa: KasaVerisi, kod: string): boolean {
  const ozet = kurtarmaKoduOzetle(kod);
  const indeks = (kasa.kurtarmaKodlariHash || []).indexOf(ozet);
  if (indeks === -1) return false;
  const guncelKodlar = [...kasa.kurtarmaKodlariHash];
  guncelKodlar.splice(indeks, 1);
  kasayiKaydet({
    ...kasa,
    kurtarmaKodlariHash: guncelKodlar,
    guncellemeTarihi: new Date().toISOString(),
  });
  return true;
}

export function yeniKurtarmaKodlariAta(kasa: KasaVerisi): { kasa: KasaVerisi; duzKodlar: string[] } {
  const duzKodlar = kurtarmaKodlariUret(6);
  const guncel: KasaVerisi = {
    ...kasa,
    kurtarmaKodlariHash: duzKodlar.map(kurtarmaKoduOzetle),
    guncellemeTarihi: new Date().toISOString(),
  };
  kasayiKaydet(guncel);
  return { kasa: guncel, duzKodlar };
}
