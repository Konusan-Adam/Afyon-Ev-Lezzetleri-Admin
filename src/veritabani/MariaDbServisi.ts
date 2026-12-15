import { MARIADB_API_URL, canliYoklamaKoleksiyonuMu } from './HibritDagitimKurali';

export interface MariaDbKoleksiyonSonucu<T> {
  veriler: T[];
  hataOlustu: boolean;
}

export interface MariaDbBelgeSonucu<T> {
  veri: T | null;
  baglantiHatasi: boolean;
}

export interface MariaDbSaglikSonucu {
  basarili: boolean;
  mesaj: string;
  koleksiyonlar: string[];
}

export type MariaDbSorguParametresi =
  | { koleksiyon: string; alan: string; deger: unknown; maks?: number }
  | { koleksiyon: string; alan: string; degerler: unknown[]; maks?: number }
  | { koleksiyon: string; belge_idleri: string[]; maks?: number };

export interface SubeStokKalem {
  urunId: string;
  adet: number;
}

function tanimsizAlanlariTemizle(obj: any): any {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return obj.toISOString();
  if (Array.isArray(obj)) return obj.map(tanimsizAlanlariTemizle);
  const sonuc: Record<string, unknown> = {};
  for (const anahtar of Object.keys(obj)) {
    const deger = obj[anahtar];
    if (deger !== undefined) {
      sonuc[anahtar] = tanimsizAlanlariTemizle(deger);
    }
  }
  return sonuc;
}

async function guvenliJsonOku(yanit: Response): Promise<Record<string, any> | null> {
  try {
    return (await yanit.json()) as Record<string, any>;
  } catch {
    return null;
  }
}

const PHP_API_GIZLI_ANAHTARI = 
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_PHP_API_GIZLI_ANAHTARI) ||
  '5v2rJMA9-afyonevlezzetleri-5v2rJMA9';

