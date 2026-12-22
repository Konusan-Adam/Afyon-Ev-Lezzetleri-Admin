export type TopluSiparisDurumu =
  | 'acik'
  | 'kismi_alindi'
  | 'hedef_doldu'
  | 'uretimde'
  | 'teslim_edildi'
  | 'iptal';

export type TopluPayDurumu =
  | 'ustlenildi'
  | 'hazirlaniyor'
  | 'teslime_hazir'
  | 'teslim_edildi';

export type TopluOdemeDurumu = 'bekliyor' | 'odendi' | 'onaylandi' | 'reddedildi';

export function topluOdemeOnayliMi(durum?: unknown): boolean {
  const temiz = String(durum || '').toLowerCase().trim();
  return temiz === 'odendi' || temiz === 'onaylandi';
}

export function mutfakTipiEtiketiAl(tip?: string): string {
  const temiz = String(tip || '').toLowerCase().trim();
  if (temiz === 'sube' || temiz.includes('sube')) return 'Gel-Al Şubesi';
  if (temiz.includes('ticari') || temiz.includes('restoran')) return 'Ticari Mutfak';
  return 'Şube Altı Üretici / Şef';
}

export interface TopluSiparisTalebi {
  id: string;
  talep_kodu?: string;
  baslik: string;
  toplam_miktar: number;
  ustlenilen_miktar: number;
  kalan_miktar: number;
  birim: string;
  olcu_birimi: string;
  min_gramaj: string;
  standart_aciklama: string;
  kilitli_olcu: string;
  birim_fiyat: number;
  ara_toplam: number;
  teslimat_ucreti: number;
  toplam_tutar: number;
  komisyon_orani: number;
  teslim_tarihi: string;
  teslim_saati: string;
  durum: TopluSiparisDurumu;
  odeme_durumu: TopluOdemeDurumu;
  odeme_yontemi?: string;
  odeme_onay_tarihi?: string;
  odeme_onaylayan?: string;
  musteri_adi: string;
  musteri_telefon: string;
  teslimat_adresi: string;
  notlar?: string;
  kurye_id?: string;
  kurye_adi?: string;
  kurye_telefon?: string;
  olusturma_tarihi?: string;
}

export interface TopluSiparisPayi {
  id: string;
  talep_id: string;
  talep_kodu?: string;
  mutfak_id: string;
  mutfak_adi: string;
  mutfak_tipi: string;
  mutfak_tipi_etiket: string;
  mutfak_telefon?: string;
  mutfak_yetkili?: string;
  mutfak_ilce?: string;
  mutfak_mahalle?: string;
  mutfak_adres?: string;
  olcu_birimi?: string;
  standart_onaylandi_mi?: boolean;
  ustlenilen_miktar: number;
  birim_fiyat: number;
  brut_hakedis: number;
  komisyon_tutari: number;
  net_hakedis: number;
  durum: TopluPayDurumu;
  atayan?: string;
  olusturma_tarihi?: string;
}

export interface TopluTalepGuncellemeVerisi {
  durum: TopluSiparisDurumu;
  birim_fiyat: number;
  toplam_tutar: number;
  teslim_tarihi: string;
  teslim_saati: string;
  komisyon_orani: number;
  notlar: string;
}

export interface AtanabilirMutfakSecenegi {
  id: string;
  ad: string;
  tip: 'sube' | 'ticari_mutfak' | 'ev_mutfagi';
  etiket: string;
}

export interface KuryeSecenegi {
  id: string;
  ad_soyad: string;
  telefon: string;
  arac_tipi?: string;
}

export const TOPLU_DURUM_SECENEKLERI: {
  id: TopluSiparisDurumu;
  etiket: string;
  sinif: string;
}[] = [
  { id: 'acik', etiket: 'Açık İhale', sinif: 'text-amber-300' },
  { id: 'kismi_alindi', etiket: 'Kısmi Alındı', sinif: 'text-orange-300' },
  { id: 'hedef_doldu', etiket: 'Hedef Doldu', sinif: 'text-cyan-300' },
  { id: 'uretimde', etiket: 'Üretimde', sinif: 'text-blue-300' },
  { id: 'teslim_edildi', etiket: 'Teslim Edildi', sinif: 'text-emerald-300' },
  { id: 'iptal', etiket: 'İptal', sinif: 'text-rose-300' },
];

export const TOPLU_PAY_DURUM_SECENEKLERI: {
  id: TopluPayDurumu;
  etiket: string;
  sinif: string;
}[] = [
  { id: 'ustlenildi', etiket: 'Üstlenildi', sinif: 'text-amber-300' },
  { id: 'hazirlaniyor', etiket: 'Hazırlanıyor', sinif: 'text-blue-300' },
  { id: 'teslime_hazir', etiket: 'Teslime Hazır', sinif: 'text-cyan-300' },
  { id: 'teslim_edildi', etiket: 'Teslim Edildi', sinif: 'text-emerald-300' },
];
