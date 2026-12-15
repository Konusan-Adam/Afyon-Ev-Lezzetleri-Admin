/**
 * Firebase Firestore ve Auth istemcisi kota maliyetini sıfırlamak için tamamen devre dışı bırakılmıştır.
 * Tüm veritabanı okuma/yazma ve canlı yoklama işlemleri %100 MariaDB PHP API üzerinden yürütülür.
 * Mevcut modüllerin bulut akışlarının MariaDB'ye yönlenmeye devam etmesi için
 * `canliFirebaseAktifMi()` true döndürür; Firestore SDK'sı kesinlikle başlatılmaz.
 */
export const db: any = null;
export const firebaseVeritabani: any = null;
export const auth: any = null;

export const canliFirebaseAktifMi = (): boolean => true;
