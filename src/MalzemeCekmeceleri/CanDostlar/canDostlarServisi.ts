import {
  MYSQL_API_URL,
  phpApiBasliklariniOlustur,
} from '@/src/veritabani/MariaDbServisi';
import {
  type CanDostlarAdminListeSonucu,
  type CanDostlarFonOzeti,
  type CanDostlarIlanDurumu,
  type CanDostlarKayipIlani,
  type CanDostlarKayipKararIstegi,
  type CanDostlarKayipOnayDurumu,
  type CanDostlarTedaviKararIstegi,
  type CanDostlarTedaviKaydi,
  type CanDostlarTedaviOnayDurumu,
  type CanDostlarYorumKararIstegi,
  type CanDostlarYorumKaydi,
  type CanDostlarYorumOnayDurumu,
} from './canDostlarTipleri';

function sayi(deger: unknown, varsayilan = 0): number {
  const s = Number(deger);
  return Number.isFinite(s) ? s : varsayilan;
}

function tedaviOnayCoz(deger: unknown): CanDostlarTedaviOnayDurumu {
  const d = String(deger || 'beklemede').trim().toLowerCase();
  if (d === 'onaylandi' || d === 'onayli') return 'onaylandi';
  if (d === 'odendi' || d === 'odeme_yapildi') return 'odendi';
  if (d === 'reddedildi' || d === 'red') return 'reddedildi';
  return 'beklemede';
}

function genelOnayCoz(deger: unknown): CanDostlarKayipOnayDurumu {
  const d = String(deger || 'beklemede').trim().toLowerCase();
  if (d === 'onaylandi' || d === 'onayli' || d === 'yayinda') return 'onaylandi';
  if (d === 'reddedildi' || d === 'red') return 'reddedildi';
  return 'beklemede';
}

function ilanDurumuCoz(deger: unknown): CanDostlarIlanDurumu {
  const d = String(deger || 'kayip').trim().toLowerCase();
  return d === 'bulundu' ? 'bulundu' : 'kayip';
}

function tedaviNormalizeEt(ham: any, sira: number): CanDostlarTedaviKaydi {
  const bekleyenGuncelleme =
    ham?.bekleyen_guncelleme ||
    ham?.guncelleme_verisi ||
    ham?.kart_guncelleme ||
    null;
  const guncellemeVar =
    Boolean(ham?.guncelleme_bekliyor) ||
    Boolean(ham?.bekleyen_guncelleme_var) ||
    Boolean(
      bekleyenGuncelleme &&
        typeof bekleyenGuncelleme === 'object' &&
        Object.keys(bekleyenGuncelleme).length > 0
    );

  let guncellemeOzeti = '';
  if (typeof ham?.bekleyen_guncelleme_ozeti === 'string') {
    guncellemeOzeti = ham.bekleyen_guncelleme_ozeti;
  } else if (bekleyenGuncelleme && typeof bekleyenGuncelleme === 'object') {
    guncellemeOzeti = Object.entries(bekleyenGuncelleme)
      .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '')
      .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
      .join(' • ');
  }

  return {
    ...ham,
    id: String(ham?.id || ham?.kayit_id || `tedavi_${sira}`),
    baslik: String(ham?.baslik || ham?.hayvan_adi || 'Yaralı Can Dostu Başvurusu').trim(),
    hayvan_turu: String(ham?.hayvan_turu || ham?.tur || '').trim() || undefined,
    basvuran_adi: String(ham?.basvuran_adi || ham?.ad_soyad || ham?.kullanici_adi || '').trim() || undefined,
    telefon: String(ham?.telefon || ham?.iletisim || '').trim() || undefined,
    klinik_adi: String(ham?.klinik_adi || ham?.veteriner_adi || '').trim() || undefined,
    ilce: String(ham?.ilce || '').trim() || undefined,
    mahalle: String(ham?.mahalle || '').trim() || undefined,
    konum: String(ham?.konum || ham?.adres || '').trim() || undefined,
    aciklama: String(ham?.aciklama || ham?.durum_aciklamasi || ham?.not || '').trim() || undefined,
    fotograf_url: String(ham?.fotograf_url || ham?.gorsel_url || ham?.foto || '').trim() || undefined,
    fatura_url: String(ham?.fatura_url || ham?.belge_url || '').trim() || undefined,
    talep_edilen_tutar: sayi(ham?.talep_edilen_tutar ?? ham?.tahmini_tutar ?? ham?.tutar ?? 0),
    odenen_tutar: sayi(ham?.odenen_tutar ?? 0),
    dekont_url: String(ham?.dekont_url || '').trim() || undefined,
    onay_durumu: tedaviOnayCoz(ham?.onay_durumu ?? ham?.durum),
    admin_notu: String(ham?.admin_notu || '').trim() || undefined,
    bekleyen_guncelleme_var: guncellemeVar,
    bekleyen_guncelleme_ozeti: guncellemeOzeti || undefined,
    olusturma_tarihi: String(ham?.olusturma_tarihi || ham?.tarih || '').trim() || undefined,
    guncellenme_tarihi: String(ham?.guncellenme_tarihi || '').trim() || undefined,
  };
}

