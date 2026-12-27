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
      setHata('Başvuru afişi ve vitrin ayarları sunucudan okunamadı.');
    }
    setYukleniyor(false);
  }, []);

  useEffect(() => {
    void ayariYukle();
  }, [ayariYukle]);

  const tumAyarlariKaydet = useCallback(
    async (yeniAyar: IsOrtagiBasvuruAyarlari, ozelBasariMesaji?: string) => {
      if (kaydediliyor || yukleniyor) {
        return { basarili: false, ayar };
      }
      setKaydediliyor(true);
      setHata(null);
      setBildirim(null);

      const sonuc = await isOrtagiBasvuruAyariniKaydet(yeniAyar);
      setKaydediliyor(false);

      if (sonuc.basarili) {
        setAyar(sonuc.ayar);
        setBildirim({
          tur: 'basarili',
          metin:
            ozelBasariMesaji ||
            'Başvuru afişi, form açıklaması ve paylaşım ayarları veritabanına kaydedildi.',
        });
      } else {
        setBildirim({
          tur: 'hata',
          metin:
            sonuc.mesaj ||
            'Başvuru ayarları veritabanına kaydedilemedi. Lütfen tekrar deneyin.',
        });
      }

      return sonuc;
    },
    [ayar, kaydediliyor, yukleniyor]
  );

  const durumDegistir = useCallback(
    async (yeniAktifMi: boolean) => {
      const guncelAyar: IsOrtagiBasvuruAyarlari = {
        ...ayar,
        aktif_mi: yeniAktifMi,
      };
      return tumAyarlariKaydet(
        guncelAyar,
        yeniAktifMi
          ? 'İş ortağı başvuru alanı ana vitrinde AÇILDI. Yeni başvurular kabul ediliyor.'
          : 'İş ortağı başvuru alanı ana vitrinde KAPATILDI. Vitrinden gizlendi ve yeni başvuru alımı durduruldu.'
      );
    },
    [ayar, tumAyarlariKaydet]
  );

  const varsayilanaSifirla = useCallback(async () => {
    const varsayilan: IsOrtagiBasvuruAyarlari = {
      ...VARSAYILAN_IS_ORTAGI_AYARLARI,
    };
    return tumAyarlariKaydet(
      varsayilan,
      'Tüm afiş, form ve paylaşım metinleri varsayılan değerlere sıfırlandı ve kaydedildi.'
    );
  }, [tumAyarlariKaydet]);

  return {
    ayar,
    yukleniyor,
    kaydediliyor,
    hata,
    bildirim,
    durumDegistir,
    tumAyarlariKaydet,
    varsayilanaSifirla,
    yenile: ayariYukle,
  };
}
