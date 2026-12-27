import {
  MYSQL_API_URL,
  mariaDbBelgeGetirDetayli,
  phpApiBasliklariniOlustur,
} from '@/src/veritabani/MariaDbServisi';

export const IS_ORTAGI_AYAR_KOLEKSIYON = 'genel_ayarlar';
export const IS_ORTAGI_AYAR_BELGE_ID = 'is_ortagi_basvuru_ayarlari';

export type IsOrtagiAfisTemasi = 'mor_altin' | 'koyu_zumrut' | 'gece_kehribar';

export interface IsOrtagiBasvuruAyarlari {
  aktif_mi: boolean;
  tema: IsOrtagiAfisTemasi;
  rozet_metni: string;
  alt_etiket: string;
  baslik: string;
  aciklama: string;
  buton_metni: string;
  paylas_buton_metni: string;
  paylas_baslik: string;
  paylas_metni: string;
  form_aciklama: string;
  kapali_mesaji: string;
  guncellenme_tarihi?: string;
}

export const IS_ORTAGI_TEMA_SECENEKLERI: {
  id: IsOrtagiAfisTemasi;
  etiket: string;
  aciklama: string;
  onizlemeGradient: string;
  vurguRenk: string;
}[] = [
  {
    id: 'mor_altin',
    etiket: 'Mor & Altın',
    aciklama: 'Markanın klasik asil mor ve kehribar altın görünümü',
    onizlemeGradient: 'from-[#2A0B35] via-[#4A1259] to-[#1A0622]',
    vurguRenk: 'border-amber-400/60 bg-amber-500 text-purple-950',
  },
  {
    id: 'koyu_zumrut',
    etiket: 'Koyu Zümrüt',
    aciklama: 'Doğal ev yapımı lezzet vurgulu koyu zümrüt yeşili',
    onizlemeGradient: 'from-[#062820] via-[#0B4235] to-[#041A15]',
    vurguRenk: 'border-emerald-400/60 bg-emerald-400 text-emerald-950',
  },
  {
    id: 'gece_kehribar',
    etiket: 'Gece Kehribar',
    aciklama: 'Sıcak fırın ve bakır tonlarında gece kehribar teması',
    onizlemeGradient: 'from-[#1F1006] via-[#3D1E0A] to-[#120903]',
    vurguRenk: 'border-orange-400/60 bg-amber-400 text-stone-950',
  },
];

export const VARSAYILAN_IS_ORTAGI_AYARLARI: IsOrtagiBasvuruAyarlari = {
  aktif_mi: true,
  tema: 'mor_altin',
  rozet_metni: 'Aramıza Katılın',
  alt_etiket: 'Ev Mutfağı, Kadın Girişimciler ve İşletmeler',
  baslik: 'Afyon Lezzet Ailemize Mutfak & İş Ortağı Olarak Katılın',
  aciklama:
    'Evinizde veya işletmenizde özenle hazırladığınız yöresel yemekleri ve ev lezzetlerini Afyonkarahisarlı müşterilerimize güvenle ulaştırın.',
  buton_metni: 'Hemen Başvur',
  paylas_buton_metni: 'Paylaş',
  paylas_baslik: 'Afyon Ev Lezzetleri — Mutfak & İş Ortağı Başvurusu',
  paylas_metni:
    'Afyon Ev Lezzetleri ailesinde sen de yerini al! Ev mutfağını veya işletmeni ekle, yöresel lezzetlerini binlerce müşteriye ulaştır.',
  form_aciklama:
    'Başvurunuzu eksiksiz doldurun; ekibimiz en kısa sürede sizinle iletişime geçerek mutfak veya iş ortaklığı sürecinizi başlatsın.',
  kapali_mesaji:
    'İş ortaklığı ve mutfak başvurularımız şu an geçici olarak durdurulmuştur. Yeni başvuru dönemi açıldığında buradan duyurulacaktır.',
};

function aktifMiCoz(deger: unknown, varsayilan = true): boolean {
  if (typeof deger === 'boolean') return deger;
  if (deger === 0 || deger === '0' || deger === 'false') return false;
  if (deger === 1 || deger === '1' || deger === 'true') return true;
  return varsayilan;
}

function temaCoz(deger: unknown): IsOrtagiAfisTemasi {
  const metin = String(deger || '').trim();
  if (metin === 'koyu_zumrut' || metin === 'gece_kehribar' || metin === 'mor_altin') {
    return metin;
  }
  return VARSAYILAN_IS_ORTAGI_AYARLARI.tema;
}

function metinCoz(
  hamVeri: Record<string, any>,
  anahtar: keyof Omit<IsOrtagiBasvuruAyarlari, 'aktif_mi' | 'tema' | 'guncellenme_tarihi'>,
  bosIzinVer = false
): string {
  if (Object.prototype.hasOwnProperty.call(hamVeri, anahtar)) {
    const ham = hamVeri[anahtar];
    if (ham !== undefined && ham !== null) {
      const metin = String(ham);
      if (bosIzinVer || metin.trim() !== '') {
        return metin;
      }
    }
  }
  return VARSAYILAN_IS_ORTAGI_AYARLARI[anahtar];
}

