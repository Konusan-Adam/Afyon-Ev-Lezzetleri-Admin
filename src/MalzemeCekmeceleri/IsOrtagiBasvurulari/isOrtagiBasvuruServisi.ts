import {
  MYSQL_API_URL,
  phpApiBasliklariniOlustur,
} from '@/src/veritabani/MariaDbServisi';
import {
  koleksiyonGetirDetayli,
  belgeKaydet,
} from '@/src/veritabani/VeritabaniServisi';
import {
  type BasvuruDurumu,
  type IsOrtagiBasvurusu,
} from './isOrtagiBasvuruTipleri';
import { turkiyeTarihiCoz } from '@/src/MalzemeCekmeceleri/Yardimcilar/turkiyeTarihYardimcisi';

export const IS_ORTAGI_KOLEKSIYON = 'is_ortagi_basvurulari';

function durumNormalizeEt(hamDurum: unknown): BasvuruDurumu {
  const d = String(hamDurum || 'bekliyor').trim().toLowerCase();
  if (d === 'iletisime_gecildi' || d === 'iletisim' || d === 'arandi') {
    return 'iletisime_gecildi';
  }
  if (d === 'onaylandi' || d === 'onayli' || d === 'kabul') {
    return 'onaylandi';
  }
  if (d === 'reddedildi' || d === 'red' || d === 'iptal') {
    return 'reddedildi';
  }
  return 'bekliyor';
}

function uzmanlikMetniUret(ham: any): string | undefined {
  const tekil = String(ham?.uzmanlik_alani || ham?.uzmanlik || ham?.brans || '').trim();
  if (tekil) return tekil;
  if (Array.isArray(ham?.uzmanlik_alanlari)) {
    const dizi = ham.uzmanlik_alanlari.map((x: unknown) => String(x || '').trim()).filter(Boolean);
    return dizi.length > 0 ? dizi.join(', ') : undefined;
  }
  const coklu = String(ham?.uzmanlik_alanlari || '').trim();
  return coklu || undefined;
}

function basvuruNormalizeEt(ham: any, sira = 0): IsOrtagiBasvurusu {
  const id = String(ham?.id || ham?.basvuru_kodu || ham?.kod || `basvuru_${Date.now()}_${sira}`).trim();
  const basvuruKodu = String(
    ham?.basvuru_kodu || ham?.kod || ham?.id || `BAS-${id.slice(-6).toUpperCase()}`
  ).trim();

  const ikametgahAdresi = String(ham?.ikametgah_adresi || '').trim() || undefined;
  const isyeriAdresi = String(ham?.isyeri_adresi || '').trim() || undefined;
  const basvuruNotlari = String(ham?.notlar || '').trim() || undefined;
  const isletmeAdi =
    String(ham?.isletme_adi || ham?.mutfak_adi || ham?.dukkan_adi || '').trim() || undefined;
  const mahalle = String(ham?.mahalle || '').trim() || undefined;
  const mutfakTipi = String(ham?.mutfak_tipi || ham?.basvuru_turu || ham?.tur || 'Ev Mutfağı').trim();
  const basvuruTuru = String(ham?.basvuru_turu || ham?.tur || '').trim() || undefined;

  return {
    ...ham,
    id,
    basvuru_kodu: basvuruKodu,
    ad_soyad: String(ham?.ad_soyad || ham?.yetkili_adi || ham?.ad || 'İsimsiz Başvuru Sahibi').trim(),
    isletme_adi: isletmeAdi,
    telefon: String(ham?.telefon || ham?.tel || '').trim(),
    eposta: ham?.eposta || ham?.email || undefined,
    ilce: ham?.ilce || 'Afyonkarahisar / Merkez',
    mahalle,
    adres: ham?.adres || undefined,
    ikametgah_adresi: ikametgahAdresi,
    isyeri_adresi: isyeriAdresi,
    mutfak_tipi: mutfakTipi,
    basvuru_turu: basvuruTuru,
    uzmanlik_alani: uzmanlikMetniUret(ham),
    uzmanlik_alanlari: ham?.uzmanlik_alanlari || undefined,
    deneyim_yili: ham?.deneyim_yili || ham?.deneyim || undefined,
    aciklama: ham?.aciklama || ham?.not || ham?.mesaj || undefined,
    notlar: basvuruNotlari,
    kapasite: ham?.kapasite || ham?.gunluk_kapasite || undefined,
    durum: durumNormalizeEt(ham?.durum),
    admin_notu: ham?.admin_notu || ham?.yonetici_notu || undefined,
    olusturma_tarihi: ham?.olusturma_tarihi || ham?.tarih || ham?.kayit_tarihi || new Date().toISOString(),
    guncellenme_tarihi: ham?.guncellenme_tarihi || undefined,
  };
}

export function basvurulariTariheGoreSirala(liste: IsOrtagiBasvurusu[]): IsOrtagiBasvurusu[] {
  return [...liste].sort((a, b) => {
    const zamanA = turkiyeTarihiCoz(a.olusturma_tarihi)?.getTime() || 0;
    const zamanB = turkiyeTarihiCoz(b.olusturma_tarihi)?.getTime() || 0;
    if (zamanA !== zamanB) {
      return zamanB - zamanA; // En yeni en üstte
    }
    return String(b.id || '').localeCompare(String(a.id || ''));
  });
}

