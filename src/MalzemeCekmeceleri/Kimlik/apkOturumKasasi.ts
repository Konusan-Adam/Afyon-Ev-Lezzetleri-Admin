const DB_ADI = 'afyon_apk_oturum_kasasi_v1';
const DEPO_ADI = 'oturum_kaydi';
const KAYIT_ANAHTARI = 'aktif_yonetici';
const OTURUM_SURESI_MS = 30 * 24 * 60 * 60 * 1000;

interface ApkOturumPaketi {
  telefon: string;
  sifreDamgasi: string;
  sonGecerlilik: number;
  imza: string;
  anahtar: CryptoKey;
}

function dbAc(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB kullanılamıyor'));
      return;
    }
    const istek = window.indexedDB.open(DB_ADI, 1);
    istek.onupgradeneeded = () => {
      const db = istek.result;
      if (!db.objectStoreNames.contains(DEPO_ADI)) {
        db.createObjectStore(DEPO_ADI);
      }
    };
    istek.onsuccess = () => resolve(istek.result);
    istek.onerror = () => reject(istek.error || new Error('IndexedDB açılamadı'));
  });
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBuffer(hex: string): ArrayBuffer {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out.buffer;
}

export async function tuzDamgasiUret(sifreTuzu: string): Promise<string> {
  const veri = new TextEncoder().encode(`afyon_tuz:${sifreTuzu}`);
  const ozet = await window.crypto.subtle.digest('SHA-256', veri);
  return bytesToHex(new Uint8Array(ozet));
}

export async function apkYerelOturumuKaydet(telefon: string, sifreTuzu: string): Promise<void> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) return;
  try {
    const anahtar = await window.crypto.subtle.generateKey(
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify']
    );
    const sonGecerlilik = Date.now() + OTURUM_SURESI_MS;
    const sifreDamgasi = await tuzDamgasiUret(sifreTuzu);
    const yuk = new TextEncoder().encode(`${telefon}|${sifreDamgasi}|${sonGecerlilik}`);
    const imza = bytesToHex(new Uint8Array(await window.crypto.subtle.sign('HMAC', anahtar, yuk)));

    const paket: ApkOturumPaketi = { telefon, sifreDamgasi, sonGecerlilik, imza, anahtar };
    const db = await dbAc();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DEPO_ADI, 'readwrite');
      tx.objectStore(DEPO_ADI).put(paket, KAYIT_ANAHTARI);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Sessizce gec
  }
}

export async function apkYerelOturumuDogrula(): Promise<{
  gecerli: boolean;
  telefon?: string;
  sifreDamgasi?: string;
}> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) return { gecerli: false };
  try {
    const db = await dbAc();
    const paket = await new Promise<ApkOturumPaketi | undefined>((resolve, reject) => {
      const tx = db.transaction(DEPO_ADI, 'readonly');
      const istek = tx.objectStore(DEPO_ADI).get(KAYIT_ANAHTARI);
      istek.onsuccess = () => resolve(istek.result as ApkOturumPaketi | undefined);
      istek.onerror = () => reject(istek.error);
    });
    db.close();

    if (!paket || !paket.anahtar || Date.now() > Number(paket.sonGecerlilik || 0)) {
      return { gecerli: false };
    }
    const yuk = new TextEncoder().encode(`${paket.telefon}|${paket.sifreDamgasi}|${paket.sonGecerlilik}`);
    const gecerli = await window.crypto.subtle.verify(
      'HMAC',
      paket.anahtar,
      hexToBuffer(paket.imza),
      yuk
    );
    if (!gecerli) return { gecerli: false };
    return { gecerli: true, telefon: paket.telefon, sifreDamgasi: paket.sifreDamgasi };
  } catch {
    return { gecerli: false };
  }
}

export async function apkYerelOturumuTemizle(): Promise<void> {
  try {
    const db = await dbAc();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(DEPO_ADI, 'readwrite');
      tx.objectStore(DEPO_ADI).delete(KAYIT_ANAHTARI);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // Sessizce gec
  }
}
