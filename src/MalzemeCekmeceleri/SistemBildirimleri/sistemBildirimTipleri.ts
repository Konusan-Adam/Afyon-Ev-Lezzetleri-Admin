export type SistemBildirimTuru = 'duyuru' | 'kampanya' | 'uyari' | 'toplu_ihale' | 'sistem';
export type SistemBildirimOnceligi = 'normal' | 'yuksek' | 'acil';
export type SistemBildirimHedefRolu = 'tumu' | 'musteri' | 'mutfak' | 'sube' | 'kurye';

export interface SistemBildirimYayinFormu {
  baslik: string;
  mesaj: string;
  tur: SistemBildirimTuru;
  oncelik: SistemBildirimOnceligi;
  hedef_rol: SistemBildirimHedefRolu;
  hedef_id?: string;
  tiklama_eylemi?: string;
  hedef_url?: string;
  bitis_tarihi?: string;
  fcm_gonder: boolean;
}

export interface SistemBildirimYayinSonucu {
  basarili: boolean;
  mesaj: string;
  bildirimId?: string;
  fcmGonderilen: number;
  fcmBasarili: number;
}

export interface SistemBildirimKaydi {
  id: string;
  baslik: string;
  mesaj: string;
  tur: string;
  oncelik: string;
  hedef_rol: string;
  hedef_id?: string | null;
  tiklama_eylemi?: string | null;
  hedef_url?: string | null;
  aktif: number;
  fcm_gonderilen?: number;
  fcm_basarili?: number;
  bitis_tarihi?: string | null;
  olusturma_tarihi?: string;
  guncellenme_tarihi?: string;
}

export interface HedefSecenegi {
  id: string;
  ad: string;
  altBilgi?: string;
}

export const BILDIRIM_TURLERI: { deger: SistemBildirimTuru; etiket: string }[] = [
  { deger: 'duyuru', etiket: 'Duyuru' },
  { deger: 'kampanya', etiket: 'Kampanya' },
  { deger: 'uyari', etiket: 'Uyarı' },
  { deger: 'toplu_ihale', etiket: 'Toplu İhale' },
  { deger: 'sistem', etiket: 'Sistem' },
];

export const BILDIRIM_ONCELIKLERI: { deger: SistemBildirimOnceligi; etiket: string }[] = [
  { deger: 'normal', etiket: 'Normal' },
  { deger: 'yuksek', etiket: 'Yüksek' },
  { deger: 'acil', etiket: 'Acil' },
];

export const BILDIRIM_HEDEF_ROLLERI: { deger: SistemBildirimHedefRolu; etiket: string }[] = [
  { deger: 'tumu', etiket: 'Tümü (Herkese)' },
  { deger: 'musteri', etiket: 'Müşteriler' },
  { deger: 'mutfak', etiket: 'Mutfaklar' },
  { deger: 'sube', etiket: 'Şubeler' },
  { deger: 'kurye', etiket: 'Kuryeler' },
];

export const TIKLAMA_EYLEMI_ONERILERI: { deger: string; etiket: string }[] = [
  { deger: '', etiket: 'Eylem Yok (Sadece Bildirim)' },
  { deger: 'bildirim_ac', etiket: 'Bildirimi Detayda Aç' },
  { deger: 'url_ac', etiket: 'Hedef URL Aç' },
  { deger: 'kampanya', etiket: 'Kampanyalar / Vitrin' },
  { deger: 'toplu_ihale', etiket: 'Toplu Sipariş / İhale' },
  { deger: 'siparisler', etiket: 'Siparişlerim / Sevk' },
  { deger: 'mutfak_paneli', etiket: 'Mutfak Paneli' },
  { deger: 'kurye_paneli', etiket: 'Kurye Görev Ekranı' },
];

export function turEtiketiBul(tur: string): string {
  const bulunan = BILDIRIM_TURLERI.find((t) => t.deger === tur);
  return bulunan ? bulunan.etiket : tur || 'Duyuru';
}

export function oncelikEtiketiBul(oncelik: string): string {
  const bulunan = BILDIRIM_ONCELIKLERI.find((o) => o.deger === oncelik);
  return bulunan ? bulunan.etiket : oncelik || 'Normal';
}

export function hedefRolEtiketiBul(rol: string): string {
  const bulunan = BILDIRIM_HEDEF_ROLLERI.find((r) => r.deger === rol);
  return bulunan ? bulunan.etiket : rol || 'Tümü';
}

export function bildirimAktifMi(kayit: Partial<SistemBildirimKaydi>): boolean {
  const ham = (kayit as any)?.aktif;
  if (ham === false || ham === 0 || ham === '0') return false;
  if ((kayit as any)?.aktif_mi === false) return false;
  return true;
}
