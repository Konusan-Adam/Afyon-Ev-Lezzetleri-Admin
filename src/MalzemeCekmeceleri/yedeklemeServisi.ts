import { belgeGetir, belgeKaydet } from '@/src/veritabani/VeritabaniServisi';
import { mariaDbKoleksiyonGetirDetayli, mariaDbTopluAktar } from '@/src/veritabani/MariaDbServisi';

export interface YedeklemeAyarlari {
  hedefUrl: string;
  otomatikYedekleme: boolean;
  otomatikPeriyot?: 'saatlik' | 'gunluk' | 'haftalik';
  sonYedeklemeZamani?: string;
  sonYedeklemeZamaniDamgasi?: number;
  sonYedekToplamKayit?: number;
  sonYedekBoyutKb?: number;
  sonYedekKaynagi?: 'otomatik' | 'manuel';
  sonOtomatikDenemeZamani?: string;
  sonOtomatikHata?: string;
  apiKey?: string;
}

export const TABLO_OKUMA_LIMITI = 10000;

/**
 * Canlı MySQL PHP API üzerinde tanımlanan 43 aktif tablo.
 * Güvenlik kasası (yonetim_guvenlik_kasasi) bilerek hariç tutulmuştur.
 * Kuryeler kullanicilar tablosunda, kurye ayarları ise genel_ayarlar tablosunda yedeklenir.
 */
export const YEDEKLENECEK_KOLEKSIYONLAR = [
  'mutfaklar',
  'yemekler',
  'coklu_menuler',
  'kullanicilar',
  'misafir_kullanicilar',
  'musteri_adresleri',
  'musteri_favorileri',
  'siparisler',
  'tamamlanan_siparisler',
  'toplu_siparis_talepleri',
  'toplu_siparis_paylari',
  'faturalar',
  'tedarikci_hakedisleri',
  'hakedis_talepleri',
  'hakedis_hareketleri',
  'paytr_oturumlari',
  'mutfak_afisleri',
  'sube_siparisleri',
  'sube_stoklari',
  'gel_al_subeleri',
  'kategoriler',
  'alt_kategoriler',
  'komisyon_ayarlari',
  'kampanyalar',
  'kupon_kullanimlari',
  'degerlendirmeler',
  'kacirilan_siparisler',
  'genel_ayarlar',
  'reklam_ayarlari',
  'sistem_ayarlari',
  'hukuki_onay_loglari',
  'sozlesmeler',
  'kurye_konumlari',
  'patron_bildirimleri',
  'canli_trafik',
  'ortak_sepetler',
  'ortak_sepet_elemanlari',
  'ortak_sepet_katilimcilari',
  'sepet_elemanlari',
  'urun_seo_kayitlari',
  'sistem_bildirimleri',
  'sistem_bildirim_okumalari',
  'sistem_uyari_bandi',
] as const;

const YEREL_YEDEK_AYARLARI_KEY = 'afyon_yedekleme_ayarlari_v2';
const ESKI_YEREL_KEY = 'afyon_yedekleme_ayarlari_v1';
const VARSAYILAN_URL = 'https://yedek.pazarafyon.com.tr/arsivle.php';

