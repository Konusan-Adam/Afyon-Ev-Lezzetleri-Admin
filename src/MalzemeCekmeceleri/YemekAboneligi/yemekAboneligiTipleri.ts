export type AbonelikDurumu =
  | 'mutfak_onayi_bekliyor'
  | 'odeme_bekliyor'
  | 'aktif'
  | 'tamamlandi'
  | 'reddedildi'
  | 'iptal';

export interface YemekAboneligiAyarlari {
  aktif_mi: boolean;
  kartBaslik: string;
  kartAltBaslik: string;
  min_ogun: number;
  maks_ogun: number;
  indirim_5_oran: number;
  indirim_10_oran: number;
  dondurma_saat_siniri: number;
  guncellenme_tarihi?: string;
}

export const VARSAYILAN_YEMEK_ABONELIGI_AYARLARI: YemekAboneligiAyarlari = {
  aktif_mi: true,
  kartBaslik: 'Kişisel Yemek Aboneliği Kur',
  kartAltBaslik:
    'Hangi gün hangi yemeği yiyeceğini sen seç, mutfak onaylasın, tek tıkla öde.',
  min_ogun: 3,
  maks_ogun: 30,
  indirim_5_oran: 5,
  indirim_10_oran: 10,
  dondurma_saat_siniri: 24,
};

export interface AbonelikGunu {
  id: string;
  tarih: string;
  yemek_adi: string;
  adet: number;
  birim_fiyat: number;
  teslim_saati?: string;
  durum: string;
  donduruldu_mu: boolean;
  not?: string;
}

export interface AbonelikProgrami {
  id: string;
  program_kodu?: string;
  musteri_id: string;
  musteri_adi: string;
  musteri_telefon?: string;
  mutfak_id: string;
  mutfak_adi: string;
  durum: AbonelikDurumu;
  toplam_ogun: number;
  indirim_orani: number;
  toplam_tutar: number;
  mutfak_notu: string;
  teslimat_adresi?: string;
  olusturma_tarihi?: string;
  guncellenme_tarihi?: string;
  gunler: AbonelikGunu[];
}

export type PatronMudahaleDurumu =
  | 'odeme_bekliyor'
  | 'reddedildi'
  | 'aktif'
  | 'tamamlandi'
  | 'iptal';
