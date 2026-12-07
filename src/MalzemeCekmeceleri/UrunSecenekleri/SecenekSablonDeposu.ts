import { SecenekGrubu } from './UrunSecenekleriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import {
  koleksiyonuCanliDinle,
  belgeKaydet,
  belgeSil,
} from '@/src/veritabani/FirebaseKoleksiyonServisi';

export interface VaryasyonSablonu {
  id?: string;
  kimlik?: string;
  baslik: string;
  kategori: string;
  aciklama?: string;
  secenek_gruplari: SecenekGrubu[];
  [key: string]: any;
}

const SABLON_DEPO_ANAHTARI = 'afyon_ev_lezzetleri_varyasyon_sablonlari_v1';
const KOLEKSIYON_ADI = 'varyasyon_sablonlari';

function yerelSablonlariYaz(liste: VaryasyonSablonu[]) {
  try {
    localStorage.setItem(SABLON_DEPO_ANAHTARI, JSON.stringify(liste));
  } catch {
    // Depolama hatası durumunda tolerans
  }
}

export function varyasyonSablonlariniGetir(): VaryasyonSablonu[] {
  try {
    const veri = localStorage.getItem(SABLON_DEPO_ANAHTARI);
    if (veri) {
      return JSON.parse(veri);
    }
  } catch {
    // Depolama hatası durumunda tolerans
  }
  return [];
}

export function varyasyonSablonlariniCanliDinle(
  geriCagirim: (sablonlar: VaryasyonSablonu[]) => void
): () => void {
  if (!canliFirebaseAktifMi()) {
    geriCagirim(varyasyonSablonlariniGetir());
    return () => {};
  }

  return koleksiyonuCanliDinle<VaryasyonSablonu>(KOLEKSIYON_ADI, (liste) => {
    const normalizeListe = (liste || []).map((s) => ({
      ...s,
      id: s.id || s.kimlik,
      kimlik: s.kimlik || s.id,
      secenek_gruplari: Array.isArray(s.secenek_gruplari) ? s.secenek_gruplari : [],
    }));
    yerelSablonlariYaz(normalizeListe);
    geriCagirim(normalizeListe);
  });
}

export async function sablonKaydet(sablon: VaryasyonSablonu): Promise<boolean> {
  const kimlik = String(sablon.kimlik || sablon.id || `sablon_${Date.now()}`);
  const temizSablon: VaryasyonSablonu = {
    ...sablon,
    id: kimlik,
    kimlik,
  };

  const mevcut = varyasyonSablonlariniGetir();
  const index = mevcut.findIndex((s) => (s.kimlik || s.id) === kimlik);
  let guncel: VaryasyonSablonu[];
  if (index >= 0) {
    guncel = [...mevcut];
    guncel[index] = temizSablon;
  } else {
    guncel = [temizSablon, ...mevcut];
  }
  yerelSablonlariYaz(guncel);

  if (canliFirebaseAktifMi()) {
    return await belgeKaydet(KOLEKSIYON_ADI, kimlik, {
      ...temizSablon,
      guncellenme_tarihi: new Date().toISOString(),
    });
  }
  return true;
}

export async function sablonSil(sablonKimlik: string): Promise<boolean> {
  const mevcut = varyasyonSablonlariniGetir();
  const guncel = mevcut.filter((s) => (s.kimlik || s.id) !== sablonKimlik);
  yerelSablonlariYaz(guncel);

  if (canliFirebaseAktifMi() && sablonKimlik) {
    return await belgeSil(KOLEKSIYON_ADI, sablonKimlik);
  }
  return true;
}

