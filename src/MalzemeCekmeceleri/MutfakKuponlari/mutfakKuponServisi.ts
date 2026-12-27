import {
  MYSQL_API_URL,
  phpApiBasliklariniOlustur,
} from '@/src/veritabani/MariaDbServisi';
import {
  type MutfakKuponOnayDurumu,
  type MutfakKuponu,
} from './mutfakKuponTipleri';

function onayDurumuNormalizeEt(ham: unknown): MutfakKuponOnayDurumu {
  const s = String(ham || 'beklemede').toLowerCase().trim();
  if (s === 'onaylandi' || s === 'onayli' || s === 'aktif') return 'onaylandi';
  if (s === 'reddedildi' || s === 'red' || s === 'iptal') return 'reddedildi';
  return 'beklemede';
}

function aktifMiCoz(ham: unknown): boolean {
  if (typeof ham === 'boolean') return ham;
  if (ham === 1 || ham === '1' || ham === 'true') return true;
  return false;
}

function mutfakKuponuNormalizeEt(ham: any, sira = 0): MutfakKuponu | null {
  if (!ham || typeof ham !== 'object') return null;
  const id = String(ham.id || ham.kupon_id || `mk_${sira}`).trim();
  if (!id) return null;

  const indirimTipiHam = String(
    ham.indirim_tipi ?? ham.indirimTipi ?? 'yuzde'
  ).toLowerCase();

  return {
    ...ham,
    id,
    mutfak_id: String(ham.mutfak_id || ham.mutfakId || '').trim(),
    mutfak_adi: String(
      ham.mutfak_adi || ham.mutfakAdi || ham.isletme_adi || 'Kayıtlı Mutfak'
    ).trim(),
    kod: String(ham.kod || ham.kupon_kodu || '').toUpperCase().trim(),
    baslik: String(ham.baslik || ham.ad || 'Mutfak İndirim Kuponu').trim(),
    aciklama: ham.aciklama ? String(ham.aciklama).trim() : undefined,
    indirim_tipi: indirimTipiHam === 'tutar' || indirimTipiHam === 'sabit' ? 'tutar' : 'yuzde',
    indirim_orani: Math.max(
      0,
      Number(ham.indirim_orani ?? ham.indirimOrani ?? ham.indirim_degeri ?? 0) || 0
    ),
    min_sepet_tutari: Math.max(
      0,
      Number(ham.min_sepet_tutari ?? ham.minSepetTutari ?? 0) || 0
    ),
    maksimum_indirim: Math.max(
      0,
      Number(ham.maksimum_indirim ?? ham.maksimumIndirim ?? 0) || 0
    ),
    kullanim_limiti:
      ham.kullanim_limiti !== undefined && ham.kullanim_limiti !== null
        ? Number(ham.kullanim_limiti) || 0
        : undefined,
    kullanilan_adet:
      ham.kullanilan_adet !== undefined && ham.kullanilan_adet !== null
        ? Number(ham.kullanilan_adet) || 0
        : undefined,
    baslangic_tarihi: ham.baslangic_tarihi ? String(ham.baslangic_tarihi) : undefined,
    bitis_tarihi: ham.bitis_tarihi ? String(ham.bitis_tarihi) : undefined,
    onay_durumu: onayDurumuNormalizeEt(ham.onay_durumu),
    aktif: aktifMiCoz(ham.aktif ?? ham.aktif_mi),
    admin_notu: String(ham.admin_notu || ''),
    olusturma_tarihi: ham.olusturma_tarihi ? String(ham.olusturma_tarihi) : undefined,
    guncellenme_tarihi: ham.guncellenme_tarihi ? String(ham.guncellenme_tarihi) : undefined,
  };
}

export function mutfakKuponlariniSirala(liste: MutfakKuponu[]): MutfakKuponu[] {
  const oncelik: Record<MutfakKuponOnayDurumu, number> = {
    beklemede: 0,
    onaylandi: 1,
    reddedildi: 2,
  };
  return [...liste].sort((a, b) => {
    const fark = oncelik[a.onay_durumu] - oncelik[b.onay_durumu];
    if (fark !== 0) return fark;
    const zA = new Date(a.olusturma_tarihi || a.guncellenme_tarihi || 0).getTime();
    const zB = new Date(b.olusturma_tarihi || b.guncellenme_tarihi || 0).getTime();
    if (zA !== zB) return zB - zA;
    return b.id.localeCompare(a.id);
  });
}

export async function mutfakKuponlariniGetir(
  onayDurumu?: MutfakKuponOnayDurumu
): Promise<{ kuponlar: MutfakKuponu[]; hata: string | null }> {
  try {
    const sorgu = onayDurumu
      ? `&onay_durumu=${encodeURIComponent(onayDurumu)}`
      : '';
    const yanit = await fetch(
      `${MYSQL_API_URL}?islem=mutfak_kuponlari_getir${sorgu}`,
      {
        method: 'GET',
        headers: phpApiBasliklariniOlustur({ yetkiliPanel: true }),
        cache: 'no-store',
      }
    );

    const veri = await yanit.json().catch(() => null);
    if (!yanit.ok || veri?.durum === 'hata') {
      return {
        kuponlar: [],
        hata: String(veri?.mesaj || `Mutfak kuponları yüklenemedi (HTTP ${yanit.status}).`),
      };
    }

    const hamListe = Array.isArray(veri?.kuponlar)
      ? veri.kuponlar
      : Array.isArray(veri?.veriler)
      ? veri.veriler
      : Array.isArray(veri?.data)
      ? veri.data
      : Array.isArray(veri)
      ? veri
      : [];

    const normalize = hamListe
      .map((k: any, i: number) => mutfakKuponuNormalizeEt(k, i))
      .filter((k: MutfakKuponu | null): k is MutfakKuponu => Boolean(k));

    return {
      kuponlar: mutfakKuponlariniSirala(normalize),
      hata: null,
    };
  } catch (err: any) {
    return {
      kuponlar: [],
      hata: err?.message || 'Sunucuya bağlanılamadı.',
    };
  }
}

export async function mutfakKuponuDurumGuncelle(param: {
  id: string;
  onay_durumu: MutfakKuponOnayDurumu;
  aktif: boolean;
  admin_notu: string;
}): Promise<{ basarili: boolean; mesaj: string }> {
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=mutfak_kuponu_durum_guncelle`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({
        id: param.id,
        onay_durumu: param.onay_durumu,
        aktif: Boolean(param.aktif),
        admin_notu: param.admin_notu.trim(),
      }),
    });

    const json = await yanit.json().catch(() => null);
    if (yanit.ok && json?.durum === 'basarili') {
      return {
        basarili: true,
        mesaj: String(json?.mesaj || 'Mutfak kuponu durumu güncellendi.'),
      };
    }

    return {
      basarili: false,
      mesaj: String(json?.mesaj || `İşlem başarısız (HTTP ${yanit.status}).`),
    };
  } catch (err: any) {
    return {
      basarili: false,
      mesaj: err?.message || 'Sunucu bağlantı hatası.',
    };
  }
}
