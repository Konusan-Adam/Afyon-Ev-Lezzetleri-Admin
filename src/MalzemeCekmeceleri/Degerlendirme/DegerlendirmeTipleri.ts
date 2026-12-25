export interface SiparisDegerlendirmesi {
  kimlik: string;
  tur?: 'mutfak' | 'sube';
  siparis_kimligi: string;
  siparis_kodu?: string;
  mutfak_id: string;
  mutfak_adi?: string;
  sube_id?: string;
  sube_adi?: string;
  musteri_adi: string;
  lezzet_puani: number; // 1-5
  kurye_puani: number;  // 1-5
  hijyen_puani?: number; // 1-5 (şube/gel-al için)
  yorum_metni: string;
  tarih: string;
  yemek_basliklari?: string[];
  onayli_mi?: boolean;
  yonetici_yaniti?: string;
  yonetici_yanit_tarihi?: string;
}
