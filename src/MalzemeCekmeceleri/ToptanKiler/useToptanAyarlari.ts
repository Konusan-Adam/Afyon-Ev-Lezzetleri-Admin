import { useState, useEffect, useCallback } from 'react';
import {
  VARSAYILAN_TOPTAN_AYARLARI,
  toptanAyariniGetir,
  toptanAyariniKaydet,
} from './toptanAyarServisi';
import { type ToptanAyarlari } from './toptanTipleri';

export function useToptanAyarlari() {
  const [ayar, setAyar] = useState<ToptanAyarlari>({ ...VARSAYILAN_TOPTAN_AYARLARI });
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [kaydediliyor, setKaydediliyor] = useState<boolean>(false);
  const [hata, setHata] = useState<string | null>(null);
  const [bildirim, setBildirim] = useState<{ tur: 'basarili' | 'hata'; metin: string } | null>(
    null
  );

  const yenile = useCallback(async () => {
    setYukleniyor(true);
    setHata(null);
    const sonuc = await toptanAyariniGetir();
    setAyar(sonuc.ayar);
    if (sonuc.baglantiHatasi) {
      setHata('Toptan Kiler ayarları sunucudan okunamadı.');
    }
    setYukleniyor(false);
  }, []);

  useEffect(() => {
    void yenile();
  }, [yenile]);

  const ayariKaydet = useCallback(
    async (yeniAyar: ToptanAyarlari, ozelMesaj?: string) => {
      if (kaydediliyor) return { basarili: false, ayar, mesaj: '' };
      setKaydediliyor(true);
      setHata(null);
      setBildirim(null);
      const sonuc = await toptanAyariniKaydet(yeniAyar);
      setKaydediliyor(false);
      if (sonuc.basarili) {
        setAyar(sonuc.ayar);
        setBildirim({
          tur: 'basarili',
          metin: ozelMesaj || sonuc.mesaj,
        });
      } else {
        setBildirim({
          tur: 'hata',
          metin: sonuc.mesaj,
        });
      }
      return sonuc;
    },
    [ayar, kaydediliyor]
  );

  const varsayilanaSifirla = useCallback(async () => {
    return ayariKaydet(
      { ...VARSAYILAN_TOPTAN_AYARLARI },
      'Toptan Kiler ayarları varsayılan değerlere sıfırlandı.'
    );
  }, [ayariKaydet]);

  return {
    ayar,
    yukleniyor,
    kaydediliyor,
    hata,
    bildirim,
    ayariKaydet,
    varsayilanaSifirla,
    yenile,
  };
}
