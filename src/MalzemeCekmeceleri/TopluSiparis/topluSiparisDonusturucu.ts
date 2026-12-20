import type {
  AtanabilirMutfakSecenegi,
  KuryeSecenegi,
  TopluPayDurumu,
  TopluSiparisDurumu,
  TopluSiparisPayi,
  TopluSiparisTalebi,
} from './topluSiparisTipleri';

const GECERLI_DURUMLAR = new Set<TopluSiparisDurumu>([
  'acik',
  'kismi_alindi',
  'hedef_doldu',
  'uretimde',
  'teslim_edildi',
  'iptal',
]);

const GECERLI_PAY_DURUMLARI = new Set<TopluPayDurumu>([
  'ustlenildi',
  'hazirlaniyor',
  'teslime_hazir',
  'teslim_edildi',
]);

function durumNormalizeEt(ham?: unknown): TopluSiparisDurumu {
  const deger = String(ham || 'acik').toLowerCase().trim() as TopluSiparisDurumu;
  return GECERLI_DURUMLAR.has(deger) ? deger : 'acik';
}

function payDurumuNormalizeEt(ham?: unknown): TopluPayDurumu {
  const deger = String(ham || 'ustlenildi').toLowerCase().trim() as TopluPayDurumu;
  return GECERLI_PAY_DURUMLARI.has(deger) ? deger : 'ustlenildi';
}

export function hamTalebiCoz(s: Record<string, any>, varsayilanKomisyon = 15): TopluSiparisTalebi {
  const toplamMiktar = Math.max(0, Number(s.toplam_miktar ?? s.miktar ?? 0));
  const ustlenilenMiktar = Math.max(0, Number(s.ustlenilen_miktar ?? s.atanan_miktar ?? 0));
  const kalanMiktar =
    s.kalan_miktar !== undefined && s.kalan_miktar !== null
      ? Math.max(0, Number(s.kalan_miktar))
      : Math.max(0, toplamMiktar - ustlenilenMiktar);
  const birimFiyat = Math.max(0, Number(s.birim_fiyat ?? s.fiyat ?? 0));
  const araToplam =
    s.ara_toplam !== undefined && s.ara_toplam !== null
      ? Math.max(0, Number(s.ara_toplam))
      : Number((toplamMiktar * birimFiyat).toFixed(2));
  const teslimatUcreti = Math.max(0, Number(s.teslimat_ucreti ?? s.teslimat_toplama_ucreti ?? 0));
  const toplamTutar =
    s.toplam_tutar !== undefined && s.toplam_tutar !== null
      ? Math.max(0, Number(s.toplam_tutar))
      : Number((araToplam + teslimatUcreti).toFixed(2));
  const komisyonOrani =
    s.komisyon_orani !== undefined && s.komisyon_orani !== null
      ? Math.max(0, Math.min(100, Number(s.komisyon_orani)))
      : varsayilanKomisyon;
  const olcuBirimi = String(s.olcu_birimi || s.birim || 'porsiyon');
  const minGramaj = String(s.min_gramaj || s.gramaj_bilgisi || s.olcu_gramaj || s.porsiyon_gramaji || '');
  const standartAciklama = String(s.standart_aciklama || s.kilitli_olcu_bilgisi || s.kilitli_olcu || '');
  const birlesikOlcu = [olcuBirimi, minGramaj, standartAciklama].filter(Boolean).join(' · ');
  const adres = [s.teslimat_adresi || s.musteri_adresi || s.adres, s.mahalle, s.ilce]
    .filter(Boolean)
    .join(', ');

  return {
    id: String(s.id || s.talep_id || ''),
    talep_kodu: s.talep_kodu ? String(s.talep_kodu) : undefined,
    baslik: String(s.baslik || s.yemek_adi || s.urun_adi || s.urun_baslik || 'Toplu Yemek Talebi'),
    toplam_miktar: toplamMiktar,
    ustlenilen_miktar: ustlenilenMiktar,
    kalan_miktar: kalanMiktar,
    birim: String(s.birim || s.olcu_birimi || 'porsiyon'),
    olcu_birimi: olcuBirimi,
    min_gramaj: minGramaj || 'Belirtilmedi',
    standart_aciklama: standartAciklama || 'Standart ölçü kuralları geçerlidir.',
    kilitli_olcu: String(s.kilitli_olcu || birlesikOlcu || 'Standart Kilitli Ölçü'),
    birim_fiyat: birimFiyat,
    ara_toplam: araToplam,
    teslimat_ucreti: teslimatUcreti,
    toplam_tutar: toplamTutar,
    komisyon_orani: komisyonOrani,
    teslim_tarihi: String(s.teslim_tarihi || s.hedef_tarih || s.teslimat_tarihi || ''),
    teslim_saati: String(s.teslim_saati || s.teslimat_saati || ''),
    durum: durumNormalizeEt(s.durum),
    musteri_adi: String(s.musteri_adi || s.ad_soyad || 'Kurumsal / Bireysel Müşteri'),
    musteri_telefon: String(s.musteri_telefon || s.telefon || ''),
    teslimat_adresi: adres || 'Afyonkarahisar Merkez',
    notlar: s.notlar || s.aciklama ? String(s.notlar || s.aciklama) : '',
    kurye_id: s.kurye_id ? String(s.kurye_id) : undefined,
    kurye_adi: s.kurye_adi ? String(s.kurye_adi) : undefined,
    kurye_telefon: s.kurye_telefon ? String(s.kurye_telefon) : undefined,
    olusturma_tarihi: s.olusturma_tarihi ? String(s.olusturma_tarihi) : undefined,
  };
}