export const yedeklemeAyarlariniGetir = (): YedeklemeAyarlari => {
  try {
    const kayitli = localStorage.getItem(YEREL_YEDEK_AYARLARI_KEY) || localStorage.getItem(ESKI_YEREL_KEY);
    if (kayitli) {
      const parsed = JSON.parse(kayitli);
      const hedefUrl =
        typeof parsed.hedefUrl === 'string' && parsed.hedefUrl.startsWith('https://')
          ? parsed.hedefUrl
          : VARSAYILAN_URL;
      return {
        hedefUrl,
        otomatikYedekleme: Boolean(parsed.otomatikYedekleme),
        otomatikPeriyot: parsed.otomatikPeriyot || 'gunluk',
        sonYedeklemeZamani: parsed.sonYedeklemeZamani || undefined,
        sonYedeklemeZamaniDamgasi: Number(parsed.sonYedeklemeZamaniDamgasi || 0) || undefined,
        sonYedekToplamKayit: Number(parsed.sonYedekToplamKayit || 0) || undefined,
        sonYedekBoyutKb: Number(parsed.sonYedekBoyutKb || 0) || undefined,
        sonYedekKaynagi: parsed.sonYedekKaynagi === 'otomatik' ? 'otomatik' : parsed.sonYedekKaynagi === 'manuel' ? 'manuel' : undefined,
        sonOtomatikDenemeZamani: parsed.sonOtomatikDenemeZamani || undefined,
        sonOtomatikHata: parsed.sonOtomatikHata || undefined,
        apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      };
    }
  } catch {}
  return { hedefUrl: VARSAYILAN_URL, otomatikYedekleme: false, otomatikPeriyot: 'gunluk' };
};

export const bulutYedeklemeAyarlariniGetir = async (): Promise<YedeklemeAyarlari> => {
  const yerel = yedeklemeAyarlariniGetir();
  try {
    const bulutAyar = await belgeGetir<YedeklemeAyarlari>('genel_ayarlar', 'yedekleme_ayarlari');
    if (bulutAyar && bulutAyar.hedefUrl) {
      const bulutDamga = Number(bulutAyar.sonYedeklemeZamaniDamgasi || 0);
      const yerelDamga = Number(yerel.sonYedeklemeZamaniDamgasi || 0);
      const bulutGuncelMi = bulutDamga >= yerelDamga;

      const birlesik: YedeklemeAyarlari = {
        ...yerel,
        hedefUrl: bulutAyar.hedefUrl.startsWith('https://') ? bulutAyar.hedefUrl : yerel.hedefUrl,
        otomatikYedekleme: Boolean(bulutAyar.otomatikYedekleme),
        otomatikPeriyot: bulutAyar.otomatikPeriyot || yerel.otomatikPeriyot || 'gunluk',
        sonYedeklemeZamaniDamgasi: Math.max(yerelDamga, bulutDamga) || undefined,
        sonYedeklemeZamani: bulutGuncelMi
          ? bulutAyar.sonYedeklemeZamani || yerel.sonYedeklemeZamani
          : yerel.sonYedeklemeZamani,
        sonYedekToplamKayit: bulutGuncelMi
          ? Number(bulutAyar.sonYedekToplamKayit || yerel.sonYedekToplamKayit || 0) || undefined
          : yerel.sonYedekToplamKayit,
        sonYedekBoyutKb: bulutGuncelMi
          ? Number(bulutAyar.sonYedekBoyutKb || yerel.sonYedekBoyutKb || 0) || undefined
          : yerel.sonYedekBoyutKb,
        sonYedekKaynagi: bulutGuncelMi
          ? bulutAyar.sonYedekKaynagi || yerel.sonYedekKaynagi
          : yerel.sonYedekKaynagi,
        sonOtomatikDenemeZamani: bulutAyar.sonOtomatikDenemeZamani || yerel.sonOtomatikDenemeZamani || undefined,
        sonOtomatikHata: bulutAyar.sonOtomatikHata || undefined,
        // Güvenlik: API anahtarı veritabanında saklanmaz, yalnızca bu cihazda tutulur
        apiKey: yerel.apiKey || '',
      };
      localStorage.setItem(YEREL_YEDEK_AYARLARI_KEY, JSON.stringify(birlesik));
      return birlesik;
    }
  } catch {}
  return yerel;
};

export const YEDEK_AYARLARI_OLAYI = 'afyon_yedekleme_ayarlari_guncellendi';
export const YEDEK_DURUM_OLAYI = 'afyon_yedekleme_durumu_guncellendi';

