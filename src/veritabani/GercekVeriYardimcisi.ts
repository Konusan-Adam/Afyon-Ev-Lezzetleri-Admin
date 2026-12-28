// Canlı veritabanı (MariaDB API) tabanlı veri arayüzleri

export interface TestSiparis {
  id: string;
  siparisKodu: string;
  siparis_kodu?: string;
  musteriAdi?: string;
  tutar?: number;
  toplamTutar?: number;
  durum?: string;
  asama?: string;
  mutfak_id?: string;
  kurye_id?: string;
  adres?: string;
  pinKodu?: string;
  olusturmaTarihi?: string;
  [key: string]: any;
}

export interface TestKurye {
  id: string;
  ad_soyad: string;
  telefon: string;
  eposta?: string;
  arac_tipi: string;
  plaka: string;
  mahalle?: string;
  toplam_teslimat?: number;
  tamamlanan_siparis?: number;
  puan?: number;
  aktif_konum?: { mahalle: string; enlem: number; boylam: number };
  bakiye?: number;
  durum?: 'bosta' | 'molada' | 'yolda' | 'cevrimdisi';
  askida_mi?: boolean;
  [key: string]: any;
}

export interface TestMusteri {
  id: string;
  ad_soyad: string;
  telefon: string;
  eposta: string;
  cuzdan_bakiyesi: number;
  varsayilan_adres_id: string;
  kayit_tarihi: string;
  askida_mi?: boolean;
  [key: string]: any;
}

export interface HakedisCekimTalebi {
  id: string;
  mutfak_id?: string;
  kurye_id?: string;
  mutfak_adi?: string;
  kurye_adi?: string;
  tutar: number;
  iban: string;
  banka_adi?: string;
  hesap_sahibi: string;
  tckn_vkn?: string;
  durum: 'beklemede' | 'odendi' | 'reddedildi';
  talep_tarihi: string;
  odeme_tarihi?: string;
  dekont_notu?: string;
  toplu_parti_no?: string;
  otomatik_fatura_id?: string;
  not?: string;
  [key: string]: any;
}

export interface ReklamAyarlari {
  tepeBantAktif: boolean;
  tepeMetin: string;
  afisAktif: boolean;
  afisBaslik: string;
  afisAciklama: string;
  afisGorselUrl: string;
  kareReklamAktif: boolean;
  kareBaslik: string;
  kareAciklama: string;
  kareGorselUrl: string;
  anaAfisListesi: AnaAfisOgesi[];
  tepeBantListesi: TepeBantOgesi[];
  kareReklamListesi: KareReklamOgesi[];
  gorselVerisi?: string;
  baslik?: string;
  aciklama?: string;
  rozet?: string;
  butonMetni?: string;
  butonHedefi?: string;
  [key: string]: any;
}

export interface TepeBantOgesi {
  id: string;
  metin: string;
  aktif_mi?: boolean;
  aktif?: boolean;
  butonMetni?: string;
  butonHedefi?: string;
  butonUrl?: string;
  yeniSekme?: boolean;
  [key: string]: any;
}

export interface KareReklamOgesi {
  id: string;
  baslik: string;
  aciklama: string;
  gorsel_url?: string;
  gorselUrl?: string;
  aktif_mi?: boolean;
  aktif?: boolean;
  rozet?: string;
  butonMetni?: string;
  butonHedefi?: string;
  butonUrl?: string;
  yeniSekme?: boolean;
  [key: string]: any;
}

export interface AnaAfisOgesi {
  id: string;
  baslik: string;
  aciklama?: string;
  altBaslik?: string;
  gorsel_url?: string;
  gorselUrl?: string;
  aktif_mi?: boolean;
  aktif?: boolean;
  rozet?: string;
  gorselVerisi?: string;
  gorselTipi?: 'arka_plan' | 'sag_taraf';
  butonMetni?: string;
  butonHedefi?: string;
  butonUrl?: string;
  yeniSekme?: boolean;
  sira?: number;
  [key: string]: any;
}

export type AnaAfisAyari = ReklamAyarlari;
