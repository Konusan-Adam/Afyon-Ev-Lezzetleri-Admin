import {
  canliYoklamaKoleksiyonuMu,
  mariaDbAktifSiparisleriGetir,
  mariaDbBelgeGetir,
  mariaDbBelgeKaydet,
  mariaDbBelgeSil,
  mariaDbFcmTokenKaydet,
  mariaDbKoleksiyonGetirDetayli,
  mariaDbKoleksiyonuCanliDinle,
  mariaDbSiparisOlusturAtomik,
} from './MariaDbServisi';

export interface KoleksiyonGetirSonucu<T> {
  veriler: T[];
  yetkiHatasi: boolean;
}

function tanimsizAlanlariTemizle(obj: any): any {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return obj.toISOString();
  if (Array.isArray(obj)) return obj.map(tanimsizAlanlariTemizle);
  const sonuc: any = {};
  for (const anahtar of Object.keys(obj)) {
    const deger = obj[anahtar];
    if (deger !== undefined) {
      sonuc[anahtar] = tanimsizAlanlariTemizle(deger);
    }
  }
  return sonuc;
}

function varsayilanOkumaLimiti(koleksiyonAdi: string): number {
  return canliYoklamaKoleksiyonuMu(koleksiyonAdi) ? 500 : 1000;
}

export const canliVeritabaniAktifMi = (): boolean => true;
export const canliFirebaseAktifMi = (): boolean => true;

export async function koleksiyonGetirDetayli<T>(koleksiyonAdi: string): Promise<KoleksiyonGetirSonucu<T>> {
  const sonuc = await mariaDbKoleksiyonGetirDetayli<T>(koleksiyonAdi, varsayilanOkumaLimiti(koleksiyonAdi));
  return { veriler: sonuc.veriler, yetkiHatasi: false };
}

export async function koleksiyonGetir<T>(koleksiyonAdi: string): Promise<T[]> {
  const sonuc = await koleksiyonGetirDetayli<T>(koleksiyonAdi);
  return sonuc.veriler;
}

export function koleksiyonuCanliDinle<T>(
  koleksiyonAdi: string,
  geriCagirim: (veriler: T[]) => void,
  hataCagirim?: (yetkiHatasi: boolean) => void
): () => void {
  return mariaDbKoleksiyonuCanliDinle<T>(koleksiyonAdi, geriCagirim, hataCagirim);
}

export async function belgeKaydet(koleksiyonAdi: string, belgeId: string, veri: any): Promise<boolean> {
  const temizVeri = tanimsizAlanlariTemizle(veri);
  return mariaDbBelgeKaydet(koleksiyonAdi, belgeId, temizVeri, true);
}

export async function belgeGetir<T>(koleksiyonAdi: string, belgeId: string): Promise<T | null> {
  return mariaDbBelgeGetir<T>(koleksiyonAdi, belgeId);
}

export async function belgeSil(koleksiyonAdi: string, belgeId: string): Promise<boolean> {
  return mariaDbBelgeSil(koleksiyonAdi, belgeId);
}

export {
  mariaDbAktifSiparisleriGetir,
  mariaDbSiparisOlusturAtomik,
  mariaDbFcmTokenKaydet,
};