export async function isOrtagiBasvurulariniGetir(): Promise<{
  basvurular: IsOrtagiBasvurusu[];
  kaynak: 'api' | 'yedek';
  hata: string | null;
}> {
  let apiMesaji = '';

  // 1. Öncelikli yol: api.php?islem=is_ortagi_basvurulari_getir (X-Api-Key ile)
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=is_ortagi_basvurulari_getir`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({ koleksiyon: IS_ORTAGI_KOLEKSIYON }),
      cache: 'no-store',
    });

    const veri = await yanit.json().catch(() => null);
    if (yanit.ok && veri && (veri.durum === 'basarili' || Array.isArray(veri.basvurular) || Array.isArray(veri.veriler))) {
      const hamListe = Array.isArray(veri.basvurular)
        ? veri.basvurular
        : Array.isArray(veri.veriler)
        ? veri.veriler
        : Array.isArray(veri.data)
        ? veri.data
        : [];

      const normalizeEdilmis = hamListe.map((b: any, i: number) => basvuruNormalizeEt(b, i));
      return {
        basvurular: basvurulariTariheGoreSirala(normalizeEdilmis),
        kaynak: 'api',
        hata: null,
      };
    }

    apiMesaji = String(veri?.mesaj || `HTTP ${yanit.status}`);
    // Yetki veya sunucu hatasında gizlemek yerine hatayı bildir; yalnızca uç henüz tanımlı değilse yedeğe geç
    const ucTanimliDegil =
      yanit.status === 400 && apiMesaji.toLowerCase().includes('bilinmeyen islem');
    if (!ucTanimliDegil) {
      return {
        basvurular: [],
        kaynak: 'api',
        hata: `Başvurular yüklenemedi: ${apiMesaji}`,
      };
    }
  } catch (err: any) {
    apiMesaji = err?.message || 'Sunucuya erişilemedi.';
  }

  // 2. Uyumluluk yedeği: koleksiyon_getir (eski api.php sürümleri için)
  try {
    const sonuc = await koleksiyonGetirDetayli<any>(IS_ORTAGI_KOLEKSIYON);
    const hamListe = sonuc.veriler || [];
    const normalizeEdilmis = hamListe.map((b: any, i: number) => basvuruNormalizeEt(b, i));
    return {
      basvurular: basvurulariTariheGoreSirala(normalizeEdilmis),
      kaynak: 'yedek',
      hata: null,
    };
  } catch (err: any) {
    return {
      basvurular: [],
      kaynak: 'api',
      hata: err?.message || apiMesaji || 'Başvurular yüklenirken bir sorun oluştu.',
    };
  }
}

export async function isOrtagiBasvuruDurumGuncelle(param: {
  basvuru_kodu: string;
  durum: BasvuruDurumu;
  admin_notu: string;
  belgeId?: string;
}): Promise<{ basarili: boolean; mesaj: string }> {
  let ucTanimliDegil = false;
  let hataMesaji = '';

  // 1. Öncelikli yol: api.php?islem=is_ortagi_basvuru_durum_guncelle (X-Api-Key ile)
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=is_ortagi_basvuru_durum_guncelle`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({
        koleksiyon: IS_ORTAGI_KOLEKSIYON,
        basvuru_kodu: param.basvuru_kodu,
        id: param.belgeId || param.basvuru_kodu,
        durum: param.durum,
        admin_notu: param.admin_notu.trim(),
      }),
    });

    const sonuc = await yanit.json().catch(() => null);
    if (yanit.ok && sonuc?.durum === 'basarili') {
      return {
        basarili: true,
        mesaj: String(sonuc?.mesaj || 'Başvuru durumu ve patron notu başarıyla güncellendi.'),
      };
    }

    hataMesaji = String(sonuc?.mesaj || `Güncelleme başarısız (HTTP ${yanit.status})`);
    ucTanimliDegil =
      yanit.status === 400 && hataMesaji.toLowerCase().includes('bilinmeyen islem');
  } catch (err: any) {
    hataMesaji = err?.message || 'Sunucu bağlantı hatası.';
  }

  // 2. Yalnızca API'de özel uç henüz yüklü değilse belge_kaydet ile yedekle
  if (ucTanimliDegil && param.belgeId) {
    try {
      const kaydedildi = await belgeKaydet(IS_ORTAGI_KOLEKSIYON, param.belgeId, {
        basvuru_kodu: param.basvuru_kodu,
        durum: param.durum,
        admin_notu: param.admin_notu.trim(),
        guncellenme_tarihi: new Date().toISOString(),
      });
      if (kaydedildi) {
        return {
          basarili: true,
          mesaj: 'Başvuru durumu ve patron notu güncellendi.',
        };
      }
      return {
        basarili: false,
        mesaj: 'Güncelleme veritabanına yazılamadı.',
      };
    } catch (yedekErr: any) {
      return {
        basarili: false,
        mesaj: yedekErr?.message || hataMesaji || 'Güncelleme kaydedilemedi.',
      };
    }
  }

  return {
    basarili: false,
    mesaj: hataMesaji || 'Güncelleme kaydedilemedi.',
  };
}
