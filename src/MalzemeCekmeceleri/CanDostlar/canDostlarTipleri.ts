export type CanDostlarTedaviOnayDurumu = 'beklemede' | 'onaylandi' | 'odendi' | 'reddedildi';
export type CanDostlarKayipOnayDurumu = 'beklemede' | 'onaylandi' | 'reddedildi';
export type CanDostlarIlanDurumu = 'kayip' | 'bulundu';
export type CanDostlarYorumOnayDurumu = 'beklemede' | 'onaylandi' | 'reddedildi';

export interface CanDostlarAyarlari {
  aktif_mi: boolean;
  footer_aktif_mi: boolean;
  komisyon_yuzdesi: number;
  baslangic_fon_destegi: number;
  footer_rozet: string;
  footer_baslik: string;
  footer_aciklama: string;
  footer_ana_buton: string;
  footer_ikincil_buton: string;
  sayfa_baslik: string;
  sayfa_alt_baslik: string;
  neden_kurallar_baslik: string;
  neden_kurallar_ozet: string;
  guncellenme_tarihi?: string;
}

export interface CanDostlarFonOzeti {
  komisyon_yuzdesi: number;
  baslangic_fon_destegi: number;
  siparis_fon_katkisi: number;
  toplam_fon: number;
  toplam_odenen: number;
  kalan_bakiye: number;
  bekleyen_tedavi: number;
  bekleyen_kayip: number;
  bekleyen_yorum: number;
  bekleyen_guncelleme: number;
}

export interface CanDostlarTedaviKaydi {
  id: string;
  baslik: string;
  hayvan_turu?: string;
  basvuran_adi?: string;
  telefon?: string;
  klinik_adi?: string;
  ilce?: string;
  mahalle?: string;
  konum?: string;
  aciklama?: string;
  fotograf_url?: string;
  fatura_url?: string;
  talep_edilen_tutar: number;
  odenen_tutar: number;
  dekont_url?: string;
  onay_durumu: CanDostlarTedaviOnayDurumu;
  admin_notu?: string;
  bekleyen_guncelleme_var: boolean;
  bekleyen_guncelleme_ozeti?: string;
  olusturma_tarihi?: string;
  guncellenme_tarihi?: string;
  [anahtar: string]: any;
}

export interface CanDostlarKayipIlani {
  id: string;
  baslik: string;
  hayvan_adi?: string;
  hayvan_turu?: string;
  cins?: string;
  renk?: string;
  sahibi_adi?: string;
  telefon?: string;
  ilce?: string;
  mahalle?: string;
  kayip_yeri?: string;
  kayip_tarihi?: string;
  aciklama?: string;
  fotograf_url?: string;
  onay_durumu: CanDostlarKayipOnayDurumu;
  ilan_durumu: CanDostlarIlanDurumu;
  admin_notu?: string;
  olusturma_tarihi?: string;
  [anahtar: string]: any;
}

export interface CanDostlarYorumKaydi {
  id: string;
  ilan_tipi?: string;
  hedef_id?: string;
  ust_yorum_id?: string;
  yazar_adi: string;
  icerik: string;
  onay_durumu: CanDostlarYorumOnayDurumu;
  admin_notu?: string;
  olusturma_tarihi?: string;
  [anahtar: string]: any;
}

export interface CanDostlarTedaviKararIstegi {
  id: string;
  onay_durumu: 'onaylandi' | 'odendi' | 'reddedildi';
  odenen_tutar?: number;
  dekont_url?: string;
  admin_notu?: string;
  guncellemeyi_onayla?: boolean;
}

export interface CanDostlarKayipKararIstegi {
  id: string;
  onay_durumu: CanDostlarKayipOnayDurumu;
  ilan_durumu: CanDostlarIlanDurumu;
  admin_notu?: string;
}

export interface CanDostlarYorumKararIstegi {
  id: string;
  onay_durumu: 'onaylandi' | 'reddedildi';
  admin_notu?: string;
}

export interface CanDostlarAdminListeSonucu {
  fonOzeti: CanDostlarFonOzeti;
  tedaviler: CanDostlarTedaviKaydi[];
  kayipIlanlari: CanDostlarKayipIlani[];
  yorumlar: CanDostlarYorumKaydi[];
  hata: string | null;
}

export function canDostlarParaBicimle(tutar: number): string {
  const guvenli = Number.isFinite(tutar) ? tutar : 0;
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(guvenli);
}
