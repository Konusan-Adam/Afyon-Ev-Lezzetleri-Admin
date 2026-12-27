import { useState, useEffect, useCallback } from 'react';
import {
  belgeKaydet,
  koleksiyonuCanliDinle,
  canliFirebaseAktifMi,
} from '@/src/veritabani/VeritabaniServisi';
import {
  MYSQL_API_URL,
  phpApiBasliklariniOlustur,
} from '@/src/veritabani/MariaDbServisi';

export interface AdminKuponAyarTipi {
  kod: string;
  baslik: string;
  indirimTipi: 'yuzde' | 'tutar';
  indirimOrani: number;
  minSepetTutari: number;
  maksimumIndirim: number;
  aktif: boolean;
  tekKullanimlikMi: boolean;
}

export const VARSAYILAN_KUPON: AdminKuponAyarTipi = {
  kod: '',
  baslik: 'İlk Siparişe Özel İndirim',
  indirimTipi: 'yuzde',
  indirimOrani: 0,
  minSepetTutari: 0,
  maksimumIndirim: 0,
  aktif: false,
  tekKullanimlikMi: true,
};

const KUPON_ANAHTARI = 'afyon_admin_kupon_ayari';

function kuponNormalizeEt(ham: any): AdminKuponAyarTipi {
  return {
    kod: String(ham?.kod ?? '').toUpperCase().trim(),
    baslik: String(ham?.baslik ?? VARSAYILAN_KUPON.baslik),
    indirimTipi: ham?.indirimTipi === 'tutar' ? 'tutar' : 'yuzde',
    indirimOrani: Math.max(0, Number(ham?.indirimOrani) || 0),
    minSepetTutari: Math.max(0, Number(ham?.minSepetTutari) || 0),
    maksimumIndirim: Math.max(0, Number(ham?.maksimumIndirim) || 0),
    aktif: Boolean(ham?.aktif),
    tekKullanimlikMi:
      ham?.tekKullanimlikMi === undefined ? true : Boolean(ham?.tekKullanimlikMi),
  };
}

