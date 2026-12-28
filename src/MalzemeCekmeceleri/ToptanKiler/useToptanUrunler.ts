import { useState, useEffect, useCallback } from 'react';
import {
  toptanUrunKaydet,
  toptanUrunSil,
  toptanUrunleriGetir,
  toptanUrunleriSirala,
} from './toptanUrunServisi';
import {
  type ToptanStokDurumu,
  type ToptanUrunFormVerisi,
  type ToptanUrunKaydi,
} from './toptanTipleri';

export function useToptanUrunler() {
  const [urunler, setUrunler] = useState<ToptanUrunKaydi[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [islemdekiId, setIslemdekiId] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [bildirim, setBildirim] = useState<{ tur: 'basarili' | 'hata'; metin: string } | null>(
    null
  );

  const listeyiYenile = useCallback(async () => {
    setYukleniyor(true);
    setHata(null);
    const sonuc = await toptanUrunleriGetir();
    if (sonuc.hata) {
      setHata('Toptan ürün listesi sunucudan okunamadı.');
    } else {
      setUrunler(sonuc.urunler);
    }
    setYukleniyor(false);
  }, []);

  useEffect(() => {
    void listeyiYenile();
  }, [listeyiYenile]);

  const urunKaydet = useCallback(async (form: ToptanUrunFormVerisi): Promise<boolean> => {
    setBildirim(null);
    setIslemdekiId(form.id || 'yeni');
    const sonuc = await toptanUrunKaydet(form);
    setIslemdekiId(null);

    if (sonuc.basarili && sonuc.urun) {
      const kaydedilen = sonuc.urun;
      setUrunler((onceki) => {
        const varMi = onceki.some((u) => u.id === kaydedilen.id);
        const yeniListe = varMi
          ? onceki.map((u) => (u.id === kaydedilen.id ? kaydedilen : u))
          : [...onceki, kaydedilen];
        return toptanUrunleriSirala(yeniListe);
      });
      setBildirim({ tur: 'basarili', metin: sonuc.mesaj });
      return true;
    }

    setBildirim({ tur: 'hata', metin: sonuc.mesaj });
    return false;
  }, []);

  const urunSilIslemi = useCallback(async (id: string): Promise<boolean> => {
    setBildirim(null);
    setIslemdekiId(id);
    const sonuc = await toptanUrunSil(id);
    setIslemdekiId(null);

    if (sonuc.basarili) {
      setUrunler((onceki) => onceki.filter((u) => u.id !== id));
      setBildirim({ tur: 'basarili', metin: sonuc.mesaj });
      return true;
    }

    setBildirim({ tur: 'hata', metin: sonuc.mesaj });
    return false;
  }, []);

  const aktiflikDegistir = useCallback(
    async (urun: ToptanUrunKaydi): Promise<boolean> => {
      return urunKaydet({ ...urun, aktif_mi: !urun.aktif_mi });
    },
    [urunKaydet]
  );

  const stokDurumuDegistir = useCallback(
    async (urun: ToptanUrunKaydi, yeniStok: ToptanStokDurumu): Promise<boolean> => {
      return urunKaydet({ ...urun, stok_durumu: yeniStok });
    },
    [urunKaydet]
  );

  return {
    urunler,
    yukleniyor,
    islemdekiId,
    hata,
    bildirim,
    listeyiYenile,
    urunKaydet,
    urunSil: urunSilIslemi,
    aktiflikDegistir,
    stokDurumuDegistir,
  };
}
