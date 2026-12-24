import { MYSQL_API_URL, phpApiBasliklariniOlustur } from '@/src/veritabani/MariaDbServisi';
import {
  EpostaGonderIstegi,
  EpostaIslemSonucu,
  SmtpAyarKayitGirdisi,
  SmtpAyarlari,
  VARSAYILAN_SMTP_AYARLARI,
  epostaGecerliMi,
} from './epostaTipleri';

async function smtpApiIstek(
  islem: string,
  yontem: 'GET' | 'POST',
  govde?: Record<string, unknown>
): Promise<Record<string, any> | null> {
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=${encodeURIComponent(islem)}`, {
      method: yontem,
      headers: phpApiBasliklariniOlustur({ json: yontem === 'POST', yetkiliPanel: true }),
      cache: 'no-store',
      body: yontem === 'POST' ? JSON.stringify(govde || {}) : undefined,
    });
    return (await yanit.json()) as Record<string, any>;
  } catch {
    return null;
  }
}

export async function smtpAyarlariniGetir(): Promise<{
  ayarlar: SmtpAyarlari;
  basarili: boolean;
}> {
  const json = await smtpApiIstek('smtp_ayarlari_getir', 'GET');
  if (json?.durum === 'basarili' && json?.ayarlar) {
    return {
      basarili: true,
      ayarlar: { ...VARSAYILAN_SMTP_AYARLARI, ...json.ayarlar },
    };
  }
  return { basarili: false, ayarlar: VARSAYILAN_SMTP_AYARLARI };
}

export async function smtpAyarlariniKaydet(
  girdi: SmtpAyarKayitGirdisi
): Promise<{ basarili: boolean; mesaj: string; ayarlar?: SmtpAyarlari }> {
  const json = await smtpApiIstek('smtp_ayarlari_kaydet', 'POST', {
    ...girdi,
  });
  if (json?.durum === 'basarili') {
    return {
      basarili: true,
      mesaj: String(json.mesaj || 'SMTP ayarları kaydedildi.'),
      ayarlar: json.ayarlar ? { ...VARSAYILAN_SMTP_AYARLARI, ...json.ayarlar } : undefined,
    };
  }
  return {
    basarili: false,
    mesaj: String(json?.mesaj || 'SMTP ayarları kaydedilemedi. Güncel api.php yüklü mü kontrol edin.'),
  };
}

export async function smtpTestMailiGonder(hedefEposta: string): Promise<EpostaIslemSonucu> {
  const temiz = hedefEposta.trim();
  if (!epostaGecerliMi(temiz)) {
    return { basarili: false, mesaj: 'Lütfen geçerli bir test e-posta adresi giriniz.' };
  }
  const json = await smtpApiIstek('smtp_test_gonder', 'POST', { alici_eposta: temiz });
  if (json?.durum === 'basarili') {
    return { basarili: true, mesaj: String(json.mesaj || 'Test e-postası gönderildi.') };
  }
  return {
    basarili: false,
    mesaj: String(json?.mesaj || 'Test e-postası gönderilemedi.'),
  };
}

export async function epostaGonder(istek: EpostaGonderIstegi): Promise<EpostaIslemSonucu> {
  const json = await smtpApiIstek('eposta_gonder', 'POST', {
    sablon: istek.sablon,
    alici_eposta: istek.alici_eposta?.trim() || '',
    hedef_id: istek.hedef_id?.trim() || '',
    telefon: istek.telefon?.trim() || '',
    alici_adi: istek.alici_adi?.trim() || '',
    veri: istek.veri || {},
  });
  if (json?.durum === 'basarili') {
    return { basarili: true, mesaj: String(json.mesaj || 'E-posta gönderildi.') };
  }
  return { basarili: false, mesaj: String(json?.mesaj || 'E-posta gönderilemedi.') };
}

export function hosgeldinEpostasiGonder(param: {
  aliciEposta: string;
  adSoyad: string;
  rolEtiketi: string;
}): Promise<EpostaIslemSonucu> {
  if (!epostaGecerliMi(param.aliciEposta)) {
    return Promise.resolve({ basarili: false, mesaj: 'Geçersiz e-posta.' });
  }
  return epostaGonder({
    sablon: 'hosgeldin',
    alici_eposta: param.aliciEposta,
    alici_adi: param.adSoyad,
    veri: { ad_soyad: param.adSoyad, rol_etiketi: param.rolEtiketi },
  });
}

export function hesapOnayEpostasiGonder(param: {
  aliciEposta?: string;
  hedefId?: string;
  telefon?: string;
  adSoyad: string;
  rolEtiketi: string;
  onaylandiMi: boolean;
  aciklama?: string;
}): Promise<EpostaIslemSonucu> {
  return epostaGonder({
    sablon: 'hesap_onay',
    alici_eposta: param.aliciEposta,
    hedef_id: param.hedefId,
    telefon: param.telefon,
    alici_adi: param.adSoyad,
    veri: {
      ad_soyad: param.adSoyad,
      rol_etiketi: param.rolEtiketi,
      onaylandi_mi: param.onaylandiMi,
      aciklama: param.aciklama || '',
    },
  });
}

export function hakedisDekontEpostasiGonder(param: {
  aliciEposta?: string;
  hedefId?: string;
  telefon?: string;
  aliciAdi: string;
  rolEtiketi: string;
  tutar: number;
  iban?: string;
  bankaAdi?: string;
  dekontNotu?: string;
  partiNo?: string;
  durum: 'odendi' | 'reddedildi';
}): Promise<EpostaIslemSonucu> {
  return epostaGonder({
    sablon: 'hakedis_dekont',
    alici_eposta: param.aliciEposta,
    hedef_id: param.hedefId,
    telefon: param.telefon,
    alici_adi: param.aliciAdi,
    veri: {
      alici_adi: param.aliciAdi,
      rol_etiketi: param.rolEtiketi,
      tutar: param.tutar,
      iban: param.iban || '-',
      banka_adi: param.bankaAdi || '-',
      dekont_notu: param.dekontNotu || '',
      parti_no: param.partiNo || '',
      durum: param.durum,
      tarih: new Date().toLocaleString('tr-TR'),
    },
  });
}

export function siparisOzetiEpostasiGonder(param: {
  aliciEposta?: string;
  hedefId?: string;
  telefon?: string;
  siparisKodu: string;
  durum: string;
  musteriAdi: string;
  mutfakAdi: string;
  tutar: number;
  adres?: string;
  odemeYontemi?: string;
  urunler?: string;
  iptalGerekcesi?: string;
}): Promise<EpostaIslemSonucu> {
  return epostaGonder({
    sablon: 'siparis_ozeti',
    alici_eposta: param.aliciEposta,
    hedef_id: param.hedefId,
    telefon: param.telefon,
    alici_adi: param.musteriAdi,
    veri: {
      siparis_kodu: param.siparisKodu,
      durum: param.durum,
      musteri_adi: param.musteriAdi,
      mutfak_adi: param.mutfakAdi,
      tutar: param.tutar,
      adres: param.adres || 'Afyonkarahisar',
      odeme_yontemi: param.odemeYontemi || '',
      urunler: param.urunler || '',
      iptal_gerekcesi: param.iptalGerekcesi || '',
    },
  });
}

export function faturaEpostasiGonder(param: {
  aliciEposta?: string;
  hedefId?: string;
  telefon?: string;
  aliciAdi?: string;
  faturaVeri: Record<string, unknown>;
}): Promise<EpostaIslemSonucu> {
  return epostaGonder({
    sablon: 'fatura',
    alici_eposta: param.aliciEposta,
    hedef_id: param.hedefId,
    telefon: param.telefon,
    alici_adi: param.aliciAdi,
    veri: param.faturaVeri,
  });
}