function kayipNormalizeEt(ham: any, sira: number): CanDostlarKayipIlani {
  return {
    ...ham,
    id: String(ham?.id || ham?.ilan_id || `kayip_${sira}`),
    baslik: String(ham?.baslik || ham?.hayvan_adi || 'Kayıp Hayvan İlanı').trim(),
    hayvan_adi: String(ham?.hayvan_adi || '').trim() || undefined,
    hayvan_turu: String(ham?.hayvan_turu || ham?.tur || '').trim() || undefined,
    cins: String(ham?.cins || ham?.irk || '').trim() || undefined,
    renk: String(ham?.renk || '').trim() || undefined,
    sahibi_adi: String(ham?.sahibi_adi || ham?.ad_soyad || ham?.basvuran_adi || '').trim() || undefined,
    telefon: String(ham?.telefon || ham?.iletisim || '').trim() || undefined,
    ilce: String(ham?.ilce || '').trim() || undefined,
    mahalle: String(ham?.mahalle || '').trim() || undefined,
    kayip_yeri: String(ham?.kayip_yeri || ham?.konum || ham?.adres || '').trim() || undefined,
    kayip_tarihi: String(ham?.kayip_tarihi || '').trim() || undefined,
    aciklama: String(ham?.aciklama || ham?.detay || '').trim() || undefined,
    fotograf_url: String(ham?.fotograf_url || ham?.gorsel_url || ham?.foto || '').trim() || undefined,
    onay_durumu: genelOnayCoz(ham?.onay_durumu ?? ham?.durum),
    ilan_durumu: ilanDurumuCoz(ham?.ilan_durumu),
    admin_notu: String(ham?.admin_notu || '').trim() || undefined,
    olusturma_tarihi: String(ham?.olusturma_tarihi || ham?.tarih || '').trim() || undefined,
  };
}

function yorumNormalizeEt(ham: any, sira: number): CanDostlarYorumKaydi {
  return {
    ...ham,
    id: String(ham?.id || ham?.yorum_id || `yorum_${sira}`),
    ilan_tipi: String(ham?.ilan_tipi || ham?.tur || '').trim() || undefined,
    hedef_id: String(ham?.hedef_id || ham?.kayit_id || ham?.ilan_id || '').trim() || undefined,
    ust_yorum_id: String(ham?.ust_yorum_id || ham?.cevap_id || '').trim() || undefined,
    yazar_adi: String(ham?.yazar_adi || ham?.kullanici_adi || ham?.ad_soyad || 'Ziyaretçi').trim(),
    icerik: String(ham?.icerik || ham?.yorum || ham?.mesaj || '').trim(),
    onay_durumu: genelOnayCoz(ham?.onay_durumu ?? ham?.durum) as CanDostlarYorumOnayDurumu,
    admin_notu: String(ham?.admin_notu || '').trim() || undefined,
    olusturma_tarihi: String(ham?.olusturma_tarihi || ham?.tarih || '').trim() || undefined,
  };
}

function bosFonOzeti(): CanDostlarFonOzeti {
  return {
    komisyon_yuzdesi: 1,
    baslangic_fon_destegi: 0,
    siparis_fon_katkisi: 0,
    toplam_fon: 0,
    toplam_odenen: 0,
    kalan_bakiye: 0,
    bekleyen_tedavi: 0,
    bekleyen_kayip: 0,
    bekleyen_yorum: 0,
    bekleyen_guncelleme: 0,
  };
}

