import {
  mariaDbBelgeGetirDetayli,
  mariaDbBelgeKaydet,
} from '@/src/veritabani/MariaDbServisi';

export const IS_ORTAGI_AYAR_KOLEKSIYON = 'genel_ayarlar';
export const IS_ORTAGI_AYAR_BELGE_ID = 'is_ortagi_basvuru_ayarlari';

export interface IsOrtagiBasvuruAyarlari {
  aktif_mi: boolean;
  guncellenme_tarihi?: string;
}

export const VARSAYILAN_IS_ORTAGI_AYARLARI: IsOrtagiBasvuruAyarlari = {
  aktif_mi: true,
};

function aktifMiCoz(deger: unknown, varsayilan = true): boolean {
  if (typeof deger === 'boolean') return deger;
  if (deger === 0 || deger === '0' || deger === 'false') return false;
  if (deger === 1 || deger === '1' || deger === 'true') return true;
  return varsayilan;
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
      aktif_mi: true,
      guncellenme_tarihi: new Date().toISOString(),
    };
    const kaydedildi = await mariaDbBelgeKaydet(
      IS_ORTAGI_AYAR_KOLEKSIYON,
      IS_ORTAGI_AYAR_BELGE_ID,
      varsayilan,
      true
    );
    return {
      ayar: varsayilan,
      baglantiHatasi: false,
      otomatikOlusturuldu: kaydedildi,
    };
  }

  return {
    ayar: {
      aktif_mi: aktifMiCoz(sonuc.veri.aktif_mi, true),
      guncellenme_tarihi: sonuc.veri.guncellenme_tarihi
        ? String(sonuc.veri.guncellenme_tarihi)
        : undefined,
    },
    baglantiHatasi: false,
    otomatikOlusturuldu: false,
  };
}

export async function isOrtagiBasvuruAyariniKaydet(
  aktifMi: boolean
): Promise<{ basarili: boolean; ayar: IsOrtagiBasvuruAyarlari }> {
  const yeni: IsOrtagiBasvuruAyarlari = {
    aktif_mi: Boolean(aktifMi),
    guncellenme_tarihi: new Date().toISOString(),
  };
  const basarili = await mariaDbBelgeKaydet(
    IS_ORTAGI_AYAR_KOLEKSIYON,
    IS_ORTAGI_AYAR_BELGE_ID,
    yeni,
    true
  );
  return { basarili, ayar: yeni };
}