async function mariaDbPost(islem: string, govde: Record<string, unknown>): Promise<Record<string, any> | null> {
  try {
    const yanit = await fetch(`${MARIADB_API_URL}?islem=${encodeURIComponent(islem)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': PHP_API_GIZLI_ANAHTARI,
      },
      body: JSON.stringify(tanimsizAlanlariTemizle(govde)),
    });
    const json = await guvenliJsonOku(yanit);
    if (!yanit.ok) {
      return json || { durum: 'hata', mesaj: `HTTP ${yanit.status}` };
    }
    return json;
  } catch (hata) {
    console.warn(`MariaDB ${islem} post bağlantı uyarısı:`, hata);
    return { durum: 'hata', mesaj: 'Sunucu bağlantı hatası' };
  }
}

export async function mariaDbSaglikKontrol(): Promise<MariaDbSaglikSonucu> {
  try {
    const yanit = await fetch(`${MARIADB_API_URL}?islem=saglik`, {
      method: 'GET',
      headers: {
        'X-Api-Key': PHP_API_GIZLI_ANAHTARI,
      },
      cache: 'no-store',
    });
    const json = await guvenliJsonOku(yanit);
    if (yanit.ok && json?.durum === 'basarili') {
      return {
        basarili: true,
        mesaj: String(json.mesaj || 'MariaDB API aktif'),
        koleksiyonlar: Array.isArray(json.koleksiyonlar) ? json.koleksiyonlar : [],
      };
    }
    return {
      basarili: false,
      mesaj: String(json?.mesaj || `HTTP ${yanit.status}`),
      koleksiyonlar: [],
    };
  } catch (hata: any) {
    return {
      basarili: false,
      mesaj: hata?.message || 'MariaDB sunucusuna erişilemedi',
      koleksiyonlar: [],
    };
  }
}

export async function mariaDbKoleksiyonGetirDetayli<T>(
  koleksiyon: string,
  maks = 1000
): Promise<MariaDbKoleksiyonSonucu<T>> {
  try {
    const url = `${MARIADB_API_URL}?islem=koleksiyon_getir&koleksiyon=${encodeURIComponent(koleksiyon)}&maks=${encodeURIComponent(String(maks))}`;
    const yanit = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Api-Key': PHP_API_GIZLI_ANAHTARI,
      },
      cache: 'no-store',
    });
    const json = await guvenliJsonOku(yanit);
    if (yanit.ok && json?.durum === 'basarili' && Array.isArray(json.veriler)) {
      return { veriler: json.veriler as T[], hataOlustu: false };
    }
    return { veriler: [], hataOlustu: true };
  } catch (hata) {
    console.warn(`MariaDB ${koleksiyon} okuma hatası:`, hata);
    return { veriler: [], hataOlustu: true };
  }
}

export async function mariaDbKoleksiyonGetir<T>(koleksiyon: string, maks = 1000): Promise<T[]> {
  const sonuc = await mariaDbKoleksiyonGetirDetayli<T>(koleksiyon, maks);
  return sonuc.veriler;
}

export async function mariaDbBelgeGetirDetayli<T>(
  koleksiyon: string,
  belgeId: string
): Promise<MariaDbBelgeSonucu<T>> {
  try {
    const url = `${MARIADB_API_URL}?islem=belge_getir&koleksiyon=${encodeURIComponent(koleksiyon)}&belge_id=${encodeURIComponent(belgeId)}`;
    const yanit = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Api-Key': PHP_API_GIZLI_ANAHTARI,
      },
      cache: 'no-store',
    });
    const json = await guvenliJsonOku(yanit);
    if (yanit.ok && json?.durum === 'basarili') {
      return { veri: (json.veri as T | null) ?? null, baglantiHatasi: false };
    }
    return { veri: null, baglantiHatasi: true };
  } catch (hata) {
    console.warn(`MariaDB ${koleksiyon}/${belgeId} belge okuma hatası:`, hata);
    return { veri: null, baglantiHatasi: true };
  }
}

export async function mariaDbBelgeGetir<T>(koleksiyon: string, belgeId: string): Promise<T | null> {
  const sonuc = await mariaDbBelgeGetirDetayli<T>(koleksiyon, belgeId);
  return sonuc.veri;
}

export async function mariaDbSorgula<T>(param: MariaDbSorguParametresi): Promise<T[]> {
  try {
    const json = await mariaDbPost('sorgula', param as Record<string, unknown>);
    if (json?.durum === 'basarili' && Array.isArray(json.veriler)) {
      return json.veriler as T[];
    }
    return [];
  } catch (hata) {
    console.warn(`MariaDB ${param.koleksiyon} sorgula hatası:`, hata);
    return [];
  }
}

export async function mariaDbBelgeKaydet(
  koleksiyon: string,
  belgeId: string,
  veri: Record<string, any>,
  merge = true
): Promise<boolean> {
  try {
    const temizVeri = tanimsizAlanlariTemizle({ id: belgeId, ...veri });
    const json = await mariaDbPost('belge_kaydet', {
      koleksiyon,
      belge_id: belgeId,
      veri: temizVeri,
      merge,
    });
    const basarili = json?.durum === 'basarili';
    if (basarili) mariaDbYerelYenile(koleksiyon);
    return basarili;
  } catch (hata) {
    console.error(`MariaDB ${koleksiyon}/${belgeId} kaydetme hatası:`, hata);
    return false;
  }
}

export async function mariaDbBelgeEkle(
  koleksiyon: string,
  veri: Record<string, any>
): Promise<{ basarili: boolean; id?: string }> {
  try {
    const temizVeri = tanimsizAlanlariTemizle(veri);
    const json = await mariaDbPost('belge_ekle', {
      koleksiyon,
      veri: temizVeri,
    });
    if (json?.durum === 'basarili') {
      mariaDbYerelYenile(koleksiyon);
      return { basarili: true, id: json.id ? String(json.id) : undefined };
    }
    return { basarili: false };
  } catch (hata) {
    console.error(`MariaDB ${koleksiyon} ekleme hatası:`, hata);
    return { basarili: false };
  }
}

export async function mariaDbBelgeSil(koleksiyon: string, belgeId: string): Promise<boolean> {
  try {
    const json = await mariaDbPost('belge_sil', {
      koleksiyon,
      belge_id: belgeId,
    });
    const basarili = json?.durum === 'basarili';
    if (basarili) mariaDbYerelYenile(koleksiyon);
    return basarili;
  } catch (hata) {
    console.error(`MariaDB ${koleksiyon}/${belgeId} silme hatası:`, hata);
    return false;
  }
}

export async function mariaDbSubeStokIslem(
  islem: 'sube_stok_dus' | 'sube_stok_iade',
  kalemler: SubeStokKalem[]
): Promise<{ basarili: boolean; mesaj?: string }> {
  if (!Array.isArray(kalemler) || kalemler.length === 0) {
    return { basarili: true };
  }
  try {
    const temizKalemler = kalemler
      .map((k) => ({ urunId: String(k.urunId || '').trim(), adet: Number(k.adet || 0) }))
      .filter((k) => k.urunId && k.adet > 0);
    if (temizKalemler.length === 0) return { basarili: true };

    const json = await mariaDbPost(islem, {
      koleksiyon: 'sube_stoklari',
      kalemler: temizKalemler,
    });
    if (json?.durum === 'basarili') {
      mariaDbYerelYenile('sube_stoklari');
      return { basarili: true };
    }
    return { basarili: false, mesaj: String(json?.mesaj || 'Şube stok işlemi başarısız.') };
  } catch (hata: any) {
    return { basarili: false, mesaj: hata?.message || 'Şube stok sunucu hatası.' };
  }
}

export async function mariaDbTopluAktar(
  koleksiyon: string,
  belgeler: Array<Record<string, any>>
): Promise<boolean> {
  if (!Array.isArray(belgeler) || belgeler.length === 0) return true;
  try {
    const duzBelgeler = belgeler
      .map((b) => {
        const icerik = b && typeof b.veri === 'object' && !Array.isArray(b.veri) && Object.keys(b).length <= 3 ? { id: b.id, ...b.veri } : b;
        return tanimsizAlanlariTemizle(icerik);
      })
      .filter((b) => b && b.id);

    const json = await mariaDbPost('toplu_aktar', {
      koleksiyon,
      belgeler: duzBelgeler,
    });
    const basarili = json?.durum === 'basarili';
    if (basarili) mariaDbYerelYenile(koleksiyon);
    return basarili;
  } catch (hata) {
    console.error(`MariaDB ${koleksiyon} toplu aktarım hatası:`, hata);
    return false;
  }
}

// ======================== GÖRÜNÜR SEKME YOKLAMASI (POLLING) ========================

interface MariaAbone {
  aktif: boolean;
  veriCagirimi: (veriler: any[]) => void;
  hataCagirimi?: (yetkiHatasi: boolean) => void;
}

interface MariaDinleyiciHavuzuKaydi {
  aboneler: Set<MariaAbone>;
  ilkVeriAlindi: boolean;
  sonVeri: any[];
  sonVeriImzasi?: string;
  sonHata: boolean;
  zamanlayici?: ReturnType<typeof setInterval>;
  kapatmaZamanlayici?: ReturnType<typeof setTimeout>;
  yenilemeZamanlayici?: ReturnType<typeof setTimeout>;
  yukleniyor: boolean;
}

const CANLI_POLLING_ARALIGI_MS = 1_500;
const SABIT_POLLING_ARALIGI_MS = 15_000;
const CANLI_OKUMA_LIMITI = 500;
const SABIT_OKUMA_LIMITI = 2000;
const HAVUZ_BEKLEME_MS = 10_000;
const mariaDinleyiciHavuzu = new Map<string, MariaDinleyiciHavuzuKaydi>();

function sekmeGizliMi(): boolean {
  return typeof document !== 'undefined' && (document.hidden || document.visibilityState === 'hidden');
}

async function kaydiGuncelle(koleksiyonAdi: string, kayit: MariaDinleyiciHavuzuKaydi): Promise<void> {
  if (sekmeGizliMi() || kayit.yukleniyor || kayit.aboneler.size === 0) return;
  kayit.yukleniyor = true;
  try {
    const maks = canliYoklamaKoleksiyonuMu(koleksiyonAdi) ? CANLI_OKUMA_LIMITI : SABIT_OKUMA_LIMITI;
    const sonuc = await mariaDbKoleksiyonGetirDetayli<any>(koleksiyonAdi, maks);
    if (!sonuc.hataOlustu) {
      let yeniImza = '';
      try {
        yeniImza = JSON.stringify(sonuc.veriler);
      } catch {
        yeniImza = String(Date.now());
      }
      const degistiMi = !kayit.ilkVeriAlindi || kayit.sonVeriImzasi !== yeniImza;
      kayit.sonHata = false;
      if (degistiMi) {
        kayit.sonVeri = sonuc.veriler;
        kayit.sonVeriImzasi = yeniImza;
        kayit.ilkVeriAlindi = true;
        for (const abone of [...kayit.aboneler]) {
          if (abone.aktif) abone.veriCagirimi(sonuc.veriler);
        }
      }
    } else {
      kayit.sonHata = true;
      for (const abone of [...kayit.aboneler]) {
        if (abone.aktif) abone.hataCagirimi?.(false);
      }
    }
  } finally {
    kayit.yukleniyor = false;
  }
}

export function mariaDbYerelYenile(koleksiyonAdi: string): void {
  const kayit = mariaDinleyiciHavuzu.get(koleksiyonAdi);
  if (!kayit || kayit.aboneler.size === 0 || sekmeGizliMi()) return;
  if (kayit.yenilemeZamanlayici) clearTimeout(kayit.yenilemeZamanlayici);
  kayit.yenilemeZamanlayici = setTimeout(() => {
    void kaydiGuncelle(koleksiyonAdi, kayit);
  }, 120);
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!sekmeGizliMi()) {
      void (async () => {
        for (const [koleksiyonAdi, kayit] of [...mariaDinleyiciHavuzu.entries()]) {
          if (sekmeGizliMi()) break;
          if (kayit.aboneler.size > 0) {
            await kaydiGuncelle(koleksiyonAdi, kayit);
          }
        }
      })();
    }
  });
}

export function mariaDbKoleksiyonuCanliDinle<T>(
  koleksiyonAdi: string,
  geriCagirim: (veriler: T[]) => void,
  hataCagirim?: (yetkiHatasi: boolean) => void
): () => void {
  const abone: MariaAbone = {
    aktif: true,
    veriCagirimi: geriCagirim as (veriler: any[]) => void,
    hataCagirimi: hataCagirim,
  };

  let kayit = mariaDinleyiciHavuzu.get(koleksiyonAdi);
  if (kayit) {
    if (kayit.kapatmaZamanlayici) {
      clearTimeout(kayit.kapatmaZamanlayici);
      kayit.kapatmaZamanlayici = undefined;
    }
    kayit.aboneler.add(abone);
    if (kayit.ilkVeriAlindi) {
      queueMicrotask(() => {
        if (abone.aktif && kayit?.ilkVeriAlindi) abone.veriCagirimi(kayit.sonVeri as T[]);
      });
    } else if (kayit.sonHata) {
      queueMicrotask(() => {
        if (abone.aktif) abone.hataCagirimi?.(false);
      });
    }
  } else {
    const yeniKayit: MariaDinleyiciHavuzuKaydi = {
      aboneler: new Set([abone]),
      ilkVeriAlindi: false,
      sonVeri: [],
      sonHata: false,
      yukleniyor: false,
    };
    const aralikMs = canliYoklamaKoleksiyonuMu(koleksiyonAdi)
      ? CANLI_POLLING_ARALIGI_MS
      : SABIT_POLLING_ARALIGI_MS;
    yeniKayit.zamanlayici = setInterval(() => {
      if (!sekmeGizliMi()) {
        void kaydiGuncelle(koleksiyonAdi, yeniKayit);
      }
    }, aralikMs);
    mariaDinleyiciHavuzu.set(koleksiyonAdi, yeniKayit);
    kayit = yeniKayit;
    if (!sekmeGizliMi()) {
      void kaydiGuncelle(koleksiyonAdi, yeniKayit);
    }
  }

  return () => {
    abone.aktif = false;
    if (!kayit) return;
    kayit.aboneler.delete(abone);
    if (kayit.aboneler.size === 0) {
      const hedef = kayit;
      hedef.kapatmaZamanlayici = setTimeout(() => {
        if (hedef.aboneler.size === 0) {
          if (hedef.zamanlayici) clearInterval(hedef.zamanlayici);
          if (hedef.yenilemeZamanlayici) clearTimeout(hedef.yenilemeZamanlayici);
          if (mariaDinleyiciHavuzu.get(koleksiyonAdi) === hedef) {
            mariaDinleyiciHavuzu.delete(koleksiyonAdi);
          }
        }
      }, HAVUZ_BEKLEME_MS);
    }
  };
}
