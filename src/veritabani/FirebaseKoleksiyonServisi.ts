import {
  collection,
  getDocs,
  getDoc,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  limit,
} from 'firebase/firestore';
import { firebaseVeritabani, canliFirebaseAktifMi } from './FirebaseIstemcisi';
import { firestoreYetkiHatasiBildir, IslemTipi } from './FirebaseHataYoneticisi';
import { firebaseCanliKoleksiyonMu } from './HibritDagitimKurali';
import {
  mariaDbBelgeGetir,
  mariaDbBelgeKaydet,
  mariaDbBelgeSil,
  mariaDbKoleksiyonGetirDetayli,
  mariaDbKoleksiyonuCanliDinle,
} from './MariaDbServisi';

export { canliFirebaseAktifMi };

export interface KoleksiyonGetirSonucu<T> {
  veriler: T[];
  yetkiHatasi: boolean;
}

function yetkiHatasiMi(hata: unknown): boolean {
  if (!hata) return false;
  const mesaj = hata instanceof Error ? hata.message : String(hata);
  return mesaj.includes('permission') || mesaj.includes('insufficient') || (hata as any)?.code === 'permission-denied';
}

function tanimsizAlanlariTemizle(obj: any): any {
  if (obj === null || typeof obj !== 'object') return obj;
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

export async function koleksiyonGetirDetayli<T>(koleksiyonAdi: string): Promise<KoleksiyonGetirSonucu<T>> {
  if (!firebaseCanliKoleksiyonMu(koleksiyonAdi)) {
    const sonuc = await mariaDbKoleksiyonGetirDetayli<T>(koleksiyonAdi);
    return { veriler: sonuc.veriler, yetkiHatasi: false };
  }

  try {
    const kolRef = collection(firebaseVeritabani, koleksiyonAdi);
    const snap = await getDocs(query(kolRef, limit(100)));
    return {
      veriler: snap.docs.map((d) => ({ id: d.id, ...d.data() } as T)),
      yetkiHatasi: false,
    };
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreYetkiHatasiBildir(hata, IslemTipi.LIST, koleksiyonAdi);
      return { veriler: [], yetkiHatasi: true };
    }
    console.warn(`Firebase ${koleksiyonAdi} okuma hatası:`, hata);
    return { veriler: [], yetkiHatasi: false };
  }
}

export async function koleksiyonGetir<T>(koleksiyonAdi: string): Promise<T[]> {
  const sonuc = await koleksiyonGetirDetayli<T>(koleksiyonAdi);
  return sonuc.veriler;
}

interface CanliAboneKaydi {
  aktif: boolean;
  veriCagirimi: (veriler: any[]) => void;
  hataCagirimi?: (yetkiHatasi: boolean) => void;
}

interface PaylasimliDinleyiciKaydi {
  durdur: () => void;
  aboneler: Set<CanliAboneKaydi>;
  ilkVeriAlindi: boolean;
  sonVeri: any[];
  sonHataYetki: boolean | null;
  kapatmaZamanlayici?: ReturnType<typeof setTimeout>;
}

const DINLEYICI_BEKLEME_MS = 10000;
const canliDinleyiciHavuzu = new Map<string, PaylasimliDinleyiciKaydi>();

function canliDinlemeLimitiGetir(koleksiyonAdi: string): number {
  switch (koleksiyonAdi) {
    case 'patron_bildirimleri':
      return 40;
    case 'kacirilan_siparisler':
      return 35;
    case 'kurye_konumlari':
      return 40;
    case 'siparisler':
    case 'sube_siparisleri':
      return 50;
    default:
      return 50;
  }
}

