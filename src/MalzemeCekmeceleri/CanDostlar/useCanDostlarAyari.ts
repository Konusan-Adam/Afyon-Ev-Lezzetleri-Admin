import { useState, useEffect, useCallback } from 'react';
import {
  VARSAYILAN_CAN_DOSTLAR_AYARLARI,
  canDostlarAyariniGetir,
  canDostlarAyariniKaydet,
} from './canDostlarAyarServisi';
import { type CanDostlarAyarlari } from './canDostlarTipleri';

export function useCanDostlarAyari() {
  const [ayar, setAyar] = useState<CanDostlarAyarlari>({
    ...VARSAYILAN_CAN_DOSTLAR_AYARLARI,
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
    const sonuc = await canDostlarAyariniGetir();
    setAyar(sonuc.ayar);
    if (sonuc.baglantiHatasi) {
      setHata('Can Dostlar ayarları sunucudan okunamadı.');
    }
    setYukleniyor(false);
  }, []);

  useEffect(() => {
    void ayariYukle();
  }, [ayariYukle]);

  const ayariKaydet = useCallback(
    async (yeniAyar: CanDostlarAyarlari, ozelMesaj?: string) => {
      if (kaydediliyor) return { basarili: false, ayar, mesaj: '' };
      setKaydediliyor(true);
      setHata(null);
      setBildirim(null);
      const sonuc = await canDostlarAyariniKaydet(yeniAyar);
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
      { ...VARSAYILAN_CAN_DOSTLAR_AYARLARI },
      'Can Dostlar metinleri ve ayarları varsayılan değerlere sıfırlandı.'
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
    yenile: ayariYukle,
  };
}
