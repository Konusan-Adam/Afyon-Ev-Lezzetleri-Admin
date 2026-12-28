import { useState, useEffect, useCallback } from 'react';
import {
  canDostlarAdminListele,
  canDostlarKayipKararGonder,
  canDostlarTedaviKararGonder,
  canDostlarYorumKararGonder,
} from './canDostlarServisi';
import {
  type CanDostlarFonOzeti,
  type CanDostlarKayipIlani,
  type CanDostlarKayipKararIstegi,
  type CanDostlarTedaviKararIstegi,
  type CanDostlarTedaviKaydi,
  type CanDostlarYorumKararIstegi,
  type CanDostlarYorumKaydi,
} from './canDostlarTipleri';

const VARSAYILAN_OZET: CanDostlarFonOzeti = {
  komisyon_yuzdesi: 1,
  baslangic_fon_destegi: 0,
  siparis_fon_katkisi: 0,
  toplam_fon: 0,
  toplam_odenen: 0,
  kalan_bakiye: 0,
  bekleyen_tedavi: 0,
  bekleyen_kayip: 0,
  bekleyen_yorum: 0,
  bekleyen_guncelleme: 0,
};

export function useCanDostlar() {
  const [fonOzeti, setFonOzeti] = useState<CanDostlarFonOzeti>(VARSAYILAN_OZET);
  const [tedaviler, setTedaviler] = useState<CanDostlarTedaviKaydi[]>([]);
  const [kayipIlanlari, setKayipIlanlari] = useState<CanDostlarKayipIlani[]>([]);
  const [yorumlar, setYorumlar] = useState<CanDostlarYorumKaydi[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [islemdekiId, setIslemdekiId] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [bildirim, setBildirim] = useState<{ tur: 'basarili' | 'hata'; metin: string } | null>(
    null
  );

  const listeyiYenile = useCallback(async () => {
    setYukleniyor(true);
    setHata(null);
    const sonuc = await canDostlarAdminListele();
    setFonOzeti(sonuc.fonOzeti);
    setTedaviler(sonuc.tedaviler);
    setKayipIlanlari(sonuc.kayipIlanlari);
    setYorumlar(sonuc.yorumlar);
    if (sonuc.hata) {
      setHata(sonuc.hata);
    }
    setYukleniyor(false);
  }, []);

  useEffect(() => {
    void listeyiYenile();
  }, [listeyiYenile]);

  const tedaviKarar = useCallback(
    async (istek: CanDostlarTedaviKararIstegi) => {
      setIslemdekiId(istek.id);
      setBildirim(null);
      const sonuc = await canDostlarTedaviKararGonder(istek);
      setIslemdekiId(null);
      setBildirim({
        tur: sonuc.basarili ? 'basarili' : 'hata',
        metin: sonuc.mesaj,
      });
      if (sonuc.basarili) {
        await listeyiYenile();
      }
      return sonuc;
    },
    [listeyiYenile]
  );

  const kayipKarar = useCallback(
    async (istek: CanDostlarKayipKararIstegi) => {
      setIslemdekiId(istek.id);
      setBildirim(null);
      const sonuc = await canDostlarKayipKararGonder(istek);
      setIslemdekiId(null);
      setBildirim({
        tur: sonuc.basarili ? 'basarili' : 'hata',
        metin: sonuc.mesaj,
      });
      if (sonuc.basarili) {
        await listeyiYenile();
      }
      return sonuc;
    },
    [listeyiYenile]
  );

  const yorumKarar = useCallback(
    async (istek: CanDostlarYorumKararIstegi) => {
      setIslemdekiId(istek.id);
      setBildirim(null);
      const sonuc = await canDostlarYorumKararGonder(istek);
      setIslemdekiId(null);
      setBildirim({
        tur: sonuc.basarili ? 'basarili' : 'hata',
        metin: sonuc.mesaj,
      });
      if (sonuc.basarili) {
        await listeyiYenile();
      }
      return sonuc;
    },
    [listeyiYenile]
  );

  const toplamBekleyen =
    fonOzeti.bekleyen_tedavi +
    fonOzeti.bekleyen_kayip +
    fonOzeti.bekleyen_yorum +
    fonOzeti.bekleyen_guncelleme;

  return {
    fonOzeti,
    tedaviler,
    kayipIlanlari,
    yorumlar,
    yukleniyor,
    islemdekiId,
    hata,
    bildirim,
    toplamBekleyen,
    listeyiYenile,
    tedaviKarar,
    kayipKarar,
    yorumKarar,
    bildirimTemizle: () => setBildirim(null),
  };
}
