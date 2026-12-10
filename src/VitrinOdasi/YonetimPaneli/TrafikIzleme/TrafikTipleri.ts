export type ZiyaretciTuru = 'musteri' | 'bot' | 'supheli_bot';
export type OturumDurumu = 'aktif' | 'cikti';
export type TrafikOlayTipi = 'giris' | 'nabiz' | 'sayfa' | 'tiklama' | 'arama' | 'sepet' | 'cikis';

export interface CanliZiyaretciOturumu {
  oturumId: string;
  kaynak: 'vitrin' | 'yonetim';
  tur: ZiyaretciTuru;
  botAdi?: string;
  durum: OturumDurumu;
  ip: string;
  cihaz: 'Mobil' | 'Tablet' | 'Masaüstü' | 'Bot';
  tarayici: string;
  isletimSistemi: string;
  ekran?: string;
  dil?: string;
  kullaniciEtiketi?: string;
  sonSayfa: string;
  gezilenSayfalar?: string[];
  sonEtkilesim?: string;
  sonEtkilesimler?: string[];
  tiklamaSayisi?: number;
  geldigiYer: string;
  ilkGirisMs: number;
  sonGorulmeMs: number;
  cikisMs?: number;
  sayfaSayisi: number;
  istekSayisi: number;
  kalinanSureSn: number;
  userAgent?: string;
  kayitKaynagi?: 'sunucu' | 'paylasimli' | 'hibrit';
}

export interface CanliTrafikOlayi {
  id: string;
  zamanMs: number;
  oturumId: string;
  kaynak: 'vitrin' | 'yonetim';
  tur: ZiyaretciTuru;
  botAdi?: string;
  olay: TrafikOlayTipi;
  sayfa: string;
  hedef?: string;
  ip: string;
  cihaz: string;
}

export interface CanliTrafikRaporu {
  guncellenmeMs: number;
  ozet: {
    anlikAktifMusteri: number;
    anlikAktifBot: number;
    vitrinAktifSayisi: number;
    yonetimAktifSayisi: number;
    toplamGirisMusteri: number;
    toplamGirisBot: number;
    toplamCikis: number;
    toplamTiklama: number;
    ortalamaSureSn: number;
  };
  oturumlar: CanliZiyaretciOturumu[];
  sonOlaylar: CanliTrafikOlayi[];
  enCokGezilenSayfalar: { sayfa: string; goruntulenme: number }[];
  botDagilimi: { botAdi: string; sayi: number }[];
  cihazDagilimi: { cihaz: string; sayi: number }[];
}
