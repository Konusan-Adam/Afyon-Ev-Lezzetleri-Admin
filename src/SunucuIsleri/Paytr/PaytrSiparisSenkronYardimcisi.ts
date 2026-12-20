import {
  mariaDbBelgeEkle,
  mariaDbBelgeGetirDetayli,
  mariaDbBelgeKaydet,
} from '../../veritabani/MariaDbServisi';

export interface PaytrVeritabaniAyari {
  onlineOdemeAktif: boolean;
  testModu: boolean;
  taksitAktif: boolean;
  maksimumTaksit: number;
  demoSimulasyonAktif: boolean;
}

const VARSAYILAN_AYAR: PaytrVeritabaniAyari = {
  onlineOdemeAktif: true,
  testModu: true,
  taksitAktif: true,
  maksimumTaksit: 0,
  demoSimulasyonAktif: true,
};

let ayarOnbellegi: { veri: PaytrVeritabaniAyari; zaman: number } | null = null;
const AYAR_ONBELLEK_MS = 60_000;

export async function paytrOperasyonAyariniGetir(): Promise<PaytrVeritabaniAyari> {
  if (ayarOnbellegi && Date.now() - ayarOnbellegi.zaman < AYAR_ONBELLEK_MS) {
    return ayarOnbellegi.veri;
  }
  try {
    const sonuc = await mariaDbBelgeGetirDetayli<Partial<PaytrVeritabaniAyari>>(
      'genel_ayarlar',
      'paytr_ayarlari'
    );
    const veri = sonuc.veri ? { ...VARSAYILAN_AYAR, ...sonuc.veri } : VARSAYILAN_AYAR;
    ayarOnbellegi = { veri, zaman: Date.now() };
    return veri;
  } catch {
    return ayarOnbellegi?.veri || VARSAYILAN_AYAR;
  }
}

export async function siparisOdemeDurumunuGuncelle(param: {
  siparisId?: string;
  koleksiyon?: 'siparisler' | 'sube_siparisleri';
  alanlar: Record<string, unknown>;
}): Promise<boolean> {
  const siparisId = String(param.siparisId || '').trim();
  if (!siparisId) return true;

  const hedefler: string[] = param.koleksiyon
    ? [param.koleksiyon, 'tamamlanan_siparisler']
    : ['siparisler', 'sube_siparisleri', 'tamamlanan_siparisler'];

  let basarili = true;
  for (const tablo of hedefler) {
    const sonuc = await mariaDbBelgeGetirDetayli<Record<string, any>>(tablo, siparisId);
    if (sonuc.baglantiHatasi) {
      basarili = false;
      break;
    }
    if (sonuc.veri) {
      const kayitOk = await mariaDbBelgeKaydet(
        tablo,
        siparisId,
        {
          ...param.alanlar,
          guncellenme_tarihi: new Date().toISOString(),
        },
        true
      );
      if (!kayitOk) basarili = false;
    }
  }
  return basarili;
}

export async function yonetimPaytrBildirimiYaz(
  baslik: string,
  detay: string,
  siparisId?: string
): Promise<void> {
  await mariaDbBelgeEkle('patron_bildirimleri', {
    tur: 'iade_talebi',
    baslik,
    detay,
    ilgili_id: siparisId || '',
    okundu_mu: false,
    olusturma_tarihi: new Date().toISOString(),
  }).catch(() => {});
}
