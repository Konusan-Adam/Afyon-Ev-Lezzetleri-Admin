export type ToptanStokDurumu = 'acik' | 'sinirli' | 'tukendi';

export interface ToptanAyarlari {
  aktif_mi: boolean;
  header_serit_aktif: boolean;
  header_serit_baslik: string;
  header_serit_alt_metin: string;
  header_buton_metni: string;
  sayfa_baslik: string;
  sayfa_alt_baslik: string;
  teslimat_gunu_etiketi: string;
  son_talep_etiketi: string;
  teslimat_notu: string;
  whatsapp_numarasi: string;
  min_siparis_notu: string;
  guncellenme_tarihi?: string;
}

export interface ToptanUrunKaydi {
  id: string;
  ad: string;
  kategori: string;
  marka: string;
  ambalaj_birim: string;
  birim_agirlik: string;
  birim_fiyat_notu: string;
  fiyat: number;
  piyasa_fiyati?: number | null;
  min_adet: number;
  stok_durumu: ToptanStokDurumu;
  aciklama: string;
  gorsel_url: string;
  sira: number;
  aktif_mi: boolean;
  olusturma_tarihi?: string;
  guncellenme_tarihi?: string;
}

export interface ToptanUrunFormVerisi {
  id?: string;
  ad: string;
  kategori: string;
  marka: string;
  ambalaj_birim: string;
  birim_agirlik: string;
  birim_fiyat_notu: string;
  fiyat: number;
  piyasa_fiyati?: number | null;
  min_adet: number;
  stok_durumu: ToptanStokDurumu;
  aciklama: string;
  gorsel_url: string;
  sira: number;
  aktif_mi: boolean;
}

export const TOPTAN_KATEGORI_ONERILERI: string[] = [
  'Un & Tahıl',
  'Sıvı Yağ',
  'Şeker & Tatlandırıcı',
  'Bakliyat & Temel Gıda',
  'Pasta & Kurabiye',
  'Süt & Kahvaltılık',
  'Ambalaj & Paketleme',
  'Genel',
];

export const TOPTAN_STOK_SECENEKLERI: {
  deger: ToptanStokDurumu;
  etiket: string;
}[] = [
  { deger: 'acik', etiket: 'Stokta Açık' },
  { deger: 'sinirli', etiket: 'Sınırlı Stok' },
  { deger: 'tukendi', etiket: 'Tükendi' },
];
