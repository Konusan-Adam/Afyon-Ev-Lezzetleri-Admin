export const MARIADB_API_URL = 'https://api.afyonevlezzetleri.com.tr/api.php';

/**
 * Sadece gerçek zamanlı / anlık hız gerektiren koleksiyonlar Firebase Firestore'da kalır.
 * Diğer tüm koleksiyonlar MariaDB PHP API üzerinden okunur ve yazılır.
 */
export const FIREBASE_CANLI_KOLEKSIYONLAR = new Set<string>([
  'siparisler',
  'sube_siparisleri',
  'kacirilan_siparisler',
  'kurye_konumlari',
  'ortak_sepetler',
  'ortak_sepet_elemanlari',
  'ortak_sepet_katilimcilari',
  'sepet_elemanlari',
  'patron_bildirimleri',
  'canli_trafik',
]);

export function firebaseCanliKoleksiyonMu(koleksiyonAdi: string): boolean {
  return FIREBASE_CANLI_KOLEKSIYONLAR.has(String(koleksiyonAdi || '').trim());
}
