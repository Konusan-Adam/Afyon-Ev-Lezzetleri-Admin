import {
  MYSQL_API_URL,
  mariaDbBelgeGetirDetayli,
  mariaDbBelgeKaydet,
  phpApiBasliklariniOlustur,
} from '@/src/veritabani/MariaDbServisi';
import {
  VARSAYILAN_YEMEK_ABONELIGI_AYARLARI,
  type AbonelikDurumu,
  type AbonelikGunu,
  type AbonelikProgrami,
  type PatronMudahaleDurumu,
  type YemekAboneligiAyarlari,
} from './yemekAboneligiTipleri';

export const ABONELIK_AYAR_KOLEKSIYON = 'genel_ayarlar';
export const ABONELIK_AYAR_BELGE_ID = 'yemek_aboneligi_ayarlari';

function sayiGuvenli(deger: unknown, varsayilan: number, min = 0, maks?: number): number {
  const n = Number(deger);
  if (!Number.isFinite(n)) return varsayilan;
  const alt = Math.max(min, Math.round(n));
  return typeof maks === 'number' ? Math.min(maks, alt) : alt;
}

function aktifMiCoz(deger: unknown, varsayilan = true): boolean {
  if (typeof deger === 'boolean') return deger;
  if (deger === 0 || deger === '0' || deger === 'false') return false;
  if (deger === 1 || deger === '1' || deger === 'true') return true;
  return varsayilan;
}

export function abonelikAyarlariNormalizeEt(
  ham: Record<string, any> | null | undefined
): YemekAboneligiAyarlari {
  const v = VARSAYILAN_YEMEK_ABONELIGI_AYARLARI;
  if (!ham || typeof ham !== 'object') return { ...v };

  const minOgun = sayiGuvenli(ham.min_ogun, v.min_ogun, 1, 60);
  const maksOgun = sayiGuvenli(ham.maks_ogun, v.maks_ogun, minOgun, 90);

  return {
    aktif_mi: aktifMiCoz(ham.aktif_mi, v.aktif_mi),
    kartBaslik: String(ham.kartBaslik ?? v.kartBaslik).trim() || v.kartBaslik,
    kartAltBaslik: String(ham.kartAltBaslik ?? v.kartAltBaslik).trim() || v.kartAltBaslik,
    min_ogun: minOgun,
    maks_ogun: maksOgun,
    indirim_5_oran: sayiGuvenli(ham.indirim_5_oran, v.indirim_5_oran, 0, 75),
    indirim_10_oran: sayiGuvenli(ham.indirim_10_oran, v.indirim_10_oran, 0, 75),
    dondurma_saat_siniri: sayiGuvenli(ham.dondurma_saat_siniri, v.dondurma_saat_siniri, 0, 168),
    guncellenme_tarihi: ham.guncellenme_tarihi ? String(ham.guncellenme_tarihi) : undefined,
  };
}

function durumCoz(ham: unknown): AbonelikDurumu {
  const s = String(ham || 'mutfak_onayi_bekliyor').toLowerCase().trim();
  const gecerliler: AbonelikDurumu[] = [
    'mutfak_onayi_bekliyor',
    'odeme_bekliyor',
    'aktif',
    'tamamlandi',
    'reddedildi',
    'iptal',
  ];
  return gecerliler.includes(s as AbonelikDurumu) ? (s as AbonelikDurumu) : 'mutfak_onayi_bekliyor';
}

function gunuCoz(ham: any, sira: number): AbonelikGunu {
  const durum = String(ham?.durum || 'bekliyor').trim();
  return {
    id: String(ham?.id || `gun_${sira}`),
    tarih: String(ham?.tarih || ham?.teslim_tarihi || ham?.gun_tarihi || ''),
    yemek_adi: String(ham?.yemek_baslik || ham?.yemek_adi || ham?.baslik || ham?.ad || 'Günlük Menü'),
    adet: Math.max(1, Number(ham?.adet || ham?.ogun_sayisi || 1) || 1),
    birim_fiyat: Number(ham?.birim_fiyat || ham?.fiyat || 0) || 0,
    teslim_saati: ham?.teslim_saati ? String(ham.teslim_saati) : undefined,
    durum,
    donduruldu_mu: Boolean(ham?.donduruldu_mu) || durum === 'donduruldu' || durum === 'ertelendi',
    not: ham?.not ? String(ham.not) : undefined,
  };
}