export const yedeklemeAyarlariniKaydet = async (
  ayarlar: YedeklemeAyarlari,
  ayarlariTetikle = true
): Promise<boolean> => {
  try {
    localStorage.setItem(YEREL_YEDEK_AYARLARI_KEY, JSON.stringify(ayarlar));
  } catch {}

  const sonuc = await belgeKaydet('genel_ayarlar', 'yedekleme_ayarlari', {
    hedefUrl: ayarlar.hedefUrl,
    otomatikYedekleme: Boolean(ayarlar.otomatikYedekleme),
    otomatikPeriyot: ayarlar.otomatikPeriyot || 'gunluk',
    sonYedeklemeZamani: ayarlar.sonYedeklemeZamani || '',
    sonYedeklemeZamaniDamgasi: Number(ayarlar.sonYedeklemeZamaniDamgasi || 0),
    sonYedekToplamKayit: Number(ayarlar.sonYedekToplamKayit || 0),
    sonYedekBoyutKb: Number(ayarlar.sonYedekBoyutKb || 0),
    sonYedekKaynagi: ayarlar.sonYedekKaynagi || '',
    sonOtomatikDenemeZamani: ayarlar.sonOtomatikDenemeZamani || '',
    sonOtomatikHata: ayarlar.sonOtomatikHata || '',
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(YEDEK_DURUM_OLAYI));
    if (ayarlariTetikle) {
      window.dispatchEvent(new CustomEvent(YEDEK_AYARLARI_OLAYI));
    }
  }

  return sonuc;
};

export const yedekOtomatikHataKaydet = async (hataMesaji: string): Promise<void> => {
  const mevcut = yedeklemeAyarlariniGetir();
  await yedeklemeAyarlariniKaydet(
    {
      ...mevcut,
      sonOtomatikDenemeZamani: new Date().toLocaleString('tr-TR'),
      sonOtomatikHata: hataMesaji,
    },
    false
  );
};

export interface KoleksiyonTaramaSonucu {
  kayitIstatistikleri: Record<string, number>;
  erisimEngelliKoleksiyonlar: string[];
  siniraUlasanTablolar: string[];
  toplamKayit: number;
}

export const koleksiyonSayilariniGetir = async (): Promise<KoleksiyonTaramaSonucu> => {
  const ozet: Record<string, number> = {};
  const erisimEngelliKoleksiyonlar: string[] = [];
  const siniraUlasanTablolar: string[] = [];
  let toplamKayit = 0;

  for (const kol of YEDEKLENECEK_KOLEKSIYONLAR) {
    try {
      const mariaSonuc = await mariaDbKoleksiyonGetirDetayli<any>(kol, TABLO_OKUMA_LIMITI);
      if (mariaSonuc.hataOlustu) {
        ozet[kol] = 0;
        erisimEngelliKoleksiyonlar.push(kol);
      } else {
        const adet = mariaSonuc.veriler.length;
        ozet[kol] = adet;
        toplamKayit += adet;
        if (adet >= TABLO_OKUMA_LIMITI) {
          siniraUlasanTablolar.push(kol);
        }
      }
    } catch {
      ozet[kol] = 0;
      erisimEngelliKoleksiyonlar.push(kol);
    }
  }

  return { kayitIstatistikleri: ozet, erisimEngelliKoleksiyonlar, siniraUlasanTablolar, toplamKayit };
};

export const tumVeritabaniPaketiniOlustur = async () => {
  const paket: Record<string, any[]> = {};
  const ozet: Record<string, number> = {};
  const erisimEngelliKoleksiyonlar: string[] = [];
  const siniraUlasanTablolar: string[] = [];
  let toplamKayit = 0;

  for (const kol of YEDEKLENECEK_KOLEKSIYONLAR) {
    try {
      const mariaSonuc = await mariaDbKoleksiyonGetirDetayli<any>(kol, TABLO_OKUMA_LIMITI);
      const veriler = mariaSonuc.veriler || [];
      paket[kol] = veriler;
      ozet[kol] = veriler.length;
      if (mariaSonuc.hataOlustu) {
        erisimEngelliKoleksiyonlar.push(kol);
      } else {
        toplamKayit += veriler.length;
        if (veriler.length >= TABLO_OKUMA_LIMITI) {
          siniraUlasanTablolar.push(kol);
        }
      }
    } catch {
      paket[kol] = [];
      ozet[kol] = 0;
      erisimEngelliKoleksiyonlar.push(kol);
    }
  }

  return {
    platform: 'Afyon Ev Lezzetleri',
    surum: '2.0-directadmin',
    kaynak: 'mysql-api',
    yedek_tarihi: new Date().toISOString(),
    tablo_sayisi: YEDEKLENECEK_KOLEKSIYONLAR.length,
    toplam_kayit: toplamKayit,
    veriPaketi: paket,
    kayitIstatistikleri: ozet,
    erisimEngelliKoleksiyonlar,
    siniraUlasanTablolar,
  };
};

