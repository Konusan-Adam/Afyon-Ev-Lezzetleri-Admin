import {
  MYSQL_API_URL,
  mariaDbBelgeGetirDetayli,
  phpApiBasliklariniOlustur,
} from '@/src/veritabani/MariaDbServisi';
import { type CanDostlarAyarlari } from './canDostlarTipleri';

export const CAN_DOSTLAR_AYAR_KOLEKSIYON = 'genel_ayarlar';
export const CAN_DOSTLAR_AYAR_BELGE_ID = 'can_dostlar_ayarlari';

export const VARSAYILAN_CAN_DOSTLAR_AYARLARI: CanDostlarAyarlari = {
  aktif_mi: true,
  footer_aktif_mi: true,
  komisyon_yuzdesi: 1,
  baslangic_fon_destegi: 0,
  footer_rozet: 'Afyon Can Dostlar',
  footer_baslik: 'Her Siparişte %1 Can Dostlar Tedavi Fonu',
  footer_aciklama:
    'Afyonkarahisar’daki yaralı sokak hayvanlarının veteriner tedavilerine destek olun, kayıp can dostlarımızı birlikte bulalım.',
  footer_ana_buton: 'Yaralı Hayvan Bildir',
  footer_ikincil_buton: 'Kayıp İlanlarını Gör',
  sayfa_baslik: 'Afyon Can Dostlar Dayanışma Ağı',
  sayfa_alt_baslik:
    'Her siparişten ayrılan %1 fon ile yaralı sokak hayvanlarının tedavisini üstleniyor, kayıp ilanlarını ücretsiz yayınlıyoruz.',
  neden_kurallar_baslik: 'Şeffaf Fon İlkeleri & Başvuru Kuralları',
  neden_kurallar_ozet:
    'Tüm tedavi başvuruları veteriner faturası ve fotoğraf doğrulaması sonrası onaylanır; yapılan her ödeme dekontuyla birlikte şeffaf olarak paylaşılır.',
};

function boolCoz(deger: unknown, varsayilan = true): boolean {
  if (typeof deger === 'boolean') return deger;
  if (deger === 0 || deger === '0' || deger === 'false') return false;
  if (deger === 1 || deger === '1' || deger === 'true') return true;
  return varsayilan;
}

function sayiCoz(deger: unknown, varsayilan: number): number {
  if (deger === '' || deger === null || deger === undefined) return varsayilan;
  const donusmus = Number(deger);
  return Number.isFinite(donusmus) && donusmus >= 0 ? donusmus : varsayilan;
}

function metinCoz(
  ham: Record<string, any>,
  anahtar: keyof Omit<
    CanDostlarAyarlari,
    'aktif_mi' | 'footer_aktif_mi' | 'komisyon_yuzdesi' | 'baslangic_fon_destegi' | 'guncellenme_tarihi'
  >
): string {
  const deger = ham[anahtar];
  if (deger !== undefined && deger !== null && String(deger).trim() !== '') {
    return String(deger);
  }
  return VARSAYILAN_CAN_DOSTLAR_AYARLARI[anahtar];
}

