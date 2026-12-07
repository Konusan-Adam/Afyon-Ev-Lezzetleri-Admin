/**
 * Afyon Ev Lezzetleri — Firestore Güvenlik Kuralları Doğrulama Senaryoları
 * security_spec.md içindeki 12 reddedilmesi gereken yük senaryosunu temsil eder.
 */
export interface KuralTestSenaryosu {
  ad: string;
  yol: string;
  islem: 'create' | 'update' | 'delete';
  yuk?: Record<string, unknown>;
  beklenenSonuc: 'PERMISSION_DENIED';
}

export const KIRLI_ONIKI_TESTLERI: KuralTestSenaryosu[] = [
  { ad: 'Gecersiz yol karakteri', yol: 'siparisler/../gizli', islem: 'create', yuk: { durum: 'bekliyor' }, beklenenSonuc: 'PERMISSION_DENIED' },
  { ad: 'Asiri uzun belge kimligi', yol: `yemekler/${'a'.repeat(200)}`, islem: 'create', yuk: { fiyat: 50 }, beklenenSonuc: 'PERMISSION_DENIED' },
  { ad: 'Istemciden super_admin olusturma', yol: 'kullanicilar/tel_sahte', islem: 'create', yuk: { ad_soyad: 'Test', rol: 'super_admin' }, beklenenSonuc: 'PERMISSION_DENIED' },
  { ad: 'Musteri rolunu admine yukseltme', yol: 'kullanicilar/tel_05550001122', islem: 'update', yuk: { ad_soyad: 'Test', rol: 'admin' }, beklenenSonuc: 'PERMISSION_DENIED' },
  { ad: 'Mevcut yonetici kaydini silme', yol: 'kullanicilar/tel_05304640656_super_admin', islem: 'delete', beklenenSonuc: 'PERMISSION_DENIED' },
  { ad: 'Hukuki onay logunu degistirme', yol: 'hukuki_onay_loglari/log_1', islem: 'update', yuk: { kimlik: 'log_1', ozet_hash: 'sahte' }, beklenenSonuc: 'PERMISSION_DENIED' },
  { ad: 'Hukuki onay logunu silme', yol: 'hukuki_onay_loglari/log_1', islem: 'delete', beklenenSonuc: 'PERMISSION_DENIED' },
  { ad: 'Negatif siparis tutari', yol: 'siparisler/sip_neg', islem: 'create', yuk: { durum: 'bekliyor', toplam_tutar: -200 }, beklenenSonuc: 'PERMISSION_DENIED' },
  { ad: 'Sifir yemek fiyati', yol: 'yemekler/ymk_0', islem: 'create', yuk: { fiyat: 0, baslik: 'Bedava' }, beklenenSonuc: 'PERMISSION_DENIED' },
  { ad: 'Bozuk GPS koordinat tipi', yol: 'kurye_konumlari/kon_1', islem: 'create', yuk: { enlem: 'yok', boylam: 30.5 }, beklenenSonuc: 'PERMISSION_DENIED' },
  { ad: 'Gecersiz hakedis hareket rolu', yol: 'hakedis_hareketleri/hrk_1', islem: 'create', yuk: { alici_id: 'a1', rol: 'admin', hareket_tipi: 'odeme_cikisi', yon: 'cikis', brut_tutar: 10, net_tutar: 10 }, beklenenSonuc: 'PERMISSION_DENIED' },
  { ad: 'Bos baslikli varyasyon sablonu', yol: 'varyasyon_sablonlari/sab_1', islem: 'create', yuk: { baslik: '', kategori: 'Manti' }, beklenenSonuc: 'PERMISSION_DENIED' },
];
