import {
  mariaDbBelgeGetirDetayli,
  mariaDbBelgeKaydet,
} from '@/src/veritabani/MariaDbServisi';
import {
  VARSAYILAN_TOPLU_SIPARIS_AYARLARI,
  type HazirTopluUrun,
  type OlcuKuraliAyari,
  type TopluOlcuBirimi,
  type TopluSiparisAyarlari,
} from './topluSiparisAyarTipleri';

export const TOPLU_AYAR_KOLEKSIYON = 'genel_ayarlar';
export const TOPLU_AYAR_BELGE_ID = 'toplu_siparis_ayarlari';

function sayiGuvenli(deger: unknown, varsayilan: number, min = 0, maks?: number): number {
  const n = Number(deger);
  if (!Number.isFinite(n)) return varsayilan;
  const alt = Math.max(min, n);
  return typeof maks === 'number' ? Math.min(maks, alt) : alt;
}

function hizliMiktarDizisi(ham: unknown, varsayilan: number[]): number[] {
  if (!Array.isArray(ham)) return varsayilan;
  const temiz = ham
    .map((x) => Number(x))
    .filter((n) => Number.isFinite(n) && n > 0);
  return temiz.length > 0 ? Array.from(new Set(temiz)).sort((a, b) => a - b) : varsayilan;
}

function olcuKuraliNormalizeEt(ham: any, varsayilan: OlcuKuraliAyari): OlcuKuraliAyari {
  if (!ham || typeof ham !== 'object') return { ...varsayilan };
  return {
    birimEtiketi: String(ham.birimEtiketi || varsayilan.birimEtiketi).trim(),
    standartAciklama: String(ham.standartAciklama || varsayilan.standartAciklama).trim(),
    minGramaj: String(ham.minGramaj || varsayilan.minGramaj).trim(),
    enAzMiktar: sayiGuvenli(ham.enAzMiktar, varsayilan.enAzMiktar, 1),
    artisAdimi: sayiGuvenli(ham.artisAdimi, varsayilan.artisAdimi, 1),
    hizliMiktarlar: hizliMiktarDizisi(ham.hizliMiktarlar, varsayilan.hizliMiktarlar),
    tahminiBirimFiyat: sayiGuvenli(ham.tahminiBirimFiyat, varsayilan.tahminiBirimFiyat, 0),
  };
}

function birimGuvenli(ham: unknown): TopluOlcuBirimi {
  const s = String(ham || 'adet').toLowerCase().trim();
  if (s === 'kg' || s === 'porsiyon' || s === 'adet') return s;
  return 'adet';
}

function hazirUrunleriNormalizeEt(ham: unknown): HazirTopluUrun[] {
  if (!Array.isArray(ham)) return VARSAYILAN_TOPLU_SIPARIS_AYARLARI.hazirUrunler;
  return ham
    .filter((u) => u && typeof u === 'object')
    .map((u: any, sira: number) => ({
      id: String(u.id || `hazir_urun_${Date.now()}_${sira}`),
      urunAdi: String(u.urunAdi || u.ad || 'Toplu Ürün').trim(),
      kategori: String(u.kategori || 'Genel').trim(),
      birim: birimGuvenli(u.birim),
      standartAciklama: String(u.standartAciklama || '').trim(),
      minGramaj: String(u.minGramaj || '').trim(),
      varsayilanBirimFiyat: sayiGuvenli(u.varsayilanBirimFiyat, 0, 0),
      enAzMiktar: sayiGuvenli(u.enAzMiktar, 1, 1),
      aktif_mi: u.aktif_mi !== false,
    }));
}

