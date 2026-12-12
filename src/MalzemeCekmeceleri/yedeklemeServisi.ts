import { collection, getCountFromServer } from 'firebase/firestore';
import { canliFirebaseAktifMi, firebaseVeritabani } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeGetir, belgeKaydet, koleksiyonGetirDetayli } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { firebaseCanliKoleksiyonMu } from '@/src/veritabani/HibritDagitimKurali';
import { mariaDbKoleksiyonGetirDetayli, mariaDbTopluAktar } from '@/src/veritabani/MariaDbServisi';

export interface YedeklemeAyarlari {
  hedefUrl: string;
  otomatikYedekleme: boolean;
  otomatikPeriyot?: 'saatlik' | 'gunluk' | 'haftalik';
  sonYedeklemeZamani?: string;
  sonYedeklemeZamaniDamgasi?: number;
  apiKey?: string;
}

export const YEDEKLENECEK_KOLEKSIYONLAR = [
  'mutfaklar',
  'yemekler',
  'coklu_menuler',
  'kullanicilar',
  'misafir_kullanicilar',
  'musteri_adresleri',
  'musteri_favorileri',
  'musteriler',
  'kuryeler',
  'siparisler',
  'tamamlanan_siparisler',
  'faturalar',
  'tedarikci_hakedisleri',
  'hakedis_talepleri',
  'hakedis_hareketleri',
  'odeme_talepleri',
  'paytr_oturumlari',
  'mutfak_afisleri',
  'sube_siparisleri',
  'sube_stoklari',
  'gel_al_subeleri',
  'kategoriler',
  'alt_kategoriler',
  'komisyon_ayarlari',
  'kampanyalar',
  'kuponlar',
  'kupon_kullanimlari',
  'degerlendirmeler',
  'yorumlar',
  'kacirilan_siparisler',
  'genel_ayarlar',
  'reklam_ayarlari',
  'sistem_ayarlari',
  'hukuki_onay_loglari',
  'sozlesmeler',
] as const;

const YEREL_YEDEK_AYARLARI_KEY = 'afyon_yedekleme_ayarlari_v1';
const VARSAYILAN_URL = 'https://yedek.pazarafyon.com.tr/arsivle.php';

export const yedeklemeAyarlariniGetir = (): YedeklemeAyarlari => {
  try {
    const kayitli = localStorage.getItem(YEREL_YEDEK_AYARLARI_KEY);
    if (kayitli) {
      const parsed = JSON.parse(kayitli);
      if (parsed.hedefUrl && (parsed.hedefUrl.includes('afyonevlezzetleri.com.tr') || parsed.hedefUrl.startsWith('http://yedek'))) {
        parsed.hedefUrl = VARSAYILAN_URL;
        localStorage.setItem(YEREL_YEDEK_AYARLARI_KEY, JSON.stringify(parsed));
      }
      return parsed;
    }
  } catch {}
  return { hedefUrl: VARSAYILAN_URL, otomatikYedekleme: true, otomatikPeriyot: 'gunluk' };
};

export const bulutYedeklemeAyarlariniGetir = async (): Promise<YedeklemeAyarlari> => {
  const yerel = yedeklemeAyarlariniGetir();
  if (!canliFirebaseAktifMi()) return yerel;
  try {
    const fbAyar = await belgeGetir<YedeklemeAyarlari>('genel_ayarlar', 'yedekleme_ayarlari');
    if (fbAyar && fbAyar.hedefUrl) {
      const birlesik: YedeklemeAyarlari = {
        ...yerel,
        ...fbAyar,
        sonYedeklemeZamaniDamgasi: Math.max(yerel.sonYedeklemeZamaniDamgasi || 0, fbAyar.sonYedeklemeZamaniDamgasi || 0) || undefined,
        sonYedeklemeZamani: (fbAyar.sonYedeklemeZamaniDamgasi || 0) >= (yerel.sonYedeklemeZamaniDamgasi || 0)
          ? (fbAyar.sonYedeklemeZamani || yerel.sonYedeklemeZamani)
          : yerel.sonYedeklemeZamani
      };
      localStorage.setItem(YEREL_YEDEK_AYARLARI_KEY, JSON.stringify(birlesik));
      return birlesik;
    }
  } catch {}
  return yerel;
};

export const yedeklemeAyarlariniKaydet = (ayarlar: YedeklemeAyarlari): void => {
  localStorage.setItem(YEREL_YEDEK_AYARLARI_KEY, JSON.stringify(ayarlar));
  if (canliFirebaseAktifMi()) {
    belgeKaydet('genel_ayarlar', 'yedekleme_ayarlari', {
      hedefUrl: ayarlar.hedefUrl,
      otomatikYedekleme: ayarlar.otomatikYedekleme,
      otomatikPeriyot: ayarlar.otomatikPeriyot || 'gunluk',
      sonYedeklemeZamani: ayarlar.sonYedeklemeZamani || '',
      sonYedeklemeZamaniDamgasi: ayarlar.sonYedeklemeZamaniDamgasi || 0
    }).catch(() => {});
  }
};