export const yedekDosyasindanGeriYukle = async (
  paket: any
): Promise<{
  yuklenenKoleksiyon: number;
  yuklenenKayit: number;
  basarisizTablolar: string[];
}> => {
  const kaynak = paket?.veriPaketi;
  if (!kaynak || typeof kaynak !== 'object') throw new Error('Geçersiz yedek JSON formatı.');
  let yuklenenKoleksiyon = 0;
  let yuklenenKayit = 0;
  const basarisizSet = new Set<string>();

  for (const kol of Object.keys(kaynak)) {
    if (!Array.isArray(kaynak[kol])) continue;
    yuklenenKoleksiyon++;
    const gecerliKayitlar = kaynak[kol]
      .filter((kayit: any) => !(kol === 'kullanicilar' && ['super_admin', 'admin', 'yonetici'].includes(kayit?.rol)))
      .map((kayit: any) => {
        const temizId = String(kayit?.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
        return temizId ? { ...kayit, id: temizId } : null;
      })
      .filter(Boolean) as Array<Record<string, any>>;

    for (let i = 0; i < gecerliKayitlar.length; i += 100) {
      const parca = gecerliKayitlar.slice(i, i + 100);
      const basarili = await mariaDbTopluAktar(kol, parca);
      if (basarili) {
        yuklenenKayit += parca.length;
      } else {
        basarisizSet.add(kol);
      }
    }
  }
  return {
    yuklenenKoleksiyon,
    yuklenenKayit,
    basarisizTablolar: Array.from(basarisizSet),
  };
};

export const bulutaYedekGonder = async (
  hedefUrl: string,
  apiKey?: string,
  kaynak: 'otomatik' | 'manuel' = 'manuel'
): Promise<{ basarili: boolean; mesaj: string; boyutKb?: number; toplamKayit?: number }> => {
  const temizUrl = String(hedefUrl || '').trim();
  if (!temizUrl.startsWith('https://')) {
    return { basarili: false, mesaj: 'Güvenlik gereği yalnızca HTTPS ile başlayan hedef URL adresi giriniz.' };
  }

  const veriPaketi = await tumVeritabaniPaketiniOlustur();
  const engelliSayisi = veriPaketi.erisimEngelliKoleksiyonlar.length;
  const sinirSayisi = veriPaketi.siniraUlasanTablolar.length;
  const eksikUyariMetni =
    engelliSayisi > 0
      ? ` Uyarı: ${engelliSayisi} tablo okunamadı (${veriPaketi.erisimEngelliKoleksiyonlar.join(', ')}).`
      : sinirSayisi > 0
      ? ` Uyarı: ${sinirSayisi} tablo ${TABLO_OKUMA_LIMITI.toLocaleString('tr-TR')} kayıt sınırına ulaştı.`
      : '';

  if (engelliSayisi === YEDEKLENECEK_KOLEKSIYONLAR.length) {
    return {
      basarili: false,
      mesaj: 'Hiçbir tablo okunamadığı için yedek paketi gönderilmedi. MySQL API bağlantısını kontrol edin.',
    };
  }

  const boyutKb = Math.max(1, Math.round(new Blob([JSON.stringify(veriPaketi)]).size / 1024));
  const toplamKayit = veriPaketi.toplam_kayit;

  const zamaniIsaretle = async () => {
    const mevcut = yedeklemeAyarlariniGetir();
    const simdiMetin = new Date().toLocaleString('tr-TR');
    await yedeklemeAyarlariniKaydet(
      {
        ...mevcut,
        hedefUrl: temizUrl,
        otomatikYedekleme: mevcut.otomatikYedekleme,
        otomatikPeriyot: mevcut.otomatikPeriyot || 'gunluk',
        apiKey: apiKey?.trim() || mevcut.apiKey || '',
        sonYedeklemeZamani: simdiMetin,
        sonYedeklemeZamaniDamgasi: Date.now(),
        sonYedekToplamKayit: toplamKayit,
        sonYedekBoyutKb: boyutKb,
        sonYedekKaynagi: kaynak,
        sonOtomatikDenemeZamani: kaynak === 'otomatik' ? simdiMetin : mevcut.sonOtomatikDenemeZamani,
        sonOtomatikHata: undefined,
      },
      false
    );
  };

  const { yetkiliFetch } = await import('@/src/MalzemeCekmeceleri/Kimlik/yonetimOturumHafizasi');
  const temizApiKey = apiKey?.trim() || '';
  let dogrudanHata: string | null = null;

  // 1) Doğrudan HTTPS POST (tarayıcı / APK / AI Studio preview doğrudan DirectAdmin'e ulaşabilir)
  try {
    const basliklar: Record<string, string> = { 'Content-Type': 'application/json' };
    if (temizApiKey) basliklar['X-Api-Key'] = temizApiKey;
    const dogrudanYanit = await fetch(temizUrl, {
      method: 'POST',
      headers: basliklar,
      body: JSON.stringify(veriPaketi),
      signal: AbortSignal.timeout(15000),
    });
    if (dogrudanYanit.ok) {
      await zamaniIsaretle();
      return {
        basarili: true,
        boyutKb,
        toplamKayit,
        mesaj: `${toplamKayit} kayıt (${boyutKb} KB) DirectAdmin sunucusuna başarıyla arşivlendi.${eksikUyariMetni}`,
      };
    }
    const hataJson = await dogrudanYanit.json().catch(() => null);
    const detay = hataJson?.mesaj ? `: ${hataJson.mesaj}` : '';
    return {
      basarili: false,
      mesaj: `DirectAdmin yanıtı HTTP ${dogrudanYanit.status}${detay}`,
    };
  } catch (err: any) {
    dogrudanHata = err?.message || 'Doğrudan bağlantı başarısız';
  }

  // 2) CORS veya doğrudan erişim engeli varsa güvenli /api/arsivle sunucu köprüsünü dene
  try {
    const yanit = await yetkiliFetch('/api/arsivle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hedefUrl: temizUrl, apiKey: temizApiKey, veriPaketi }),
    });
    const icerikTipi = yanit.headers.get('content-type') || '';
    if (icerikTipi.includes('application/json')) {
      const sonuc = await yanit.json();
      if (yanit.ok && sonuc?.basarili) {
        await zamaniIsaretle();
        return {
          basarili: true,
          boyutKb,
          toplamKayit,
          mesaj: `${toplamKayit} kayıt (${boyutKb} KB) DirectAdmin sunucusuna köprü üzerinden arşivlendi.${eksikUyariMetni}`,
        };
      }
      return {
        basarili: false,
        mesaj: sonuc?.mesaj || `Arşiv sunucusu hatası: HTTP ${yanit.status}`,
      };
    }
    if (yanit.status === 413) {
      return {
        basarili: false,
        mesaj: `Yedek paketi (${boyutKb} KB) sunucu boyutu sınırını aştı.`,
      };
    }
    return {
      basarili: false,
      mesaj: `Arşiv köprüsü hatası: HTTP ${yanit.status} (${dogrudanHata})`,
    };
  } catch (err: any) {
    return {
      basarili: false,
      mesaj: `Yedekleme iletilemedi: ${dogrudanHata || err?.message || 'Bağlantı hatası'}`,
    };
  }
};
