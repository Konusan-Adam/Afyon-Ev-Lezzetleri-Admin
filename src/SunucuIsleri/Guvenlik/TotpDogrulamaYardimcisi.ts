import crypto from 'node:crypto';

const BASE32_ALFABE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32AnahtarUret(baytUzunlugu = 20): string {
  const tampon = crypto.randomBytes(baytUzunlugu);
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
  if (bitler > 0) {
    cikti += BASE32_ALFABE[(deger << (5 - bitler)) & 31];
  }
  return cikti;
}

function base32Coz(metin: string): Buffer {
  const temiz = metin.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bitler = 0;
  let deger = 0;
  const baytlar: number[] = [];

  for (const karakter of temiz) {
    const indeks = BASE32_ALFABE.indexOf(karakter);
    if (indeks === -1) continue;
    deger = (deger << 5) | indeks;
    bitler += 5;
    if (bitler >= 8) {
      baytlar.push((deger >>> (bitler - 8)) & 0xff);
      bitler -= 8;
    }
  }
  return Buffer.from(baytlar);
}

export function totpKoduUret(gizliAnahtar: string, sayac: number): string {
  const anahtarTampon = base32Coz(gizliAnahtar);
  const sayacTampon = Buffer.alloc(8);
  const yuksek = Math.floor(sayac / 0x100000000);
  const dusuk = sayac >>> 0;
  sayacTampon.writeUInt32BE(yuksek, 0);
  sayacTampon.writeUInt32BE(dusuk, 4);

  const ozet = crypto.createHmac('sha1', anahtarTampon).update(sayacTampon).digest();
  const ofset = ozet[ozet.length - 1] & 0x0f;
  const ikili =
    ((ozet[ofset] & 0x7f) << 24) |
    ((ozet[ofset + 1] & 0xff) << 16) |
    ((ozet[ofset + 2] & 0xff) << 8) |
    (ozet[ofset + 3] & 0xff);

  return String(ikili % 1_000_000).padStart(6, '0');
}

export function totpKoduDogrula(gizliAnahtar: string, girilenKod: string, toleransAdim = 1): boolean {
  const temizKod = String(girilenKod || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(temizKod) || !gizliAnahtar) return false;

  const guncelAdim = Math.floor(Date.now() / 1000 / 30);
  const girilenTampon = Buffer.from(temizKod, 'utf8');

  for (let sapma = -toleransAdim; sapma <= toleransAdim; sapma++) {
    const beklenen = totpKoduUret(gizliAnahtar, guncelAdim + sapma);
    const beklenenTampon = Buffer.from(beklenen, 'utf8');
    if (
      girilenTampon.length === beklenenTampon.length &&
      crypto.timingSafeEqual(girilenTampon, beklenenTampon)
    ) {
      return true;
    }
  }
  return false;
}

export function otpauthUriOlustur(hesapEtiketi: string, gizliAnahtar: string): string {
  const saglayici = 'AfyonEvLezzetleri';
  const etiket = encodeURIComponent(`${saglayici}:${hesapEtiketi}`);
  const params = new URLSearchParams({
    secret: gizliAnahtar,
    issuer: saglayici,
    algorithm: 'SHA1',
    digits: '6',
    period: '30',
  });
  return `otpauth://totp/${etiket}?${params.toString()}`;
}

export function kurtarmaKodlariUret(adet = 6): string[] {
  const kodlar: string[] = [];
  for (let i = 0; i < adet; i++) {
    const parca1 = crypto.randomBytes(2).toString('hex').toUpperCase();
    const parca2 = crypto.randomBytes(2).toString('hex').toUpperCase();
    kodlar.push(`AFY-${parca1}-${parca2}`);
  }
  return kodlar;
}

export function kurtarmaKoduOzetle(kod: string): string {
  const normalize = String(kod || '').trim().toUpperCase();
  return crypto.createHash('sha256').update(normalize, 'utf8').digest('hex');
}
