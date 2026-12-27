import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  type IsOrtagiBasvurusu,
  type BasvuruDurumu,
  type BasvuruFiltreTipi,
} from './isOrtagiBasvuruTipleri';
import {
  isOrtagiBasvurulariniGetir,
  isOrtagiBasvuruDurumGuncelle,
  basvurulariTariheGoreSirala,
} from './isOrtagiBasvuruServisi';

export interface UseIsOrtagiBasvurulariSonuc {
  basvurular: IsOrtagiBasvurusu[];
  filtrelenmisBasvurular: IsOrtagiBasvurusu[];
  yukleniyor: boolean;
  hata: string | null;
  filtre: BasvuruFiltreTipi;
  aramaMetni: string;
  guncelleniyorKodu: string | null;
  istatistikler: {
    toplam: number;
    bekleyen: number;
    iletisimeGecildi: number;
    onaylandi: number;
    reddedildi: number;
  };
  setFiltre: (filtre: BasvuruFiltreTipi) => void;
  setAramaMetni: (metin: string) => void;
  basvurulariYenile: () => Promise<void>;
  durumGuncelle: (
    basvuruKodu: string,
    durum: BasvuruDurumu,
    adminNotu: string,
    belgeId?: string
  ) => Promise<{ basarili: boolean; mesaj: string }>;
}

export function useIsOrtagiBasvurulari(): UseIsOrtagiBasvurulariSonuc {
  const [basvurular, setBasvurular] = useState<IsOrtagiBasvurusu[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [hata, setHata] = useState<string | null>(null);
  const [filtre, setFiltre] = useState<BasvuruFiltreTipi>('tum');
  const [aramaMetni, setAramaMetni] = useState<string>('');
  const [guncelleniyorKodu, setGuncelleniyorKodu] = useState<string | null>(null);

  const basvurulariYukle = useCallback(async () => {
    setYukleniyor(true);
    setHata(null);
    try {
      const sonuc = await isOrtagiBasvurulariniGetir();
      setBasvurular(sonuc.basvurular);
      if (sonuc.hata && sonuc.basvurular.length === 0) {
        setHata(sonuc.hata);
      }
    } catch (err: any) {
      setHata(err?.message || 'Başvurular alınamadı.');
    } finally {
      setYukleniyor(false);
    }
  }, []);

  useEffect(() => {
    void basvurulariYukle();
    const yeniBasvuruDinleyici = () => {
      void basvurulariYukle();
    };
    window.addEventListener('afyon_yeni_is_ortagi_basvurusu', yeniBasvuruDinleyici);
    return () => {
      window.removeEventListener('afyon_yeni_is_ortagi_basvurusu', yeniBasvuruDinleyici);
    };
  }, [basvurulariYukle]);

  const istatistikler = useMemo(() => {
    let bekleyen = 0;
    let iletisimeGecildi = 0;
    let onaylandi = 0;
    let reddedildi = 0;

    for (const b of basvurular) {
      if (b.durum === 'bekliyor') bekleyen++;
      else if (b.durum === 'iletisime_gecildi') iletisimeGecildi++;
      else if (b.durum === 'onaylandi') onaylandi++;
      else if (b.durum === 'reddedildi') reddedildi++;
    }

    return {
      toplam: basvurular.length,
      bekleyen,
      iletisimeGecildi,
      onaylandi,
      reddedildi,
    };
  }, [basvurular]);

  const filtrelenmisBasvurular = useMemo(() => {
    const aramaKucuk = aramaMetni.trim().toLowerCase();

    return basvurular.filter((b) => {
      // 1. Durum Filtresi
      if (filtre !== 'tum' && b.durum !== filtre) {
        return false;
      }

      // 2. Arama Metni Filtresi
      if (aramaKucuk) {
        const uzmanlikDiziMetni = Array.isArray(b.uzmanlik_alanlari)
          ? b.uzmanlik_alanlari.join(' ')
          : b.uzmanlik_alanlari;
        const aramaHavuzu = [
          b.basvuru_kodu,
          b.ad_soyad,
          b.isletme_adi,
          b.telefon,
          b.eposta,
          b.ilce,
          b.mahalle,
          b.mutfak_tipi,
          b.basvuru_turu,
          b.uzmanlik_alani,
          uzmanlikDiziMetni,
          b.ikametgah_adresi,
          b.isyeri_adresi,
          b.notlar,
          b.aciklama,
          b.admin_notu,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!aramaHavuzu.includes(aramaKucuk)) {
          return false;
        }
      }

      return true;
    });
  }, [basvurular, filtre, aramaMetni]);

  const durumGuncelle = useCallback(
    async (
      basvuruKodu: string,
      durum: BasvuruDurumu,
      adminNotu: string,
      belgeId?: string
    ) => {
      setGuncelleniyorKodu(basvuruKodu);
      try {
        const sonuc = await isOrtagiBasvuruDurumGuncelle({
          basvuru_kodu: basvuruKodu,
          durum,
          admin_notu: adminNotu,
          belgeId,
        });

        if (sonuc.basarili) {
          // İyimser yerel güncelleme
          setBasvurular((onceki) => {
            const guncellenmis = onceki.map((b) => {
              if (b.basvuru_kodu === basvuruKodu || (belgeId && b.id === belgeId)) {
                return {
                  ...b,
                  durum,
                  admin_notu: adminNotu.trim(),
                  guncellenme_tarihi: new Date().toISOString(),
                };
              }
              return b;
            });
            return basvurulariTariheGoreSirala(guncellenmis);
          });
        }

        return sonuc;
      } finally {
        setGuncelleniyorKodu(null);
      }
    },
    []
  );

  return {
    basvurular,
    filtrelenmisBasvurular,
    yukleniyor,
    hata,
    filtre,
    aramaMetni,
    guncelleniyorKodu,
    istatistikler,
    setFiltre,
    setAramaMetni,
    basvurulariYenile: basvurulariYukle,
    durumGuncelle,
  };
}
