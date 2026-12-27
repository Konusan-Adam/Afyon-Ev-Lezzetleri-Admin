import { useState, useEffect, useCallback } from 'react';
import {
  VARSAYILAN_IS_ORTAGI_AYARLARI,
  isOrtagiBasvuruAyariniGetirVeyaOlustur,
  isOrtagiBasvuruAyariniKaydet,
  type IsOrtagiBasvuruAyarlari,
} from './isOrtagiBasvuruAyarServisi';

export function useIsOrtagiBasvuruAyari() {
  const [ayar, setAyar] = useState<IsOrtagiBasvuruAyarlari>({
    ...VARSAYILAN_IS_ORTAGI_AYARLARI,
  });
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [kaydediliyor, setKaydediliyor] = useState<boolean>(false);
  const [hata, setHata] = useState<string | null>(null);
  const [bildirim, setBildirim] = useState<{ tur: 'basarili' | 'hata'; metin: string } | null>(
    null
  );

  const ayariYukle = useCallback(async () => {
    setYukleniyor(true);
    setHata(null);
    const sonuc = await isOrtagiBasvuruAyariniGetirVeyaOlustur();
    setAyar(sonuc.ayar);
    if (sonuc.baglantiHatasi) {
      setHata('Vitrin görünürlük ayarı sunucudan okunamadı.');
    }
    setYukleniyor(false);
  }, []);

  useEffect(() => {
    void ayariYukle();
  }, [ayariYukle]);

  const durumDegistir = useCallback(
    async (yeniAktifMi: boolean) => {
      if (kaydediliyor || yukleniyor) return;
      setKaydediliyor(true);
      setHata(null);
      setBildirim(null);

      const sonuc = await isOrtagiBasvuruAyariniKaydet(yeniAktifMi);
      setKaydediliyor(false);

      if (sonuc.basarili) {
        setAyar(sonuc.ayar);
        setBildirim({
          tur: 'basarili',
          metin: yeniAktifMi
            ? 'İş ortağı başvuru alanı ana vitrinde AÇILDI. Yeni başvurular kabul ediliyor.'
            : 'İş ortağı başvuru alanı ana vitrinde KAPATILDI. Vitrinden gizlendi ve yeni başvuru alımı durduruldu.',
        });
      } else {
        setBildirim({
          tur: 'hata',
          metin: 'Vitrin görünürlük ayarı veritabanına kaydedilemedi. Lütfen tekrar deneyin.',
        });
      }
    },
    [kaydediliyor, yukleniyor]
  );

  return {
    ayar,
    yukleniyor,
    kaydediliyor,
    hata,
    bildirim,
    durumDegistir,
    yenile: ayariYukle,
  };
}
