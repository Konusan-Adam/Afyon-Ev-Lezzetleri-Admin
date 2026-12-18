import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';

const GUVENLIK_DIZINI = path.resolve('.guvenlik');
const OTURUM_ANAHTAR_DOSYASI = path.join(GUVENLIK_DIZINI, 'oturum_anahtari.key');
let bellekOturumAnahtari: string | null = null;

export interface YonetimOturumBilgisi {
  telefon: string;
  rol: 'super_admin';
  totpDogrulandiMi: boolean;
  olusturmaZamani: number;
  sonGecerlilik: number;
}

export function sunucuOturumAnahtariAl(): string {
  const envAnahtar = (
    process.env.YONETIM_OTURUM_ANAHTARI ||
    process.env.ZAMAN_DAMGASI_GIZLI_ANAHTARI ||
    ''
  ).trim();
  if (envAnahtar) return envAnahtar;
  if (bellekOturumAnahtari) return bellekOturumAnahtari;

  try {
    if (fs.existsSync(OTURUM_ANAHTAR_DOSYASI)) {
      const okunan = fs.readFileSync(OTURUM_ANAHTAR_DOSYASI, 'utf8').trim();
      if (okunan.length >= 32) {
        bellekOturumAnahtari = okunan;
        return bellekOturumAnahtari;
      }
    }
    fs.mkdirSync(GUVENLIK_DIZINI, { recursive: true, mode: 0o700 });
    const yeni = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(OTURUM_ANAHTAR_DOSYASI, yeni, { mode: 0o600 });
    bellekOturumAnahtari = yeni;
    return bellekOturumAnahtari;
  } catch {
    bellekOturumAnahtari = crypto.randomBytes(32).toString('hex');
    return bellekOturumAnahtari;
  }
}

export const YONETIM_OTURUM_SURESI_MS = 30 * 24 * 60 * 60 * 1000;
export const YONETIM_OTURUM_CEREZ_ADI = 'afyon_yonetim_oturum';

export function yonetimJetonuOlustur(
  bilgi: Omit<YonetimOturumBilgisi, 'olusturmaZamani' | 'sonGecerlilik'>,
  gecerlilikMs = YONETIM_OTURUM_SURESI_MS
): string {
  const simdi = Date.now();
  const yuk: YonetimOturumBilgisi = {
    ...bilgi,
    olusturmaZamani: simdi,
    sonGecerlilik: simdi + gecerlilikMs,
  };
  const veriB64 = Buffer.from(JSON.stringify(yuk), 'utf8').toString('base64url');
  const imza = crypto
    .createHmac('sha256', sunucuOturumAnahtariAl())
    .update(veriB64, 'utf8')
    .digest('base64url');
  return `${veriB64}.${imza}`;
}

export function yonetimJetonuDogrula(jeton?: string | null): YonetimOturumBilgisi | null {
  if (!jeton || typeof jeton !== 'string') return null;
  const parcalar = jeton.trim().split('.');
  if (parcalar.length !== 2) return null;

  const [veriB64, gelenImza] = parcalar;
  if (!veriB64 || !gelenImza) return null;

  const beklenenImza = crypto
    .createHmac('sha256', sunucuOturumAnahtariAl())
    .update(veriB64, 'utf8')
    .digest('base64url');

  const a = Buffer.from(beklenenImza, 'utf8');
  const b = Buffer.from(gelenImza, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const cozulmus = JSON.parse(Buffer.from(veriB64, 'base64url').toString('utf8')) as YonetimOturumBilgisi;
    if (!cozulmus || cozulmus.rol !== 'super_admin' || Date.now() > Number(cozulmus.sonGecerlilik || 0)) {
      return null;
    }
    return cozulmus;
  } catch {
    return null;
  }
}

export function cerezlerdenDegerOku(req: Request, ad: string): string | null {
  const hamCerez = req.headers.cookie;
  if (typeof hamCerez !== 'string' || !hamCerez) return null;
  const parcalar = hamCerez.split(';');
  for (const parca of parcalar) {
    const esitIdx = parca.indexOf('=');
    if (esitIdx === -1) continue;
    const anahtar = parca.slice(0, esitIdx).trim();
    if (anahtar === ad) {
      const hamDeger = parca.slice(esitIdx + 1).trim();
      try {
        return decodeURIComponent(hamDeger);
      } catch {
        return hamDeger;
      }
    }
  }
  return null;
}

export function bearerJetonCikar(req: Request): string | null {
  const yetkiBasligi = req.headers.authorization;
  if (typeof yetkiBasligi === 'string' && yetkiBasligi.startsWith('Bearer ')) {
    return yetkiBasligi.slice(7).trim();
  }
  return null;
}

export function istekJetonunuCikar(req: Request): { jeton: string | null; kaynak: 'bearer' | 'cerez' | 'yok' } {
  const bearer = bearerJetonCikar(req);
  if (bearer) return { jeton: bearer, kaynak: 'bearer' };
  const cerez = cerezlerdenDegerOku(req, YONETIM_OTURUM_CEREZ_ADI);
  if (cerez) return { jeton: cerez, kaynak: 'cerez' };
  return { jeton: null, kaynak: 'yok' };
}