export const useAdminKuponu = () => {
  const [kupon, setKupon] = useState<AdminKuponAyarTipi>(() => {
    try {
      const kayitli = localStorage.getItem(KUPON_ANAHTARI);
      return kayitli ? kuponNormalizeEt(JSON.parse(kayitli)) : VARSAYILAN_KUPON;
    } catch {
      return VARSAYILAN_KUPON;
    }
  });

  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [kaydediliyor, setKaydediliyor] = useState<boolean>(false);
  const [kayitMesaji, setKayitMesaji] = useState<string | null>(null);
  const [kayitHatasi, setKayitHatasi] = useState<string | null>(null);

  const apiAyariniGetir = useCallback(async () => {
    setYukleniyor(true);
    try {
      const yanit = await fetch(`${MYSQL_API_URL}?islem=kupon_ayari_getir`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (yanit.ok) {
        const veri = await yanit.json().catch(() => null);
        if (veri && veri.durum === 'basarili' && veri.kupon) {
          const guncel = kuponNormalizeEt(veri.kupon);
          setKupon(guncel);
          localStorage.setItem(KUPON_ANAHTARI, JSON.stringify(guncel));
        }
      }
    } catch {
      // Sunucuya anlık erişilemezse mevcut önbellek/dinleyici durumu korunur
    } finally {
      setYukleniyor(false);
    }
  }, []);

  useEffect(() => {
    void apiAyariniGetir();

    let dinlemeDurdur = () => {};

    if (canliFirebaseAktifMi()) {
      // Tek doğruluk kaynağı: genel_ayarlar / kupon_ayari
      dinlemeDurdur = koleksiyonuCanliDinle<any>('genel_ayarlar', (list) => {
        const guncel = list.find((a) => a.id === 'kupon_ayari');
        if (guncel) {
          const normalize = kuponNormalizeEt(guncel);
          setKupon(normalize);
          localStorage.setItem(KUPON_ANAHTARI, JSON.stringify(normalize));
        }
      });
    }

    return () => {
      dinlemeDurdur();
    };
  }, [apiAyariniGetir]);

  const kuponGuncelle = async (
    yeni: AdminKuponAyarTipi
  ): Promise<{ basarili: boolean; mesaj: string }> => {
    setKayitMesaji(null);
    setKayitHatasi(null);

    const temiz = kuponNormalizeEt(yeni);

    if (temiz.aktif && !temiz.kod) {
      const mesaj = 'Kampanya aktifken kupon kodu boş bırakılamaz.';
      setKayitHatasi(mesaj);
      return { basarili: false, mesaj };
    }
    if (temiz.indirimTipi === 'yuzde' && temiz.indirimOrani > 100) {
      const mesaj = "Yüzdelik indirim oranı %100'den büyük olamaz.";
      setKayitHatasi(mesaj);
      return { basarili: false, mesaj };
    }
    if (temiz.aktif && temiz.indirimOrani <= 0) {
      const mesaj = "Kampanya aktifken indirim oranı veya tutarı 0'dan büyük olmalıdır.";
      setKayitHatasi(mesaj);
      return { basarili: false, mesaj };
    }

    setKaydediliyor(true);

    let ucTanimliDegil = false;
    let hataMesaji = '';

    // 1. Birincil yol: api.php?islem=kupon_ayari_kaydet (X-Api-Key ile)
    try {
      const yanit = await fetch(`${MYSQL_API_URL}?islem=kupon_ayari_kaydet`, {
        method: 'POST',
        headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
        body: JSON.stringify(temiz),
      });
      const sonuc = await yanit.json().catch(() => null);

      if (yanit.ok && sonuc?.durum === 'basarili') {
        const kaydedilen = kuponNormalizeEt(sonuc.kupon || temiz);
        setKupon(kaydedilen);
        localStorage.setItem(KUPON_ANAHTARI, JSON.stringify(kaydedilen));
        window.dispatchEvent(new Event('afyon_admin_kupon_guncellendi'));
        setKaydediliyor(false);
        const mesaj = String(sonuc?.mesaj || 'Kupon ayarları canlıya kaydedildi.');
        setKayitMesaji(mesaj);
        setTimeout(() => setKayitMesaji(null), 3500);
        return { basarili: true, mesaj };
      }

      hataMesaji = String(sonuc?.mesaj || `Kaydetme başarısız (HTTP ${yanit.status}).`);
      ucTanimliDegil =
        yanit.status === 400 && hataMesaji.toLowerCase().includes('bilinmeyen islem');
    } catch (err: any) {
      hataMesaji = err?.message || 'Sunucuya bağlanılamadı.';
    }

    // 2. Yalnızca eski api.php yüklüyse (uç tanımlı değilse) genel_ayarlar tablosuna yaz
    if (ucTanimliDegil) {
      try {
        const kaydedildi = await belgeKaydet('genel_ayarlar', 'kupon_ayari', temiz);
        if (kaydedildi) {
          setKupon(temiz);
          localStorage.setItem(KUPON_ANAHTARI, JSON.stringify(temiz));
          window.dispatchEvent(new Event('afyon_admin_kupon_guncellendi'));
          setKaydediliyor(false);
          const mesaj = 'Kupon ayarları veritabanına kaydedildi.';
          setKayitMesaji(mesaj);
          setTimeout(() => setKayitMesaji(null), 3500);
          return { basarili: true, mesaj };
        }
        hataMesaji = 'Kupon ayarları veritabanına yazılamadı.';
      } catch (err: any) {
        hataMesaji = err?.message || 'Kupon ayarları veritabanına yazılamadı.';
      }
    }

    setKaydediliyor(false);
    setKayitHatasi(hataMesaji || 'Kupon ayarları kaydedilemedi.');
    return { basarili: false, mesaj: hataMesaji || 'Kupon ayarları kaydedilemedi.' };
  };

  return {
    kupon,
    kuponGuncelle,
    yukleniyor,
    kaydediliyor,
    kayitMesaji,
    kayitHatasi,
    yenile: apiAyariniGetir,
  };
};