export function isOrtagiBasvuruAyariniNormalizeEt(
  hamVeri?: Record<string, any> | null
): IsOrtagiBasvuruAyarlari {
  if (!hamVeri || typeof hamVeri !== 'object') {
    return { ...VARSAYILAN_IS_ORTAGI_AYARLARI };
  }

  return {
    aktif_mi: aktifMiCoz(hamVeri.aktif_mi, VARSAYILAN_IS_ORTAGI_AYARLARI.aktif_mi),
    tema: temaCoz(hamVeri.tema),
    rozet_metni: metinCoz(hamVeri, 'rozet_metni', true),
    alt_etiket: metinCoz(hamVeri, 'alt_etiket', true),
    baslik: metinCoz(hamVeri, 'baslik'),
    aciklama: metinCoz(hamVeri, 'aciklama'),
    buton_metni: metinCoz(hamVeri, 'buton_metni'),
    paylas_buton_metni: metinCoz(hamVeri, 'paylas_buton_metni'),
    paylas_baslik: metinCoz(hamVeri, 'paylas_baslik'),
    paylas_metni: metinCoz(hamVeri, 'paylas_metni'),
    form_aciklama: metinCoz(hamVeri, 'form_aciklama'),
    kapali_mesaji: metinCoz(hamVeri, 'kapali_mesaji'),
    guncellenme_tarihi: hamVeri.guncellenme_tarihi
      ? String(hamVeri.guncellenme_tarihi)
      : undefined,
  };
}

export async function isOrtagiBasvuruAyariniGetirVeyaOlustur(): Promise<{
  ayar: IsOrtagiBasvuruAyarlari;
  baglantiHatasi: boolean;
  otomatikOlusturuldu: boolean;
}> {
  const sonuc = await mariaDbBelgeGetirDetayli<Record<string, any>>(
    IS_ORTAGI_AYAR_KOLEKSIYON,
    IS_ORTAGI_AYAR_BELGE_ID
  );

  if (sonuc.baglantiHatasi) {
    return {
      ayar: { ...VARSAYILAN_IS_ORTAGI_AYARLARI },
      baglantiHatasi: true,
      otomatikOlusturuldu: false,
    };
  }

  if (!sonuc.veri) {
    const varsayilan: IsOrtagiBasvuruAyarlari = {
      ...VARSAYILAN_IS_ORTAGI_AYARLARI,
      guncellenme_tarihi: new Date().toISOString(),
    };
    const kayit = await isOrtagiBasvuruAyariniKaydet(varsayilan);
    return {
      ayar: kayit.ayar,
      baglantiHatasi: false,
      otomatikOlusturuldu: kayit.basarili,
    };
  }

  return {
    ayar: isOrtagiBasvuruAyariniNormalizeEt(sonuc.veri),
    baglantiHatasi: false,
    otomatikOlusturuldu: false,
  };
}

export async function isOrtagiBasvuruAyariniKaydet(
  girdi: Partial<IsOrtagiBasvuruAyarlari> | boolean
): Promise<{ basarili: boolean; ayar: IsOrtagiBasvuruAyarlari; mesaj?: string }> {
  const tamAyar: IsOrtagiBasvuruAyarlari =
    typeof girdi === 'boolean'
      ? {
          ...VARSAYILAN_IS_ORTAGI_AYARLARI,
          aktif_mi: Boolean(girdi),
          guncellenme_tarihi: new Date().toISOString(),
        }
      : {
          ...VARSAYILAN_IS_ORTAGI_AYARLARI,
          ...girdi,
          aktif_mi: Boolean(girdi.aktif_mi ?? true),
          tema: temaCoz(girdi.tema),
          rozet_metni: String(girdi.rozet_metni ?? ''),
          alt_etiket: String(girdi.alt_etiket ?? ''),
          baslik: String(girdi.baslik ?? VARSAYILAN_IS_ORTAGI_AYARLARI.baslik),
          aciklama: String(girdi.aciklama ?? VARSAYILAN_IS_ORTAGI_AYARLARI.aciklama),
          buton_metni: String(girdi.buton_metni ?? VARSAYILAN_IS_ORTAGI_AYARLARI.buton_metni),
          paylas_buton_metni: String(
            girdi.paylas_buton_metni ?? VARSAYILAN_IS_ORTAGI_AYARLARI.paylas_buton_metni
          ),
          paylas_baslik: String(girdi.paylas_baslik ?? VARSAYILAN_IS_ORTAGI_AYARLARI.paylas_baslik),
          paylas_metni: String(girdi.paylas_metni ?? VARSAYILAN_IS_ORTAGI_AYARLARI.paylas_metni),
          form_aciklama: String(girdi.form_aciklama ?? VARSAYILAN_IS_ORTAGI_AYARLARI.form_aciklama),
          kapali_mesaji: String(girdi.kapali_mesaji ?? VARSAYILAN_IS_ORTAGI_AYARLARI.kapali_mesaji),
          guncellenme_tarihi: new Date().toISOString(),
        };

  try {
    const url = `${MYSQL_API_URL}?islem=belge_kaydet&koleksiyon=${encodeURIComponent(
      IS_ORTAGI_AYAR_KOLEKSIYON
    )}&belge_id=${encodeURIComponent(IS_ORTAGI_AYAR_BELGE_ID)}`;

    const govdeVeri = {
      id: IS_ORTAGI_AYAR_BELGE_ID,
      ...tamAyar,
    };

    const yanit = await fetch(url, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({
        koleksiyon: IS_ORTAGI_AYAR_KOLEKSIYON,
        belge_id: IS_ORTAGI_AYAR_BELGE_ID,
        veri: govdeVeri,
        merge: true,
      }),
    });

    const json = await yanit.json().catch(() => null);
    if (yanit.ok && json?.durum === 'basarili') {
      return {
        basarili: true,
        ayar: tamAyar,
        mesaj: String(json?.mesaj || 'Ayarlar başarıyla kaydedildi.'),
      };
    }

    return {
      basarili: false,
      ayar: tamAyar,
      mesaj: String(json?.mesaj || `Kayıt başarısız (HTTP ${yanit.status})`),
    };
  } catch (err: any) {
    return {
      basarili: false,
      ayar: tamAyar,
      mesaj: err?.message || 'Sunucu bağlantı hatası.',
    };
  }
}