function programiCoz(ham: any): AbonelikProgrami | null {
  if (!ham || typeof ham !== 'object') return null;
  const id = String(ham.id || ham.program_id || ham.kimlik || '').trim();
  if (!id) return null;

  const gunlerHam = Array.isArray(ham.gunler)
    ? ham.gunler
    : Array.isArray(ham.ogunler)
    ? ham.ogunler
    : [];
  const gunler = gunlerHam.map((g: any, idx: number) => gunuCoz(g, idx));
  const toplamOgun =
    Number(ham.toplam_ogun || ham.ogun_sayisi) ||
    gunler.reduce((t: number, g: AbonelikGunu) => t + g.adet, 0);

  return {
    id,
    program_kodu: ham.program_kodu ? String(ham.program_kodu) : undefined,
    musteri_id: String(ham.musteri_id || ''),
    musteri_adi: String(ham.musteri_adi || ham.musteri_ad_soyad || 'Misafir Müşteri'),
    musteri_telefon: ham.musteri_telefon ? String(ham.musteri_telefon) : undefined,
    mutfak_id: String(ham.mutfak_id || ''),
    mutfak_adi: String(ham.mutfak_adi || ham.isletme_adi || 'Yöresel Mutfak'),
    durum: durumCoz(ham.durum),
    toplam_ogun: toplamOgun,
    indirim_orani: Number(ham.indirim_orani || ham.uygulanan_indirim || 0) || 0,
    toplam_tutar: Number(ham.toplam_tutar || ham.odenecek_tutar || 0) || 0,
    mutfak_notu: String(ham.mutfak_notu || ''),
    teslimat_adresi: ham.teslimat_adresi ? String(ham.teslimat_adresi) : undefined,
    olusturma_tarihi: ham.olusturma_tarihi ? String(ham.olusturma_tarihi) : undefined,
    guncellenme_tarihi: ham.guncellenme_tarihi ? String(ham.guncellenme_tarihi) : undefined,
    gunler,
  };
}

export async function yemekAboneligiAyarlariniGetirVeyaOlustur(): Promise<{
  ayarlar: YemekAboneligiAyarlari;
  kayitBulundu: boolean;
  otomatikOlusturuldu: boolean;
  baglantiHatasi: boolean;
}> {
  const sonuc = await mariaDbBelgeGetirDetayli<Record<string, any>>(
    ABONELIK_AYAR_KOLEKSIYON,
    ABONELIK_AYAR_BELGE_ID
  );

  if (sonuc.baglantiHatasi) {
    return {
      ayarlar: abonelikAyarlariNormalizeEt(null),
      kayitBulundu: false,
      otomatikOlusturuldu: false,
      baglantiHatasi: true,
    };
  }

  if (!sonuc.veri) {
    const varsayilan = { ...VARSAYILAN_YEMEK_ABONELIGI_AYARLARI };
    const kaydedildi = await mariaDbBelgeKaydet(
      ABONELIK_AYAR_KOLEKSIYON,
      ABONELIK_AYAR_BELGE_ID,
      varsayilan,
      true
    );
    return {
      ayarlar: varsayilan,
      kayitBulundu: kaydedildi,
      otomatikOlusturuldu: kaydedildi,
      baglantiHatasi: false,
    };
  }

  return {
    ayarlar: abonelikAyarlariNormalizeEt(sonuc.veri),
    kayitBulundu: true,
    otomatikOlusturuldu: false,
    baglantiHatasi: false,
  };
}

export async function yemekAboneligiAyarlariniKaydet(
  ayarlar: YemekAboneligiAyarlari
): Promise<boolean> {
  const temiz = {
    ...abonelikAyarlariNormalizeEt(ayarlar as unknown as Record<string, any>),
    guncellenme_tarihi: new Date().toISOString(),
  };
  return mariaDbBelgeKaydet(ABONELIK_AYAR_KOLEKSIYON, ABONELIK_AYAR_BELGE_ID, temiz, true);
}

export async function abonelikProgramlariniGetir(): Promise<{
  programlar: AbonelikProgrami[];
  hata: string | null;
}> {
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=abonelik_programlari_getir`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({}),
      cache: 'no-store',
    });
    const json = await yanit.json().catch(() => null);
    if (!yanit.ok || json?.durum === 'hata') {
      return {
        programlar: [],
        hata: String(json?.mesaj || `Abonelik programları yüklenemedi (HTTP ${yanit.status})`),
      };
    }

    const hamListe = Array.isArray(json?.programlar)
      ? json.programlar
      : Array.isArray(json?.veriler)
      ? json.veriler
      : Array.isArray(json?.data)
      ? json.data
      : [];

    const cozulmus = hamListe
      .map(programiCoz)
      .filter((p: AbonelikProgrami | null): p is AbonelikProgrami => Boolean(p));

    return { programlar: cozulmus, hata: null };
  } catch (err: any) {
    return {
      programlar: [],
      hata: err?.message || 'Sunucuya erişilemedi.',
    };
  }
}

export async function abonelikDurumunuGuncelle(param: {
  program_id: string;
  durum: PatronMudahaleDurumu;
  mutfak_notu: string;
}): Promise<{ basarili: boolean; mesaj: string }> {
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=abonelik_durum_guncelle`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({
        program_id: param.program_id,
        durum: param.durum,
        mutfak_notu: param.mutfak_notu.trim(),
      }),
    });
    const json = await yanit.json().catch(() => null);
    if (yanit.ok && json?.durum === 'basarili') {
      return {
        basarili: true,
        mesaj: String(json?.mesaj || 'Abonelik program durumu güncellendi.'),
      };
    }
    return {
      basarili: false,
      mesaj: String(json?.mesaj || `Güncelleme başarısız (HTTP ${yanit.status})`),
    };
  } catch (err: any) {
    return {
      basarili: false,
      mesaj: err?.message || 'Sunucu bağlantı hatası.',
    };
  }
}