export function koleksiyonuCanliDinle<T>(
  koleksiyonAdi: string,
  geriCagirim: (veriler: T[]) => void,
  hataCagirim?: (yetkiHatasi: boolean) => void
): () => void {
  if (!firebaseCanliKoleksiyonMu(koleksiyonAdi)) {
    return mariaDbKoleksiyonuCanliDinle<T>(koleksiyonAdi, geriCagirim, hataCagirim);
  }

  const abone: CanliAboneKaydi = {
    aktif: true,
    veriCagirimi: geriCagirim as (veriler: any[]) => void,
    hataCagirimi: hataCagirim,
  };

  let kayit = canliDinleyiciHavuzu.get(koleksiyonAdi);

  if (kayit) {
    if (kayit.kapatmaZamanlayici) {
      clearTimeout(kayit.kapatmaZamanlayici);
      kayit.kapatmaZamanlayici = undefined;
    }
    kayit.aboneler.add(abone);

    if (kayit.ilkVeriAlindi) {
      queueMicrotask(() => {
        if (abone.aktif && kayit?.ilkVeriAlindi) {
          abone.veriCagirimi(kayit.sonVeri as T[]);
        }
      });
    } else if (kayit.sonHataYetki !== null) {
      const yetkiDurumu = kayit.sonHataYetki;
      queueMicrotask(() => {
        if (abone.aktif) {
          abone.hataCagirimi?.(yetkiDurumu);
        }
      });
    }
  } else {
    const yeniKayit: PaylasimliDinleyiciKaydi = {
      durdur: () => {},
      aboneler: new Set([abone]),
      ilkVeriAlindi: false,
      sonVeri: [],
      sonHataYetki: null,
    };

    try {
      const canliSorgu = query(
        collection(firebaseVeritabani, koleksiyonAdi),
        limit(canliDinlemeLimitiGetir(koleksiyonAdi))
      );
      yeniKayit.durdur = onSnapshot(
        canliSorgu,
        (snap) => {
          const veriler = snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
          yeniKayit.sonVeri = veriler;
          yeniKayit.ilkVeriAlindi = true;
          yeniKayit.sonHataYetki = null;

          for (const mevcutAbone of [...yeniKayit.aboneler]) {
            if (mevcutAbone.aktif) {
              mevcutAbone.veriCagirimi(veriler);
            }
          }
        },
        (hata) => {
          const yetkiYok = yetkiHatasiMi(hata);
          yeniKayit.sonHataYetki = yetkiYok;
          if (yetkiYok) {
            firestoreYetkiHatasiBildir(hata, IslemTipi.GET, koleksiyonAdi);
          } else {
            console.warn(`Firebase ${koleksiyonAdi} canlı dinleme hatası:`, hata);
          }
          for (const mevcutAbone of [...yeniKayit.aboneler]) {
            if (mevcutAbone.aktif) {
              mevcutAbone.hataCagirimi?.(yetkiYok);
            }
          }
        }
      );
      canliDinleyiciHavuzu.set(koleksiyonAdi, yeniKayit);
      kayit = yeniKayit;
    } catch (hata) {
      console.warn(`Firebase ${koleksiyonAdi} başlatma hatası:`, hata);
      hataCagirim?.(yetkiHatasiMi(hata));
      return () => {};
    }
  }

  return () => {
    abone.aktif = false;
    if (!kayit) return;
    kayit.aboneler.delete(abone);

    if (kayit.aboneler.size === 0) {
      if (kayit.sonHataYetki !== null) {
        try {
          kayit.durdur();
        } catch {}
        if (canliDinleyiciHavuzu.get(koleksiyonAdi) === kayit) {
          canliDinleyiciHavuzu.delete(koleksiyonAdi);
        }
        return;
      }

      const hedefKayit = kayit;
      hedefKayit.kapatmaZamanlayici = setTimeout(() => {
        if (hedefKayit.aboneler.size === 0) {
          try {
            hedefKayit.durdur();
          } catch {}
          if (canliDinleyiciHavuzu.get(koleksiyonAdi) === hedefKayit) {
            canliDinleyiciHavuzu.delete(koleksiyonAdi);
          }
        }
      }, DINLEYICI_BEKLEME_MS);
    }
  };
}

export async function belgeKaydet(koleksiyonAdi: string, belgeId: string, veri: any): Promise<boolean> {
  const temizVeri = tanimsizAlanlariTemizle(veri);
  if (!firebaseCanliKoleksiyonMu(koleksiyonAdi)) {
    return mariaDbBelgeKaydet(koleksiyonAdi, belgeId, temizVeri, true);
  }

  try {
    const docRef = doc(firebaseVeritabani, koleksiyonAdi, belgeId);
    await setDoc(docRef, temizVeri, { merge: true });
    return true;
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreYetkiHatasiBildir(hata, IslemTipi.WRITE, `${koleksiyonAdi}/${belgeId}`);
    } else {
      console.error(`Firebase ${koleksiyonAdi} yazma hatası:`, hata);
    }
    return false;
  }
}

export async function belgeGetir<T>(koleksiyonAdi: string, belgeId: string): Promise<T | null> {
  if (!firebaseCanliKoleksiyonMu(koleksiyonAdi)) {
    return mariaDbBelgeGetir<T>(koleksiyonAdi, belgeId);
  }

  try {
    const docRef = doc(firebaseVeritabani, koleksiyonAdi, belgeId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as T;
    }
    return null;
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreYetkiHatasiBildir(hata, IslemTipi.GET, `${koleksiyonAdi}/${belgeId}`);
    } else {
      console.warn(`Firebase ${koleksiyonAdi}/${belgeId} okuma hatası:`, hata);
    }
    return null;
  }
}

export async function belgeSil(koleksiyonAdi: string, belgeId: string): Promise<boolean> {
  if (!firebaseCanliKoleksiyonMu(koleksiyonAdi)) {
    return mariaDbBelgeSil(koleksiyonAdi, belgeId);
  }

  try {
    const docRef = doc(firebaseVeritabani, koleksiyonAdi, belgeId);
    await deleteDoc(docRef);
    return true;
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreYetkiHatasiBildir(hata, IslemTipi.DELETE, `${koleksiyonAdi}/${belgeId}`);
    } else {
      console.error(`Firebase ${koleksiyonAdi} silme hatası:`, hata);
    }
    return false;
  }
}