export function oturumCereziAyarla(res: Response, jeton: string): void {
  const maxAgeSn = Math.floor(YONETIM_OTURUM_SURESI_MS / 1000);
  const deger = encodeURIComponent(jeton);
  res.append(
    'Set-Cookie',
    `${YONETIM_OTURUM_CEREZ_ADI}=${deger}; Path=/; Max-Age=${maxAgeSn}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

export function oturumCereziTemizle(res: Response): void {
  res.append(
    'Set-Cookie',
    `${YONETIM_OTURUM_CEREZ_ADI}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

export function cookieCsrfKorumasiGecerliMi(req: Request): boolean {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return true;
  }
  const xRequestedWith = String(req.headers['x-requested-with'] || '').trim();
  if (xRequestedWith.toLowerCase() === 'xmlhttprequest') {
    return true;
  }
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  const hostHeader = typeof req.headers['x-forwarded-host'] === 'string'
    ? req.headers['x-forwarded-host']
    : req.headers.host;
  if (origin && hostHeader) {
    try {
      return new URL(origin).host === hostHeader;
    } catch {
      return false;
    }
  }
  return false;
}

export function yonetimYetkisiGerekli(req: Request, res: Response, next: NextFunction) {
  const { jeton, kaynak } = istekJetonunuCikar(req);
  if (kaynak === 'cerez' && !cookieCsrfKorumasiGecerliMi(req)) {
    return res.status(403).json({
      basarili: false,
      mesaj: 'Güvenlik doğrulaması başarısız (geçersiz istek kaynağı).',
    });
  }
  const oturum = yonetimJetonuDogrula(jeton);
  if (!oturum) {
    return res.status(401).json({
      basarili: false,
      mesaj: 'Yetkisiz işlem: Geçerli bir Süper Admin oturumu gereklidir.',
    });
  }
  (req as any).yonetimOturum = oturum;
  return next();
}

function ipOzelVeyaYerelMi(ip: string): boolean {
  const temiz = ip.replace(/^::ffff:/i, '').trim().toLowerCase();
  if (!temiz) return true;
  if (temiz === '::1' || temiz === '::' || temiz.startsWith('fe80:') || temiz.startsWith('fc') || temiz.startsWith('fd')) {
    return true;
  }

  const ipv4Mi = net.isIPv4(temiz);
  if (!ipv4Mi) return net.isIPv6(temiz) ? false : true;

  const oktetler = temiz.split('.').map(Number);
  if (oktetler.length !== 4 || oktetler.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = oktetler;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export async function guvenliHedefUrlDogrula(
  hamUrl: string,
  varsayilanIzinliler: string[] = ['yedek.pazarafyon.com.tr', 'api.afyonevlezzetleri.com.tr']
): Promise<{ gecerli: boolean; url?: URL; hata?: string }> {
  let urlNesnesi: URL;
  try {
    urlNesnesi = new URL(hamUrl);
  } catch {
    return { gecerli: false, hata: 'Geçersiz URL biçimi.' };
  }

  if (urlNesnesi.protocol !== 'https:') {
    return { gecerli: false, hata: 'Güvenlik gereği yalnızca HTTPS hedeflerine izin verilir.' };
  }
  if (urlNesnesi.username || urlNesnesi.password) {
    return { gecerli: false, hata: 'URL içinde kullanıcı adı veya şifre bulunamaz.' };
  }

  const alanAdi = urlNesnesi.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const harfiIpMi = net.isIP(alanAdi) !== 0;
  if (
    !alanAdi ||
    alanAdi === 'localhost' ||
    alanAdi.endsWith('.local') ||
    alanAdi.endsWith('.internal') ||
    (harfiIpMi && ipOzelVeyaYerelMi(alanAdi))
  ) {
    return { gecerli: false, hata: 'Yerel veya özel ağ adreslerine sunucu isteği atılamaz.' };
  }

  const envIzinli = (process.env.ARSIV_IZINLI_ALAN_ADLARI || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const izinliListe = Array.from(new Set([...varsayilanIzinliler.map((s) => s.toLowerCase()), ...envIzinli]));

  const alanAdinaIzinliMi = izinliListe.some((izinli) => alanAdi === izinli);
  if (!alanAdinaIzinliMi) {
    return {
      gecerli: false,
      hata: `Hedef alan adı (${alanAdi}) izinli arşiv sunucuları listesinde değil.`,
    };
  }

  try {
    const kayitlar = await dns.lookup(alanAdi, { all: true });
    if (!kayitlar.length || kayitlar.some((k) => ipOzelVeyaYerelMi(k.address))) {
      return { gecerli: false, hata: 'Hedef alan adı güvenli olmayan bir IP adresine çözümlendi.' };
    }
  } catch {
    return { gecerli: false, hata: 'Hedef sunucu alan adı DNS üzerinden doğrulanamadı.' };
  }

  return { gecerli: true, url: urlNesnesi };
}
