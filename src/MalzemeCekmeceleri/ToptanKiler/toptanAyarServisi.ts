import {
  MYSQL_API_URL,
  mariaDbBelgeGetirDetayli,
  phpApiBasliklariniOlustur,
} from '@/src/veritabani/MariaDbServisi';
import { type ToptanAyarlari } from './toptanTipleri';

export const TOPTAN_AYAR_KOLEKSIYON = 'genel_ayarlar';
export const TOPTAN_AYAR_BELGE_ID = 'toptan_ayarlari';

export const VARSAYILAN_TOPTAN_AYARLARI: ToptanAyarlari = {
  aktif_mi: true,
  header_serit_aktif: true,
  header_serit_baslik: 'Toptan Kiler · Un, Yağ, Şeker',
  header_serit_alt_metin:
    'Ev mutfakları ve aileler için çuval un, teneke yağ ve temel kiler ürünlerinde haftalık toptan fiyatlar.',
  header_buton_metni: 'Listeyi Gör',
  sayfa_baslik: 'Afyon Toptan Kiler Pazarı',
  sayfa_alt_baslik:
    'Üretici mutfaklar ve kalabalık sofralar için doğrudan tedarikçiden toptan un, sıvı yağ, şeker ve bakliyat ürünleri.',
  teslimat_gunu_etiketi: 'Her Cumartesi Teslimat',
  son_talep_etiketi: 'Son Talep: Cuma 18:00',
  teslimat_notu:
    'Cuma 18:00’e kadar iletilen toptan talepler Cumartesi gün içi adresinize veya mutfağınıza teslim edilir.',
  whatsapp_numarasi: '905000000000',
  min_siparis_notu:
    'Her üründe belirtilen en az talep adedi geçerlidir; karma çuval ve teneke talepleri WhatsApp hattından teyit edilir.',
};

function boolCoz(deger: unknown, varsayilan = true): boolean {
  if (typeof deger === 'boolean') return deger;
  if (deger === 0 || deger === '0' || deger === 'false') return false;
  if (deger === 1 || deger === '1' || deger === 'true') return true;
  return varsayilan;
}

function metinCoz(
  ham: Record<string, any>,
  anahtar: keyof Omit<ToptanAyarlari, 'aktif_mi' | 'header_serit_aktif' | 'guncellenme_tarihi'>
): string {
  const deger = ham[anahtar];
  if (deger !== undefined && deger !== null) {
    return String(deger);
  }
  return VARSAYILAN_TOPTAN_AYARLARI[anahtar];
}

export function toptanAyariniNormalizeEt(
  ham?: Record<string, any> | null
): ToptanAyarlari {
  if (!ham || typeof ham !== 'object') {
    return { ...VARSAYILAN_TOPTAN_AYARLARI };
  }

  return {
    aktif_mi: boolCoz(ham.aktif_mi, VARSAYILAN_TOPTAN_AYARLARI.aktif_mi),
    header_serit_aktif: boolCoz(
      ham.header_serit_aktif,
      VARSAYILAN_TOPTAN_AYARLARI.header_serit_aktif
    ),
    header_serit_baslik: metinCoz(ham, 'header_serit_baslik'),
    header_serit_alt_metin: metinCoz(ham, 'header_serit_alt_metin'),
    header_buton_metni: metinCoz(ham, 'header_buton_metni'),
    sayfa_baslik: metinCoz(ham, 'sayfa_baslik'),
    sayfa_alt_baslik: metinCoz(ham, 'sayfa_alt_baslik'),
    teslimat_gunu_etiketi: metinCoz(ham, 'teslimat_gunu_etiketi'),
    son_talep_etiketi: metinCoz(ham, 'son_talep_etiketi'),
    teslimat_notu: metinCoz(ham, 'teslimat_notu'),
    whatsapp_numarasi: metinCoz(ham, 'whatsapp_numarasi'),
    min_siparis_notu: metinCoz(ham, 'min_siparis_notu'),
    guncellenme_tarihi: ham.guncellenme_tarihi ? String(ham.guncellenme_tarihi) : undefined,
  };
}

export async function toptanAyariniGetir(): Promise<{
  ayar: ToptanAyarlari;
  baglantiHatasi: boolean;
}> {
  const sonuc = await mariaDbBelgeGetirDetayli<Record<string, any>>(
    TOPTAN_AYAR_KOLEKSIYON,
    TOPTAN_AYAR_BELGE_ID
  );

  if (sonuc.baglantiHatasi) {
    return {
      ayar: { ...VARSAYILAN_TOPTAN_AYARLARI },
      baglantiHatasi: true,
    };
  }

  return {
    ayar: toptanAyariniNormalizeEt(sonuc.veri),
    baglantiHatasi: false,
  };
}

export async function toptanAyariniKaydet(
  girdi: ToptanAyarlari
): Promise<{ basarili: boolean; ayar: ToptanAyarlari; mesaj: string }> {
  const temizAyar: ToptanAyarlari = {
    aktif_mi: Boolean(girdi.aktif_mi),
    header_serit_aktif: Boolean(girdi.header_serit_aktif),
    header_serit_baslik: String(girdi.header_serit_baslik ?? '').trim(),
    header_serit_alt_metin: String(girdi.header_serit_alt_metin ?? '').trim(),
    header_buton_metni: String(girdi.header_buton_metni ?? '').trim(),
    sayfa_baslik: String(girdi.sayfa_baslik ?? '').trim(),
    sayfa_alt_baslik: String(girdi.sayfa_alt_baslik ?? '').trim(),
    teslimat_gunu_etiketi: String(girdi.teslimat_gunu_etiketi ?? '').trim(),
    son_talep_etiketi: String(girdi.son_talep_etiketi ?? '').trim(),
    teslimat_notu: String(girdi.teslimat_notu ?? '').trim(),
    whatsapp_numarasi: String(girdi.whatsapp_numarasi ?? '').replace(/\s+/g, '').trim(),
    min_siparis_notu: String(girdi.min_siparis_notu ?? '').trim(),
    guncellenme_tarihi: new Date().toISOString(),
  };

  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=belge_kaydet`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({
        koleksiyon: TOPTAN_AYAR_KOLEKSIYON,
        belge_id: TOPTAN_AYAR_BELGE_ID,
        veri: {
          id: TOPTAN_AYAR_BELGE_ID,
          ...temizAyar,
        },
        merge: true,
      }),
    });

    const json = await yanit.json().catch(() => null);
    if (yanit.ok && json?.durum === 'basarili') {
      return {
        basarili: true,
        ayar: temizAyar,
        mesaj: String(json?.mesaj || 'Toptan Kiler ayarları başarıyla kaydedildi.'),
      };
    }

    return {
      basarili: false,
      ayar: temizAyar,
      mesaj: String(json?.mesaj || `Kayıt başarısız (HTTP ${yanit.status})`),
    };
  } catch (err: any) {
    return {
      basarili: false,
      ayar: temizAyar,
      mesaj: err?.message || 'Sunucu bağlantı hatası.',
    };
  }
}