export async function canDostlarAdminListele(): Promise<CanDostlarAdminListeSonucu> {
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=can_dostlar_admin_listele`, {
      method: 'GET',
      headers: phpApiBasliklariniOlustur({ yetkiliPanel: true }),
      cache: 'no-store',
    });

    const json = await yanit.json().catch(() => null);
    if (!yanit.ok || json?.durum === 'hata') {
      return {
        fonOzeti: bosFonOzeti(),
        tedaviler: [],
        kayipIlanlari: [],
        yorumlar: [],
        hata: String(json?.mesaj || `Veriler alınamadı (HTTP ${yanit.status})`),
      };
    }

    const hamFon = json?.fon_ozeti || json?.fon || json?.ozet || {};
    const hamTedaviler = Array.isArray(json?.tedaviler) ? json.tedaviler : [];
    const hamKayip = Array.isArray(json?.kayip_ilanlari) ? json.kayip_ilanlari : [];
    const hamYorum = Array.isArray(json?.yorumlar) ? json.yorumlar : [];

    const tedaviler: CanDostlarTedaviKaydi[] = hamTedaviler.map((t: any, i: number) =>
      tedaviNormalizeEt(t, i)
    );
    const kayipIlanlari: CanDostlarKayipIlani[] = hamKayip.map((k: any, i: number) =>
      kayipNormalizeEt(k, i)
    );
    const yorumlar: CanDostlarYorumKaydi[] = hamYorum.map((y: any, i: number) =>
      yorumNormalizeEt(y, i)
    );

    const baslangic = sayi(hamFon?.baslangic_fon_destegi ?? 0);
    const katki = sayi(hamFon?.siparis_fon_katkisi ?? hamFon?.komisyon_tutari ?? hamFon?.biriken_fon ?? 0);
    const hesaplananOdenen = tedaviler.reduce((t, k) => t + (k.onay_durumu === 'odendi' ? k.odenen_tutar : 0), 0);
    const toplamOdenen = sayi(hamFon?.toplam_odenen ?? hamFon?.odenen_tutar ?? hesaplananOdenen);
    const toplamFon = sayi(hamFon?.toplam_fon ?? baslangic + katki);
    const kalanBakiye = sayi(hamFon?.kalan_bakiye ?? hamFon?.mevcut_bakiye ?? toplamFon - toplamOdenen);

    return {
      fonOzeti: {
        komisyon_yuzdesi: sayi(hamFon?.komisyon_yuzdesi ?? 1),
        baslangic_fon_destegi: baslangic,
        siparis_fon_katkisi: katki,
        toplam_fon: toplamFon,
        toplam_odenen: toplamOdenen,
        kalan_bakiye: kalanBakiye,
        bekleyen_tedavi: tedaviler.filter((t) => t.onay_durumu === 'beklemede').length,
        bekleyen_kayip: kayipIlanlari.filter((k) => k.onay_durumu === 'beklemede').length,
        bekleyen_yorum: yorumlar.filter((y) => y.onay_durumu === 'beklemede').length,
        bekleyen_guncelleme: tedaviler.filter((t) => t.bekleyen_guncelleme_var).length,
      },
      tedaviler,
      kayipIlanlari,
      yorumlar,
      hata: null,
    };
  } catch (err: any) {
    return {
      fonOzeti: bosFonOzeti(),
      tedaviler: [],
      kayipIlanlari: [],
      yorumlar: [],
      hata: err?.message || 'Can Dostlar listesi alınırken bağlantı hatası oluştu.',
    };
  }
}

async function kararPostGonder(
  islem: string,
  govde: Record<string, unknown>
): Promise<{ basarili: boolean; mesaj: string }> {
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=${encodeURIComponent(islem)}`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify(govde),
    });

    const json = await yanit.json().catch(() => null);
    if (yanit.ok && json?.durum === 'basarili') {
      return {
        basarili: true,
        mesaj: String(json?.mesaj || 'İşlem başarıyla kaydedildi.'),
      };
    }

    return {
      basarili: false,
      mesaj: String(json?.mesaj || `İşlem başarısız (HTTP ${yanit.status})`),
    };
  } catch (err: any) {
    return {
      basarili: false,
      mesaj: err?.message || 'Sunucu bağlantı hatası.',
    };
  }
}

export async function canDostlarTedaviKararGonder(
  istek: CanDostlarTedaviKararIstegi
): Promise<{ basarili: boolean; mesaj: string }> {
  return kararPostGonder('can_dostlar_admin_tedavi_karar', {
    id: istek.id,
    onay_durumu: istek.onay_durumu,
    odenen_tutar: Number(istek.odenen_tutar ?? 0),
    dekont_url: String(istek.dekont_url ?? '').trim(),
    admin_notu: String(istek.admin_notu ?? '').trim(),
    guncellemeyi_onayla: Boolean(istek.guncellemeyi_onayla),
  });
}

export async function canDostlarKayipKararGonder(
  istek: CanDostlarKayipKararIstegi
): Promise<{ basarili: boolean; mesaj: string }> {
  return kararPostGonder('can_dostlar_admin_kayip_karar', {
    id: istek.id,
    onay_durumu: istek.onay_durumu,
    ilan_durumu: istek.ilan_durumu,
    admin_notu: String(istek.admin_notu ?? '').trim(),
  });
}

export async function canDostlarYorumKararGonder(
  istek: CanDostlarYorumKararIstegi
): Promise<{ basarili: boolean; mesaj: string }> {
  return kararPostGonder('can_dostlar_admin_yorum_karar', {
    id: istek.id,
    onay_durumu: istek.onay_durumu,
    admin_notu: String(istek.admin_notu ?? '').trim(),
  });
}
