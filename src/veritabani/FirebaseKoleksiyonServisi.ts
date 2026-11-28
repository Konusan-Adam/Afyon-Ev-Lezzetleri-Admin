import { 
  collection, 
  getDocs, 
  getDoc,
  doc, 
  setDoc, 
  addDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import { firebaseVeritabani, canliFirebaseAktifMi } from './FirebaseIstemcisi';
import { firestoreYetkiHatasiBildir, IslemTipi } from './FirebaseHataYoneticisi';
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
  try {
    const kolRef = collection(firebaseVeritabani, koleksiyonAdi);
    const snap = await getDocs(kolRef);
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

export function koleksiyonuCanliDinle<T>(
  koleksiyonAdi: string,
  geriCagirim: (veriler: T[]) => void,
  hataCagirim?: (yetkiHatasi: boolean) => void
): () => void {
  try {
    const kolRef = collection(firebaseVeritabani, koleksiyonAdi);
    return onSnapshot(
      kolRef,
      (snap) => {
        const veriler = snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
        geriCagirim(veriler);
      },
      (hata) => {
        const yetkiYok = yetkiHatasiMi(hata);
        if (yetkiYok) {
          firestoreYetkiHatasiBildir(hata, IslemTipi.GET, koleksiyonAdi);
        } else {
          console.warn(`Firebase ${koleksiyonAdi} canlı dinleme hatası:`, hata);
        }
        hataCagirim?.(yetkiYok);
      }
    );
  } catch (hata) {
    console.warn(`Firebase ${koleksiyonAdi} başlatma hatası:`, hata);
    hataCagirim?.(yetkiHatasiMi(hata));
    return () => {};
  }
}

export async function belgeKaydet(koleksiyonAdi: string, belgeId: string, veri: any): Promise<boolean> {
  const temizVeri = tanimsizAlanlariTemizle(veri);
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

export async function belgeEkle(koleksiyonAdi: string, veri: any): Promise<string | null> {
  const temizVeri = tanimsizAlanlariTemizle(veri);
  try {
    const kolRef = collection(firebaseVeritabani, koleksiyonAdi);
    const docRef = await addDoc(kolRef, temizVeri);
    return docRef.id;
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreYetkiHatasiBildir(hata, IslemTipi.CREATE, koleksiyonAdi);
    } else {
      console.error(`Firebase ${koleksiyonAdi} ekleme hatası:`, hata);
    }
    return null;
  }
}
