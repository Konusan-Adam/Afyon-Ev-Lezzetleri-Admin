export type MutfakKuponOnayDurumu = 'beklemede' | 'onaylandi' | 'reddedildi';

export type MutfakKuponFiltreTipi = 'tum' | MutfakKuponOnayDurumu;

export interface MutfakKuponu {
  id: string;
  mutfak_id: string;
  mutfak_adi: string;
  kod: string;
  baslik: string;
  aciklama?: string;
  indirim_tipi: 'yuzde' | 'tutar';
  indirim_orani: number;
  min_sepet_tutari: number;
  maksimum_indirim: number;
  kullanim_limiti?: number;
  kullanilan_adet?: number;
  baslangic_tarihi?: string;
  bitis_tarihi?: string;
  onay_durumu: MutfakKuponOnayDurumu;
  aktif: boolean;
  admin_notu: string;
  olusturma_tarihi?: string;
  guncellenme_tarihi?: string;
  [anahtar: string]: any;
}
