import { auth } from './FirebaseIstemcisi';

export enum IslemTipi {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreHataBilgisi {
  error: string;
  operationType: IslemTipi;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function firestoreHataBilgisiOlustur(
  hata: unknown,
  islemTipi: IslemTipi,
  yol: string | null
): FirestoreHataBilgisi {
  const aktifKullanici = auth?.currentUser;
  return {
    error: hata instanceof Error ? hata.message : String(hata),
    authInfo: {
      userId: aktifKullanici?.uid ?? null,
      email: aktifKullanici?.email ?? null,
      emailVerified: aktifKullanici?.emailVerified ?? null,
      isAnonymous: aktifKullanici?.isAnonymous ?? null,
      tenantId: aktifKullanici?.tenantId ?? null,
      providerInfo: aktifKullanici?.providerData?.map((p: any) => ({
        providerId: p.providerId,
        email: p.email,
      })) || [],
    },
    operationType: islemTipi,
    path: yol,
  };
}

export function firestoreYetkiHatasiBildir(
  hata: unknown,
  islemTipi: IslemTipi,
  yol: string | null
): FirestoreHataBilgisi {
  const hataDetayi = firestoreHataBilgisiOlustur(hata, islemTipi, yol);
  console.warn('Firestore Yetki Uyarısı: ', JSON.stringify(hataDetayi));
  return hataDetayi;
}

export function firestoreHatasiniYonet(
  hata: unknown,
  islemTipi: IslemTipi,
  yol: string | null
): never {
  const hataDetayi = firestoreHataBilgisiOlustur(hata, islemTipi, yol);
  const hataMetni = JSON.stringify(hataDetayi);
  console.error('Firestore Error: ', hataMetni);
  throw new Error(hataMetni);
}
