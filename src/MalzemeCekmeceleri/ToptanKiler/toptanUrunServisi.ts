import {
  MYSQL_API_URL,
  mariaDbKoleksiyonGetirDetayli,
  phpApiBasliklariniOlustur,
} from '@/src/veritabani/MariaDbServisi';
import {
  type ToptanStokDurumu,
  type ToptanUrunFormVerisi,
  type ToptanUrunKaydi,
} from './toptanTipleri';

export const TOPTAN_URUNLER_KOLEKSIYON = 'toptan_urunler';

function boolCoz(deger: unknown, varsayilan = true): boolean {
  if (typeof deger === 'boolean') return deger;
  if (deger === 0 || deger === '0' || deger === 'false') return false;
  if (deger === 1 || deger === '1' || deger === 'true') return true;
  return varsayilan;
}

function stokDurumuCoz(deger: unknown): ToptanStokDurumu {
  const temiz = String(deger || 'acik').trim().toLowerCase();
  if (temiz === 'sinirli') return 'sinirli';
  if (temiz === 'tukendi') return 'tukendi';
  return 'acik';
}

function sayiCoz(deger: unknown, varsayilan = 0): number {
  const s = Number(deger);
  return Number.isFinite(s) && s >= 0 ? s : varsayilan;
}

export function toptanUrunuNormalizeEt(ham: any, siraIndeksi = 0): ToptanUrunKaydi {
  const hamPiyasa = ham?.piyasa_fiyati;
  const piyasaSayi =
    hamPiyasa !== undefined && hamPiyasa !== null && hamPiyasa !== ''
      ? Number(hamPiyasa)
      : null;

  return {
    id: String(ham?.id || ham?.belge_id || `toptan_${siraIndeksi}`),
    ad: String(ham?.ad || '').trim(),
    kategori: String(ham?.kategori || 'Un & Tahıl').trim(),
    marka: String(ham?.marka || '').trim(),
    ambalaj_birim: String(ham?.ambalaj_birim || '').trim(),
    birim_agirlik: String(ham?.birim_agirlik || '').trim(),
    birim_fiyat_notu: String(ham?.birim_fiyat_notu || '').trim(),
    fiyat: sayiCoz(ham?.fiyat, 0),
    piyasa_fiyati: piyasaSayi && Number.isFinite(piyasaSayi) && piyasaSayi > 0 ? piyasaSayi : null,
    min_adet: Math.max(1, Math.round(sayiCoz(ham?.min_adet, 1))),
    stok_durumu: stokDurumuCoz(ham?.stok_durumu),
    aciklama: String(ham?.aciklama || '').trim(),
    gorsel_url: String(ham?.gorsel_url || '').trim(),
    sira: Math.max(0, Math.round(sayiCoz(ham?.sira, siraIndeksi + 1))),
    aktif_mi: boolCoz(ham?.aktif_mi, true),
    olusturma_tarihi: ham?.olusturma_tarihi ? String(ham.olusturma_tarihi) : undefined,
    guncellenme_tarihi: ham?.guncellenme_tarihi ? String(ham.guncellenme_tarihi) : undefined,
  };
}

export function toptanUrunleriSirala(liste: ToptanUrunKaydi[]): ToptanUrunKaydi[] {
  return [...liste].sort((a, b) => {
    const siraFarki = (a.sira ?? 999) - (b.sira ?? 999);
    if (siraFarki !== 0) return siraFarki;
    return a.ad.localeCompare(b.ad, 'tr-TR');
  });
}

export async function toptanUrunleriGetir(): Promise<{
  urunler: ToptanUrunKaydi[];
  hata: boolean;
}> {
  const sonuc = await mariaDbKoleksiyonGetirDetayli<any>(TOPTAN_URUNLER_KOLEKSIYON, 1000);
  if (sonuc.hataOlustu) {
    return { urunler: [], hata: true };
  }
  const normaller = sonuc.veriler.map((kayit, idx) => toptanUrunuNormalizeEt(kayit, idx));
  return { urunler: toptanUrunleriSirala(normaller), hata: false };
}

export async function toptanUrunKaydet(
  form: ToptanUrunFormVerisi
): Promise<{ basarili: boolean; urun?: ToptanUrunKaydi; mesaj: string }> {
  const temizAd = String(form.ad || '').trim();
  if (!temizAd) {
    return { basarili: false, mesaj: 'Ürün adı zorunludur.' };
  }

  const belgeId =
    String(form.id || '').trim() ||
    `toptan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const simdi = new Date().toISOString();
  const piyasa =
    form.piyasa_fiyati !== undefined &&
    form.piyasa_fiyati !== null &&
    Number(form.piyasa_fiyati) > 0
      ? Number(form.piyasa_fiyati)
      : null;

  const veri: ToptanUrunKaydi = {
    id: belgeId,
    ad: temizAd,
    kategori: String(form.kategori || 'Un & Tahıl').trim() || 'Un & Tahıl',
    marka: String(form.marka || '').trim(),
    ambalaj_birim: String(form.ambalaj_birim || '').trim(),
    birim_agirlik: String(form.birim_agirlik || '').trim(),
    birim_fiyat_notu: String(form.birim_fiyat_notu || '').trim(),
    fiyat: Math.max(0, Number(form.fiyat) || 0),
    piyasa_fiyati: piyasa,
    min_adet: Math.max(1, Math.round(Number(form.min_adet) || 1)),
    stok_durumu: stokDurumuCoz(form.stok_durumu),
    aciklama: String(form.aciklama || '').trim(),
    gorsel_url: String(form.gorsel_url || '').trim(),
    sira: Math.max(0, Math.round(Number(form.sira) || 1)),
    aktif_mi: Boolean(form.aktif_mi),
    guncellenme_tarihi: simdi,
  };

  if (!form.id) {
    veri.olusturma_tarihi = simdi;
  }

  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=belge_kaydet`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({
        koleksiyon: TOPTAN_URUNLER_KOLEKSIYON,
        belge_id: belgeId,
        veri,
        merge: true,
      }),
    });

    const json = await yanit.json().catch(() => null);
    if (yanit.ok && json?.durum === 'basarili') {
      return {
        basarili: true,
        urun: veri,
        mesaj: String(json?.mesaj || 'Toptan ürün kaydedildi.'),
      };
    }

    return {
      basarili: false,
      mesaj: String(json?.mesaj || `Ürün kaydedilemedi (HTTP ${yanit.status})`),
    };
  } catch (err: any) {
    return {
      basarili: false,
      mesaj: err?.message || 'Sunucu bağlantı hatası.',
    };
  }
}

export async function toptanUrunSil(
  belgeId: string
): Promise<{ basarili: boolean; mesaj: string }> {
  const temizId = String(belgeId || '').trim();
  if (!temizId) {
    return { basarili: false, mesaj: 'Geçersiz ürün kimliği.' };
  }

  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=belge_sil`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({
        koleksiyon: TOPTAN_URUNLER_KOLEKSIYON,
        belge_id: temizId,
      }),
    });

    const json = await yanit.json().catch(() => null);
    if (yanit.ok && json?.durum === 'basarili') {
      return {
        basarili: true,
        mesaj: String(json?.mesaj || 'Toptan ürün silindi.'),
      };
    }

    return {
      basarili: false,
      mesaj: String(json?.mesaj || `Ürün silinemedi (HTTP ${yanit.status})`),
    };
  } catch (err: any) {
    return {
      basarili: false,
      mesaj: err?.message || 'Sunucu bağlantı hatası.',
    };
  }
}
