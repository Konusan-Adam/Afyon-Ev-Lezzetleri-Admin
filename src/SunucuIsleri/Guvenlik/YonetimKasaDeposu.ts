import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { kurtarmaKoduOzetle, kurtarmaKodlariUret } from './TotpDogrulamaYardimcisi';
import { sunucuOturumAnahtariAl } from './YonetimOturumDogrulayici';

const KASA_DIZINI = path.resolve('.guvenlik');
const KASA_DOSYA_YOLU = path.join(KASA_DIZINI, 'yonetim_kasasi.json');
const PBKDF2_TUR = 150_000;

export interface KasaVerisi {
  id?: string;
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

interface FirebaseConfigDosyasi {
  projectId?: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
}

let bellekKasasi: KasaVerisi | null = null;
let firebaseAyarOnbellegi: FirebaseConfigDosyasi | null = null;

function firebaseAyariniOku(): FirebaseConfigDosyasi {
  if (firebaseAyarOnbellegi) return firebaseAyarOnbellegi;
  try {
    const dosya = path.resolve('firebase-applet-config.json');
    if (fs.existsSync(dosya)) {
      firebaseAyarOnbellegi = JSON.parse(fs.readFileSync(dosya, 'utf8')) as FirebaseConfigDosyasi;
      return firebaseAyarOnbellegi;
    }
  } catch {
    // Sessizce gec
  }
  return {};
}

function firestoreKasaUrlAl(): string | null {
  const cfg = firebaseAyariniOku();
  if (!cfg.projectId || !cfg.apiKey) return null;
  const dbId = cfg.firestoreDatabaseId || '(default)';
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(dbId)}/documents/yonetim_guvenlik_kasasi/super_admin?key=${encodeURIComponent(cfg.apiKey)}`;
}

function firestoreAlanCoz(alan: any): any {
  if (!alan || typeof alan !== 'object') return undefined;
  if ('stringValue' in alan) return alan.stringValue;
  if ('booleanValue' in alan) return Boolean(alan.booleanValue);
  if ('integerValue' in alan) return Number(alan.integerValue);
  if ('doubleValue' in alan) return Number(alan.doubleValue);
  if ('arrayValue' in alan) {
    const values = Array.isArray(alan.arrayValue?.values) ? alan.arrayValue.values : [];
    return values.map(firestoreAlanCoz).filter((v: any) => v !== undefined);
  }
  return undefined;
}

function firestoreAlanKodla(deger: any): any {
  if (typeof deger === 'boolean') return { booleanValue: deger };
  if (typeof deger === 'number') return { doubleValue: deger };
  if (Array.isArray(deger)) {
    return { arrayValue: { values: deger.map((v) => firestoreAlanKodla(v)) } };
  }
  return { stringValue: String(deger ?? '') };
}

export async function firestoreKasasiniYukle(): Promise<KasaVerisi | null> {
  const url = firestoreKasaUrlAl();
  if (!url) return null;
  try {
    const yanit = await fetch(url, { method: 'GET' });
    if (!yanit.ok) return null;
    const json = (await yanit.json()) as { fields?: Record<string, any> };
    if (!json?.fields) return null;

    const f = json.fields;
    const telefon = telefonuStandartlastir(firestoreAlanCoz(f.telefon) || '');
    const sifreTuzu = String(firestoreAlanCoz(f.sifreTuzu) || '');
    const sifreOzeti = String(firestoreAlanCoz(f.sifreOzeti) || '');
    if (!telefon || !sifreTuzu || !sifreOzeti) return null;

    const yuklenen: KasaVerisi = {
      id: 'super_admin',
      telefon,
      sifreTuzu,
      sifreOzeti,
      totpAktifMi: Boolean(firestoreAlanCoz(f.totpAktifMi)),
      totpGizliSifreli: firestoreAlanCoz(f.totpGizliSifreli) || undefined,
      bekleyenTotpSifreli: firestoreAlanCoz(f.bekleyenTotpSifreli) || undefined,
      kritikIslemOtpZorunlu: Boolean(firestoreAlanCoz(f.kritikIslemOtpZorunlu)),
      kurtarmaKodlariHash: Array.isArray(firestoreAlanCoz(f.kurtarmaKodlariHash))
        ? firestoreAlanCoz(f.kurtarmaKodlariHash)
        : [],
      guncellemeTarihi: String(firestoreAlanCoz(f.guncellemeTarihi) || new Date().toISOString()),
    };
    kasayiYerelKaydet(yuklenen);
    return yuklenen;
  } catch {
    return null;
  }
}

export async function firestoreKasasiniKaydet(veri: KasaVerisi): Promise<void> {
  const url = firestoreKasaUrlAl();
  if (!url) return;
  try {
    const alanlar: Record<string, any> = {
      id: firestoreAlanKodla('super_admin'),
      telefon: firestoreAlanKodla(veri.telefon),
      sifreTuzu: firestoreAlanKodla(veri.sifreTuzu),
      sifreOzeti: firestoreAlanKodla(veri.sifreOzeti),
      totpAktifMi: firestoreAlanKodla(Boolean(veri.totpAktifMi)),
      kritikIslemOtpZorunlu: firestoreAlanKodla(Boolean(veri.kritikIslemOtpZorunlu)),
      kurtarmaKodlariHash: firestoreAlanKodla(veri.kurtarmaKodlariHash || []),
      guncellemeTarihi: firestoreAlanKodla(veri.guncellemeTarihi || new Date().toISOString()),
    };
    if (veri.totpGizliSifreli) {
      alanlar.totpGizliSifreli = firestoreAlanKodla(veri.totpGizliSifreli);
    }
    if (veri.bekleyenTotpSifreli) {
      alanlar.bekleyenTotpSifreli = firestoreAlanKodla(veri.bekleyenTotpSifreli);
    }

    await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: alanlar }),
    });
  } catch {
    // Firestore esitleme basarisiz olsa bile yerel kasa korunur
  }
}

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

export function sifreOzetle(sifre: string, tuz?: string): { tuz: string; ozet: string } {
  const aktifTuz = tuz || crypto.randomBytes(16).toString('hex');
  const ozetHex = crypto.pbkdf2Sync(sifre, aktifTuz, PBKDF2_TUR, 32, 'sha256').toString('hex');
  return { tuz: aktifTuz, ozet: `pbkdf2_sha256$${PBKDF2_TUR}$${ozetHex}` };
}

export function sifreOzetDogrula(sifre: string, tuz: string, beklenenOzet: string): boolean {
  if (!sifre || !tuz || !beklenenOzet) return false;
  if (beklenenOzet.startsWith('pbkdf2_sha256$')) {
    const parcalar = beklenenOzet.split('$');
    const tur = Number(parcalar[1] || PBKDF2_TUR);
    const hedefHex = parcalar[2] || '';
    if (!hedefHex) return false;
    const hesaplanan = crypto.pbkdf2Sync(sifre, tuz, tur, 32, 'sha256').toString('hex');
    const a = Buffer.from(hesaplanan, 'hex');
    const b = Buffer.from(hedefHex, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const hesaplanan = crypto.scryptSync(sifre, tuz, 64).toString('hex');
  const a = Buffer.from(hesaplanan, 'hex');
  const b = Buffer.from(beklenenOzet, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function aesAnahtariTuret(): Buffer {
  const kaynak = sunucuOturumAnahtariAl();
  return crypto.createHash('sha256').update(kaynak).digest();
}

function v2PaylasilanAnahtar(kasa: Pick<KasaVerisi, 'telefon' | 'sifreTuzu'>): Buffer {
  const cfg = firebaseAyariniOku();
  const tohum = `${cfg.projectId || 'afyon'}:${kasa.telefon}:${kasa.sifreTuzu}`;
  return crypto.createHash('sha256').update(tohum, 'utf8').digest();
}

export function gizliMetniSifrele(duzMetin: string, kasa?: Pick<KasaVerisi, 'telefon' | 'sifreTuzu'>): string {
  const iv = crypto.randomBytes(12);
  if (kasa?.telefon && kasa?.sifreTuzu) {
    const sifreleyici = crypto.createCipheriv('aes-256-gcm', v2PaylasilanAnahtar(kasa), iv);
    const sifreli = Buffer.concat([sifreleyici.update(duzMetin, 'utf8'), sifreleyici.final()]);
    const etiket = sifreleyici.getAuthTag();
    return `v2:${iv.toString('base64url')}.${etiket.toString('base64url')}.${sifreli.toString('base64url')}`;
  }
  const sifreleyici = crypto.createCipheriv('aes-256-gcm', aesAnahtariTuret(), iv);
  const sifreli = Buffer.concat([sifreleyici.update(duzMetin, 'utf8'), sifreleyici.final()]);
  const etiket = sifreleyici.getAuthTag();
  return `${iv.toString('base64url')}.${etiket.toString('base64url')}.${sifreli.toString('base64url')}`;
}

export function gizliMetniCoz(sifreliPaket?: string, kasa?: Pick<KasaVerisi, 'telefon' | 'sifreTuzu'>): string {
  if (!sifreliPaket) return '';
  const v2Mi = sifreliPaket.startsWith('v2:');
  const govde = v2Mi ? sifreliPaket.slice(3) : sifreliPaket;
  const parcalar = govde.split('.');
  if (parcalar.length !== 3) return '';
  try {
    const iv = Buffer.from(parcalar[0], 'base64url');
    const etiket = Buffer.from(parcalar[1], 'base64url');
    const veri = Buffer.from(parcalar[2], 'base64url');
    const anahtar = v2Mi && kasa?.telefon && kasa?.sifreTuzu
      ? v2PaylasilanAnahtar(kasa)
      : aesAnahtariTuret();
    const cozucu = crypto.createDecipheriv('aes-256-gcm', anahtar, iv);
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

function kasayiYerelKaydet(veri: KasaVerisi): void {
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

export function kasayiKaydet(veri: KasaVerisi): void {
  kasayiYerelKaydet(veri);
  void firestoreKasasiniKaydet(veri);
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

export async function aktifYonetimKasasiniEsitle(): Promise<KasaVerisi | null> {
  const remote = await firestoreKasasiniYukle();
  if (remote) return remote;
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
    id: 'super_admin',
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
        const baslangicKasa = ilkKurulumYap(envBilgi.telefon, envBilgi.sifre);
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
  let yeniTotpSifreli = kasa.totpGizliSifreli;
  if (kasa.totpAktifMi && kasa.totpGizliSifreli) {
    const cozulmus = gizliMetniCoz(kasa.totpGizliSifreli, kasa);
    if (cozulmus) {
      yeniTotpSifreli = gizliMetniSifrele(cozulmus, { telefon: kasa.telefon, sifreTuzu: tuz });
    }
  }
  const guncel: KasaVerisi = {
    ...kasa,
    sifreTuzu: tuz,
    sifreOzeti: ozet,
    totpGizliSifreli: yeniTotpSifreli,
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