export function topluAyarlariNormalizeEt(ham: Record<string, any> | null | undefined): TopluSiparisAyarlari {
  const v = VARSAYILAN_TOPLU_SIPARIS_AYARLARI;
  if (!ham || typeof ham !== 'object') return structuredClone(v);

  const minPay = sayiGuvenli(ham.mutfakBasinaMinPayOrani, v.mutfakBasinaMinPayOrani, 1, 100);
  const maksPay = sayiGuvenli(ham.mutfakBasinaMaksPayOrani, v.mutfakBasinaMaksPayOrani, minPay, 100);
  const saatler = Array.isArray(ham.teslimSaatleri)
    ? ham.teslimSaatleri.map((s) => String(s || '').trim()).filter(Boolean)
    : v.teslimSaatleri;

  return {
    aktif_mi: ham.aktif_mi !== false,
    kartBaslik: String(ham.kartBaslik ?? v.kartBaslik),
    kartAltBaslik: String(ham.kartAltBaslik ?? v.kartAltBaslik),
    kartAciklama: String(ham.kartAciklama ?? v.kartAciklama),
    kartButonMetni: String(ham.kartButonMetni ?? v.kartButonMetni),
    kartRozetMetni: String(ham.kartRozetMetni ?? v.kartRozetMetni),
    modalBaslik: String(ham.modalBaslik ?? v.modalBaslik),
    modalAltBaslik: String(ham.modalAltBaslik ?? v.modalAltBaslik),
    onayKutusuMetni: String(ham.onayKutusuMetni ?? v.onayKutusuMetni),
    enAzGunOnceden: sayiGuvenli(ham.enAzGunOnceden, v.enAzGunOnceden, 0, 90),
    ihaleZamanAsimiSaat: sayiGuvenli(ham.ihaleZamanAsimiSaat, v.ihaleZamanAsimiSaat, 1, 168),
    komisyonOrani: sayiGuvenli(ham.komisyonOrani, v.komisyonOrani, 0, 100),
    teslimatToplamaUcreti: sayiGuvenli(ham.teslimatToplamaUcreti, v.teslimatToplamaUcreti, 0),
    mutfakBasinaMinPayOrani: minPay,
    mutfakBasinaMaksPayOrani: maksPay,
    vitrindenYemekSecimiAktif: ham.vitrindenYemekSecimiAktif !== false,
    teslimSaatleri: saatler.length > 0 ? saatler : [...v.teslimSaatleri],
    olcuKurallari: {
      adet: olcuKuraliNormalizeEt(ham.olcuKurallari?.adet, v.olcuKurallari.adet),
      kg: olcuKuraliNormalizeEt(ham.olcuKurallari?.kg, v.olcuKurallari.kg),
      porsiyon: olcuKuraliNormalizeEt(ham.olcuKurallari?.porsiyon, v.olcuKurallari.porsiyon),
    },
    hazirUrunler: hazirUrunleriNormalizeEt(ham.hazirUrunler),
    guncellenme_tarihi: ham.guncellenme_tarihi ? String(ham.guncellenme_tarihi) : undefined,
  };
}

export async function topluSiparisAyarlariniGetir(): Promise<{
  ayarlar: TopluSiparisAyarlari;
  kayitBulundu: boolean;
  baglantiHatasi: boolean;
}> {
  const sonuc = await mariaDbBelgeGetirDetayli<Record<string, any>>(
    TOPLU_AYAR_KOLEKSIYON,
    TOPLU_AYAR_BELGE_ID
  );
  if (sonuc.baglantiHatasi) {
    return {
      ayarlar: topluAyarlariNormalizeEt(null),
      kayitBulundu: false,
      baglantiHatasi: true,
    };
  }
  if (!sonuc.veri) {
    return {
      ayarlar: topluAyarlariNormalizeEt(null),
      kayitBulundu: false,
      baglantiHatasi: false,
    };
  }
  return {
    ayarlar: topluAyarlariNormalizeEt(sonuc.veri),
    kayitBulundu: true,
    baglantiHatasi: false,
  };
}

export async function topluSiparisAyarlariniKaydet(
  ayarlar: TopluSiparisAyarlari
): Promise<boolean> {
  const guncel: TopluSiparisAyarlari = {
    ...topluAyarlariNormalizeEt(ayarlar as unknown as Record<string, any>),
    guncellenme_tarihi: new Date().toISOString(),
  };
  return mariaDbBelgeKaydet(
    TOPLU_AYAR_KOLEKSIYON,
    TOPLU_AYAR_BELGE_ID,
    guncel as unknown as Record<string, any>,
    true
  );
}