export function hamPayiCoz(p: Record<string, any>, komisyonOrani = 15): TopluSiparisPayi {
  const miktar = Math.max(0, Number(p.ustlenilen_miktar ?? p.miktar ?? 0));
  const birimFiyat = Math.max(0, Number(p.birim_fiyat ?? p.fiyat ?? 0));
  const brut =
    p.brut_hakedis !== undefined && p.brut_hakedis !== null
      ? Math.max(0, Number(p.brut_hakedis))
      : Number((miktar * birimFiyat).toFixed(2));
  const oran =
    p.komisyon_orani !== undefined && p.komisyon_orani !== null
      ? Math.max(0, Math.min(100, Number(p.komisyon_orani)))
      : komisyonOrani;
  const komisyon =
    p.komisyon_tutari !== undefined && p.komisyon_tutari !== null
      ? Math.max(0, Number(p.komisyon_tutari))
      : Number(((brut * oran) / 100).toFixed(2));
  const net =
    p.net_hakedis !== undefined && p.net_hakedis !== null
      ? Math.max(0, Number(p.net_hakedis))
      : Number(Math.max(0, brut - komisyon).toFixed(2));

  return {
    id: String(p.id || ''),
    talep_id: String(p.talep_id || p.toplu_siparis_id || ''),
    mutfak_id: String(p.mutfak_id || p.sube_id || ''),
    mutfak_adi: String(p.mutfak_adi || p.sube_adi || 'Mutfak / Şube'),
    mutfak_tipi: String(p.mutfak_tipi || 'ticari_mutfak'),
    ustlenilen_miktar: miktar,
    birim_fiyat: birimFiyat,
    brut_hakedis: brut,
    komisyon_tutari: komisyon,
    net_hakedis: net,
    durum: payDurumuNormalizeEt(p.durum),
    atayan: p.atayan ? String(p.atayan) : undefined,
    olusturma_tarihi: p.olusturma_tarihi ? String(p.olusturma_tarihi) : undefined,
  };
}

export function atanabilirMutfaklariBirlestir(
  mutfaklar: Record<string, any>[],
  subeler: Record<string, any>[]
): AtanabilirMutfakSecenegi[] {
  const subeListesi: AtanabilirMutfakSecenegi[] = (subeler || [])
    .filter((s) => s && s.id && s.acik_mi !== false)
    .map((s) => ({
      id: String(s.id),
      ad: String(s.ad || 'Gel-Al Şubesi'),
      tip: 'sube',
      etiket: `Şube · ${s.ad || 'Gel-Al Şubesi'}${s.ilce ? ` (${s.ilce})` : ''}`,
    }));

  const mutfakListesi: AtanabilirMutfakSecenegi[] = (mutfaklar || [])
    .filter((m) => m && (m.id || m.kimlik) && m.askida_mi !== true && m.onayli_mi !== false)
    .map((m) => {
      const ticariMi =
        String(m.tip || '').includes('ticari') || String(m.tip || '').includes('restoran');
      const ad = String(m.mutfak_adi || m.ad || 'Mutfak');
      return {
        id: String(m.id || m.kimlik),
        ad,
        tip: ticariMi ? ('ticari_mutfak' as const) : ('ev_mutfagi' as const),
        etiket: `${ticariMi ? 'Ticari Mutfak' : 'Ev Mutfağı'} · ${ad}${m.ilce ? ` (${m.ilce})` : ''}`,
      };
    })
    .sort((a, b) =>
      a.tip === b.tip ? a.ad.localeCompare(b.ad, 'tr') : a.tip === 'ticari_mutfak' ? -1 : 1
    );

  return [...subeListesi, ...mutfakListesi];
}

export function kuryeListesiniCoz(kullanicilar: Record<string, any>[]): KuryeSecenegi[] {
  return (kullanicilar || [])
    .filter((k) => k && k.rol === 'kurye' && (k.id || k.kimlik))
    .map((k) => ({
      id: String(k.id || k.kimlik),
      ad_soyad: String(k.ad_soyad || k.ad || 'Kurye'),
      telefon: String(k.telefon || ''),
      arac_tipi: k.arac_tipi ? String(k.arac_tipi) : 'Motosiklet',
    }));
}
