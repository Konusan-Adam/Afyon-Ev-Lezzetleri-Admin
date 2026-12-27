import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  type MutfakKuponFiltreTipi,
  type MutfakKuponOnayDurumu,
  type MutfakKuponu,
} from './mutfakKuponTipleri';
import {
  mutfakKuponlariniGetir,
  mutfakKuponuDurumGuncelle,
  mutfakKuponlariniSirala,
} from './mutfakKuponServisi';

export function useMutfakKuponlari() {
  const [kuponlar, setKuponlar] = useState<MutfakKuponu[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [hata, setHata] = useState<string | null>(null);
  const [filtre, setFiltre] = useState<MutfakKuponFiltreTipi>('tum');
  const [aramaMetni, setAramaMetni] = useState<string>('');
  const [guncellenenId, setGuncellenenId] = useState<string | null>(null);

  const kuponlariYukle = useCallback(async () => {
    setYukleniyor(true);
    setHata(null);
    try {
      const sonuc = await mutfakKuponlariniGetir();
      setKuponlar(sonuc.kuponlar);
      if (sonuc.hata && sonuc.kuponlar.length === 0) {
        setHata(sonuc.hata);
      }
    } catch (err: any) {
      setHata(err?.message || 'Mutfak kuponları alınamadı.');
    } finally {
      setYukleniyor(false);
    }
  }, []);

  useEffect(() => {
    void kuponlariYukle();
    const yeniKuponDinleyici = () => {
      void kuponlariYukle();
    };
    window.addEventListener('afyon_yeni_mutfak_kuponu', yeniKuponDinleyici);
    return () => {
      window.removeEventListener('afyon_yeni_mutfak_kuponu', yeniKuponDinleyici);
    };
  }, [kuponlariYukle]);

  const istatistikler = useMemo(() => {
    let bekleyen = 0;
    let onayli = 0;
    let reddedilen = 0;
    let aktifYayinda = 0;

    for (const k of kuponlar) {
      if (k.onay_durumu === 'beklemede') bekleyen++;
      else if (k.onay_durumu === 'onaylandi') onayli++;
      else if (k.onay_durumu === 'reddedildi') reddedilen++;
      if (k.onay_durumu === 'onaylandi' && k.aktif) aktifYayinda++;
    }

    return {
      toplam: kuponlar.length,
      bekleyen,
      onayli,
      reddedilen,
      aktifYayinda,
    };
  }, [kuponlar]);

  const filtrelenmisKuponlar = useMemo(() => {
    const arama = aramaMetni.trim().toLowerCase();
    return kuponlar.filter((k) => {
      if (filtre !== 'tum' && k.onay_durumu !== filtre) return false;
      if (arama) {
        const havuz = [k.mutfak_adi, k.kod, k.baslik, k.aciklama, k.admin_notu]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!havuz.includes(arama)) return false;
      }
      return true;
    });
  }, [kuponlar, filtre, aramaMetni]);

  const durumGuncelle = useCallback(
    async (param: {
      id: string;
      onay_durumu: MutfakKuponOnayDurumu;
      aktif: boolean;
      admin_notu: string;
    }): Promise<{ basarili: boolean; mesaj: string }> => {
      setGuncellenenId(param.id);
      try {
        const sonuc = await mutfakKuponuDurumGuncelle(param);
        if (sonuc.basarili) {
          setKuponlar((onceki) => {
            const guncel = onceki.map((k) =>
              k.id === param.id
                ? {
                    ...k,
                    onay_durumu: param.onay_durumu,
                    aktif: param.aktif,
                    admin_notu: param.admin_notu.trim(),
                    guncellenme_tarihi: new Date().toISOString(),
                  }
                : k
            );
            return mutfakKuponlariniSirala(guncel);
          });
        }
        return sonuc;
      } finally {
        setGuncellenenId(null);
      }
    },
    []
  );

  return {
    kuponlar,
    filtrelenmisKuponlar,
    yukleniyor,
    hata,
    filtre,
    aramaMetni,
    guncellenenId,
    istatistikler,
    setFiltre,
    setAramaMetni,
    kuponlariYenile: kuponlariYukle,
    durumGuncelle,
  };
}
