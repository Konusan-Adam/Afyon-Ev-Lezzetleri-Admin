export const MARIADB_API_URL = 'https://api.afyonevlezzetleri.com.tr/api.php';

/**
 * Hibrit mod tamamen kapatılmıştır. Tüm koleksiyonlar (canlı siparişler,
 * kurye konumları, sepetler, bildirimler ve canlı trafik dahil) %100 MariaDB
 * php_api üzerinden okunur ve yazılır. Firestore kullanımı sıfırdır.
 */
export const FIREBASE_CANLI_KOLEKSIYONLAR = new Set<string>([]);

export function firebaseCanliKoleksiyonMu(_koleksiyonAdi: string): boolean {
  return false;
}

/**
 * Canlı operasyon ekranları için 8 saniyelik hafif yoklama (polling) uygulanacak koleksiyonlar.
 * Sekme gizliyken yoklama otomatik olarak durur.
 */
export const CANLI_YOKLAMA_KOLEKSIYONLARI = new Set<string>([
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
  'sistem_uyari_bandi',
]);

export function canliYoklamaKoleksiyonuMu(koleksiyonAdi: string): boolean {
  return CANLI_YOKLAMA_KOLEKSIYONLARI.has(String(koleksiyonAdi || '').trim());
}
