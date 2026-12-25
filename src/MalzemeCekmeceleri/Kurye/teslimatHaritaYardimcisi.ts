import { koordinatGecerliMi } from './kuryeKonumYardimcisi';

export interface TeslimatHaritaHedefi {
  enlem: number;
  boylam: number;
}

export interface SiparisSureDurumu {
  gecenDakika: number;
  esikDakika: number;
  geciktiMi: boolean;
  etiketMetni: string;
}

function sayiOku(deger: unknown): number | undefined {
  if (deger === null || deger === undefined || deger === '') return undefined;
  const sayi = Number(deger);
  return Number.isFinite(sayi) ? sayi : undefined;
}

function nesnedenKonumCoz(nesne: any): TeslimatHaritaHedefi | null {
  if (!nesne || typeof nesne !== 'object') return null;
  const enlem = sayiOku(nesne.enlem ?? nesne.lat ?? nesne.latitude);
  const boylam = sayiOku(nesne.boylam ?? nesne.lng ?? nesne.lon ?? nesne.longitude);
  if (koordinatGecerliMi(enlem, boylam)) {
    return { enlem: enlem as number, boylam: boylam as number };
  }
  return null;
}

export function siparisTeslimatKonumuBul(siparis: any): TeslimatHaritaHedefi | null {
  if (!siparis || typeof siparis !== 'object') return null;

  const dogrudanCiftler: Array<[unknown, unknown]> = [
    [siparis.teslimat_enlem, siparis.teslimat_boylam],
    [siparis.musteri_enlem, siparis.musteri_boylam],
    [siparis.hedef_enlem, siparis.hedef_boylam],
    [siparis.adres_enlem, siparis.adres_boylam],
    [siparis.teslimat_lat, siparis.teslimat_lng],
    [siparis.musteri_lat, siparis.musteri_lng],
    [siparis.enlem, siparis.boylam],
    [siparis.lat, siparis.lng],
  ];

  for (const [e, b] of dogrudanCiftler) {
    const enlem = sayiOku(e);
    const boylam = sayiOku(b);
    if (koordinatGecerliMi(enlem, boylam)) {
      return { enlem: enlem as number, boylam: boylam as number };
    }
  }

  const altNesneler = [
    siparis.teslimat_konumu,
    siparis.teslimatKonumu,
    siparis.musteri_konum,
    siparis.musteriKonum,
    siparis.teslimat_adresi,
    siparis.teslimatAdresi,
    siparis.konum,
  ];

  for (const alt of altNesneler) {
    const bulunan = nesnedenKonumCoz(alt);
    if (bulunan) return bulunan;
  }

  return null;
}

export function ikiNoktaArasiMetreHesapla(
  enlem1: number,
  boylam1: number,
  enlem2: number,
  boylam2: number
): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dEnlem = rad(enlem2 - enlem1);
  const dBoylam = rad(boylam2 - boylam1);
  const a =
    Math.sin(dEnlem / 2) * Math.sin(dEnlem / 2) +
    Math.cos(rad(enlem1)) *
      Math.cos(rad(enlem2)) *
      Math.sin(dBoylam / 2) *
      Math.sin(dBoylam / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function mesafeFormatla(metre: number): string {
  if (!Number.isFinite(metre) || metre < 0) return '';
  if (metre < 1000) return `${Math.round(metre)} m`;
  return `${(metre / 1000).toFixed(1)} km`;
}

export function siparisGecikmeDurumuHesapla(
  siparis: any,
  simdiMs: number
): SiparisSureDurumu | null {
  if (!siparis || typeof siparis !== 'object') return null;

  const baslangicAday =
    siparis.kuryeye_teslim_tarihi ||
    siparis.yola_cikis_tarihi ||
    siparis.teslimat_baslangic ||
    siparis.olusturma_tarihi;

  if (!baslangicAday) return null;

  const baslangicMs =
    typeof baslangicAday === 'number'
      ? baslangicAday > 1_000_000_000_000
        ? baslangicAday
        : baslangicAday * 1000
      : Date.parse(String(baslangicAday).trim());

  if (!Number.isFinite(baslangicMs) || baslangicMs <= 0) return null;

  const gecenDakika = Math.max(0, Math.floor((simdiMs - baslangicMs) / 60_000));
  const tahmini = Number(siparis.kurye_tahmini_dakika || siparis.tahmini_teslimat_dakika || 0);
  const esikDakika = tahmini >= 15 && tahmini <= 90 ? Math.max(25, tahmini + 5) : 25;
  const geciktiMi = gecenDakika >= esikDakika;

  return {
    gecenDakika,
    esikDakika,
    geciktiMi,
    etiketMetni: geciktiMi ? `⚠️ ${gecenDakika} dk geçti (Gecikti)` : `${gecenDakika} dk yolda`,
  };
}
