import type { MutfakTipi, YemekTipi } from '@/src/veritabani/VeriTipleri';

export type SeoDurumu = 'eksik' | 'hazir' | 'bildirildi' | 'kilitli';

export type SeoOtomatikMod = 'otomatik' | 'duzenlendi' | 'kilitli';

export interface SeoSssOgesi {
  soru: string;
  cevap: string;
}

export interface UrunSeoKaydi {
  id: string;
  urun_id: string;
  mutfak_id: string;
  urun_baslik?: string;
  mutfak_adi?: string;
  slug: string;
  seo_baslik: string;
  seo_aciklama: string;
  anahtar_kelimeler: string[];
  hikaye: string;
  gorsel_alt: string;
  sss: SeoSssOgesi[];
  json_ld?: Record<string, unknown>;
  kaynak_imza?: string;
  otomatik_durum: SeoOtomatikMod;
  kilitli_mi: boolean;
  puan?: number;
  son_ai_tarihi?: string;
  son_bot_bildirim_tarihi?: string;
  son_bot_durumu?: string;
  guncelleme_tarihi?: string;
}

export interface SeoAyarlari {
  site_url: string;
  marka_adi: string;
  sehir_etiketi: string;
  varsayilan_gorsel_url: string;
  indexnow_anahtari: string;
  google_search_console_meta: string;
  otomatik_ai_aktif: boolean;
  otomatik_bot_davet_aktif: boolean;
  bot_karsilama_metni: string;
  guncelleme_tarihi?: string;
}

export interface SeoPuanSonucu {
  puan: number;
  durum: SeoDurumu;
  eksikler: string[];
}

export interface SeoUrunBirlesimi {
  urun: YemekTipi;
  mutfak?: MutfakTipi;
  kayit: UrunSeoKaydi | null;
  puanSonucu: SeoPuanSonucu;
  otomatikGuncellemeGerekliMi: boolean;
  guncelImza: string;
}

export interface BotBildirimSonucu {
  basarili: boolean;
  toplamUrl: number;
  kabulEdilenUrl: number;
  durumKodu: number;
  mesaj: string;
  tarih: string;
  hedef?: string;
}

export interface BotKarsilamaKaydi {
  id: string;
  botAdi: string;
  yol: string;
  urunSlug?: string;
  tarih: string;
}

export interface OtopilotIslemKaydi {
  id: string;
  urunId: string;
  urunBaslik: string;
  adim: 'ai_uretim' | 'bot_davet' | 'hata';
  mesaj: string;
  tarih: string;
}