export function canDostlarAyariniNormalizeEt(
  ham?: Record<string, any> | null
): CanDostlarAyarlari {
  if (!ham || typeof ham !== 'object') {
    return { ...VARSAYILAN_CAN_DOSTLAR_AYARLARI };
  }

  return {
    aktif_mi: boolCoz(ham.aktif_mi, VARSAYILAN_CAN_DOSTLAR_AYARLARI.aktif_mi),
    footer_aktif_mi: boolCoz(ham.footer_aktif_mi, VARSAYILAN_CAN_DOSTLAR_AYARLARI.footer_aktif_mi),
    komisyon_yuzdesi: sayiCoz(
      ham.komisyon_yuzdesi,
      VARSAYILAN_CAN_DOSTLAR_AYARLARI.komisyon_yuzdesi
    ),
    baslangic_fon_destegi: sayiCoz(
      ham.baslangic_fon_destegi,
      VARSAYILAN_CAN_DOSTLAR_AYARLARI.baslangic_fon_destegi
    ),
    footer_rozet: metinCoz(ham, 'footer_rozet'),
    footer_baslik: metinCoz(ham, 'footer_baslik'),
    footer_aciklama: metinCoz(ham, 'footer_aciklama'),
    footer_ana_buton: metinCoz(ham, 'footer_ana_buton'),
    footer_ikincil_buton: metinCoz(ham, 'footer_ikincil_buton'),
    sayfa_baslik: metinCoz(ham, 'sayfa_baslik'),
    sayfa_alt_baslik: metinCoz(ham, 'sayfa_alt_baslik'),
    neden_kurallar_baslik: metinCoz(ham, 'neden_kurallar_baslik'),
    neden_kurallar_ozet: metinCoz(ham, 'neden_kurallar_ozet'),
    guncellenme_tarihi: ham.guncellenme_tarihi ? String(ham.guncellenme_tarihi) : undefined,
  };
}

export async function canDostlarAyariniGetir(): Promise<{
  ayar: CanDostlarAyarlari;
  baglantiHatasi: boolean;
}> {
  const sonuc = await mariaDbBelgeGetirDetayli<Record<string, any>>(
    CAN_DOSTLAR_AYAR_KOLEKSIYON,
    CAN_DOSTLAR_AYAR_BELGE_ID
  );

  if (sonuc.baglantiHatasi) {
    return {
      ayar: { ...VARSAYILAN_CAN_DOSTLAR_AYARLARI },
      baglantiHatasi: true,
    };
  }

  return {
    ayar: canDostlarAyariniNormalizeEt(sonuc.veri),
    baglantiHatasi: false,
  };
}

export async function canDostlarAyariniKaydet(
  girdi: CanDostlarAyarlari
): Promise<{ basarili: boolean; ayar: CanDostlarAyarlari; mesaj: string }> {
  const temizAyar: CanDostlarAyarlari = {
    ...girdi,
    aktif_mi: Boolean(girdi.aktif_mi),
    footer_aktif_mi: Boolean(girdi.footer_aktif_mi),
    komisyon_yuzdesi: sayiCoz(girdi.komisyon_yuzdesi, 1),
    baslangic_fon_destegi: sayiCoz(girdi.baslangic_fon_destegi, 0),
    footer_rozet: String(girdi.footer_rozet ?? '').trim(),
    footer_baslik: String(girdi.footer_baslik ?? '').trim(),
    footer_aciklama: String(girdi.footer_aciklama ?? '').trim(),
    footer_ana_buton: String(girdi.footer_ana_buton ?? '').trim(),
    footer_ikincil_buton: String(girdi.footer_ikincil_buton ?? '').trim(),
    sayfa_baslik: String(girdi.sayfa_baslik ?? '').trim(),
    sayfa_alt_baslik: String(girdi.sayfa_alt_baslik ?? '').trim(),
    neden_kurallar_baslik: String(girdi.neden_kurallar_baslik ?? '').trim(),
    neden_kurallar_ozet: String(girdi.neden_kurallar_ozet ?? '').trim(),
    guncellenme_tarihi: new Date().toISOString(),
  };

  try {
    const url = `${MYSQL_API_URL}?islem=belge_kaydet&koleksiyon=${encodeURIComponent(
      CAN_DOSTLAR_AYAR_KOLEKSIYON
    )}&belge_id=${encodeURIComponent(CAN_DOSTLAR_AYAR_BELGE_ID)}`;

    const yanit = await fetch(url, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({
        koleksiyon: CAN_DOSTLAR_AYAR_KOLEKSIYON,
        belge_id: CAN_DOSTLAR_AYAR_BELGE_ID,
        veri: {
          id: CAN_DOSTLAR_AYAR_BELGE_ID,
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
        mesaj: String(json?.mesaj || 'Can Dostlar ayarları başarıyla kaydedildi.'),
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