export const koleksiyonSayilariniGetir = async (): Promise<{
  kayitIstatistikleri: Record<string, number>;
  erisimEngelliKoleksiyonlar: string[];
}> => {
  const ozet: Record<string, number> = {};
  const erisimEngelliKoleksiyonlar: string[] = [];

  if (!canliFirebaseAktifMi()) {
    return { kayitIstatistikleri: ozet, erisimEngelliKoleksiyonlar };
  }

  for (const kol of YEDEKLENECEK_KOLEKSIYONLAR) {
    try {
      if (firebaseCanliKoleksiyonMu(kol)) {
        const sayacSnap = await getCountFromServer(collection(firebaseVeritabani, kol));
        ozet[kol] = sayacSnap.data().count;
      } else {
        const mariaSonuc = await mariaDbKoleksiyonGetirDetayli<any>(kol, 2000);
        if (mariaSonuc.hataOlustu) {
          ozet[kol] = 0;
          erisimEngelliKoleksiyonlar.push(kol);
        } else {
          ozet[kol] = mariaSonuc.veriler.length;
        }
      }
    } catch {
      ozet[kol] = 0;
      erisimEngelliKoleksiyonlar.push(kol);
    }
  }

  return { kayitIstatistikleri: ozet, erisimEngelliKoleksiyonlar };
};

export const tumVeritabaniPaketiniOlustur = async () => {
  const paket: Record<string, any[]> = {};
  const ozet: Record<string, number> = {};
  const erisimEngelliKoleksiyonlar: string[] = [];

  if (canliFirebaseAktifMi()) {
    for (const kol of YEDEKLENECEK_KOLEKSIYONLAR) {
      try {
        if (firebaseCanliKoleksiyonMu(kol)) {
          const sonuc = await koleksiyonGetirDetayli<any>(kol);
          paket[kol] = sonuc.veriler || [];
          ozet[kol] = (sonuc.veriler || []).length;
          if (sonuc.yetkiHatasi) {
            erisimEngelliKoleksiyonlar.push(kol);
          }
        } else {
          const mariaSonuc = await mariaDbKoleksiyonGetirDetayli<any>(kol, 2000);
          paket[kol] = mariaSonuc.veriler || [];
          ozet[kol] = (mariaSonuc.veriler || []).length;
          if (mariaSonuc.hataOlustu) {
            erisimEngelliKoleksiyonlar.push(kol);
          }
        }
      } catch {
        paket[kol] = [];
        ozet[kol] = 0;
        erisimEngelliKoleksiyonlar.push(kol);
      }
    }
  }
  return {
    platform: 'Afyon Ev Lezzetleri',
    yedek_tarihi: new Date().toISOString(),
    veriPaketi: paket,
    kayitIstatistikleri: ozet,
    erisimEngelliKoleksiyonlar,
  };
};

export const yedekDosyasindanGeriYukle = async (
  paket: any
): Promise<{ yuklenenKoleksiyon: number; yuklenenKayit: number }> => {
  const kaynak = paket?.veriPaketi;
  if (!kaynak || typeof kaynak !== 'object') throw new Error('Geçersiz yedek JSON formatı.');
  let yuklenenKoleksiyon = 0;
  let yuklenenKayit = 0;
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

    if (!firebaseCanliKoleksiyonMu(kol)) {
      for (let i = 0; i < gecerliKayitlar.length; i += 100) {
        const parca = gecerliKayitlar.slice(i, i + 100);
        const basarili = await mariaDbTopluAktar(kol, parca);
        if (basarili) yuklenenKayit += parca.length;
      }
      continue;
    }

    for (const kayit of gecerliKayitlar) {
      const basarili = await belgeKaydet(kol, kayit.id, kayit);
      if (basarili) yuklenenKayit++;
    }
  }
  return { yuklenenKoleksiyon, yuklenenKayit };
};

export const bulutaYedekGonder = async (hedefUrl: string, apiKey?: string): Promise<{ basarili: boolean; mesaj: string }> => {
  if (!hedefUrl || !hedefUrl.startsWith('http')) {
    return { basarili: false, mesaj: 'Lütfen geçerli bir hedef URL adresi giriniz.' };
  }
  const veriPaketi = await tumVeritabaniPaketiniOlustur();
  const zamaniIsaretle = () => {
    const ayarlar = yedeklemeAyarlariniGetir();
    yedeklemeAyarlariniKaydet({
      ...ayarlar,
      sonYedeklemeZamani: new Date().toLocaleString('tr-TR'),
      sonYedeklemeZamaniDamgasi: Date.now()
    });
  };

  const { yetkiliFetch } = await import('@/src/MalzemeCekmeceleri/Kimlik/yonetimOturumHafizasi');

  try {
    const yanit = await yetkiliFetch('/api/arsivle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hedefUrl: hedefUrl.trim(), apiKey: apiKey?.trim() || '', veriPaketi })
    });
    if (yanit.ok && (yanit.headers.get('content-type') || '').includes('application/json')) {
      const sonuc = await yanit.json();
      if (sonuc.basarili) {
        zamaniIsaretle();
        return { basarili: true, mesaj: sonuc.mesaj || 'Yedek başarıyla DirectAdmin sunucunuza aktarıldı!' };
      }
    }
  } catch {}

  try {
    const basliklar: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey?.trim()) basliklar['X-Api-Key'] = apiKey.trim();
    const dogrudanYanit = await fetch(hedefUrl.trim(), { method: 'POST', headers: basliklar, body: JSON.stringify(veriPaketi) });
    if (dogrudanYanit.ok) {
      zamaniIsaretle();
      return { basarili: true, mesaj: 'Yedek doğrudan DirectAdmin / Bulut sunucunuza başarıyla iletildi!' };
    }
    return { basarili: false, mesaj: `Hedef sunucu yanıtı: HTTP ${dogrudanYanit.status}` };
  } catch (err: any) {
    return { basarili: false, mesaj: `Yedekleme iletilemedi: ${err?.message || 'Bağlantı hatası'}` };
  }
};
