export type SmtpGuvenlikTipi = 'ssl' | 'tls' | 'yok';

export type EpostaSablonTuru =
  | 'hosgeldin'
  | 'sifre_sifirlama'
  | 'siparis_ozeti'
  | 'hakedis_dekont'
  | 'hesap_onay'
  | 'fatura'
  | 'genel'
  | 'test';

export interface SmtpAyarlari {
  aktif_mi: boolean;
  sunucu: string;
  port: number;
  guvenlik: SmtpGuvenlikTipi;
  kullanici: string;
  gonderen_adi: string;
  gonderen_eposta: string;
  sifre_tanimli_mi: boolean;
  hazir_mi: boolean;
  guncellenme_tarihi?: string;
}

export interface SmtpAyarKayitGirdisi {
  aktif_mi: boolean;
  sunucu: string;
  port: number;
  guvenlik: SmtpGuvenlikTipi;
  kullanici: string;
  sifre?: string;
  gonderen_adi: string;
  gonderen_eposta: string;
}

export interface EpostaIslemSonucu {
  basarili: boolean;
  mesaj: string;
}

export interface EpostaGonderIstegi {
  sablon: EpostaSablonTuru;
  alici_eposta?: string;
  hedef_id?: string;
  telefon?: string;
  alici_adi?: string;
  veri?: Record<string, unknown>;
}

export const VARSAYILAN_SMTP_AYARLARI: SmtpAyarlari = {
  aktif_mi: true,
  sunucu: '',
  port: 465,
  guvenlik: 'ssl',
  kullanici: '',
  gonderen_adi: 'Afyon Ev Lezzetleri',
  gonderen_eposta: '',
  sifre_tanimli_mi: false,
  hazir_mi: false,
};

export function epostaGecerliMi(eposta: unknown): boolean {
  const temiz = String(eposta ?? '').trim();
  if (!temiz || temiz.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(temiz);
}
