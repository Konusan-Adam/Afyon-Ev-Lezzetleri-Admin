import { useState, useEffect, useCallback } from 'react';
import {
  abonelikDurumunuGuncelle,
  abonelikProgramlariniGetir,
  yemekAboneligiAyarlariniGetirVeyaOlustur,
  yemekAboneligiAyarlariniKaydet,
} from './yemekAboneligiServisi';
import {
  VARSAYILAN_YEMEK_ABONELIGI_AYARLARI,
  type AbonelikProgrami,
  type PatronMudahaleDurumu,
  type YemekAboneligiAyarlari,
} from './yemekAboneligiTipleri';

export function useYemekAboneligiYonetimi() {
  const [ayarlar, setAyarlar] = useState<YemekAboneligiAyarlari>(
    VARSAYILAN_YEMEK_ABONELIGI_AYARLARI
  );
  const [ayarYukleniyor, setAyarYukleniyor] = useState(true);
  const [ayarKaydediliyor, setAyarKaydediliyor] = useState(false);
  const [ayarKayitDurumu, setAyarKayitDurumu] = useState<'yok' | 'var' | 'otomatik_olusturuldu'>('var');
  const [ayarHatasi, setAyarHatasi] = useState<string | null>(null);

  const [programlar, setProgramlar] = useState<AbonelikProgrami[]>([]);
  const [programYukleniyor, setProgramYukleniyor] = useState(true);
  const [programHatasi, setProgramHatasi] = useState<string | null>(null);
  const [guncellenenProgramId, setGuncellenenProgramId] = useState<string | null>(null);

  const ayarlariYukle = useCallback(async () => {
    setAyarYukleniyor(true);
    setAyarHatasi(null);
    const sonuc = await yemekAboneligiAyarlariniGetirVeyaOlustur();
    setAyarlar(sonuc.ayarlar);
    if (sonuc.baglantiHatasi) {
      setAyarHatasi('yemek_aboneligi_ayarlari kaydı okunamadı; bağlantı kontrol ediniz.');
    } else if (sonuc.otomatikOlusturuldu) {
      setAyarKayitDurumu('otomatik_olusturuldu');
    } else {
      setAyarKayitDurumu(sonuc.kayitBulundu ? 'var' : 'yok');
    }
    setAyarYukleniyor(false);
  }, []);

  const programlariYukle = useCallback(async () => {
    setProgramYukleniyor(true);
    const sonuc = await abonelikProgramlariniGetir();
    setProgramlar(sonuc.programlar);
    setProgramHatasi(sonuc.hata);
    setProgramYukleniyor(false);
  }, []);

  useEffect(() => {
    void ayarlariYukle();
    void programlariYukle();
  }, [ayarlariYukle, programlariYukle]);

  const ayarlariKaydet = async (yeniAyarlar: YemekAboneligiAyarlari): Promise<boolean> => {
    setAyarKaydediliyor(true);
    setAyarHatasi(null);
    const ok = await yemekAboneligiAyarlariniKaydet(yeniAyarlar);
    if (ok) {
      setAyarlar({ ...yeniAyarlar, guncellenme_tarihi: new Date().toISOString() });
      setAyarKayitDurumu('var');
    } else {
      setAyarHatasi('Ayarlar veritabanına kaydedilemedi.');
    }
    setAyarKaydediliyor(false);
    return ok;
  };

  const durumMudahaleEt = async (
    programId: string,
    durum: PatronMudahaleDurumu,
    mutfakNotu: string
  ): Promise<{ basarili: boolean; mesaj: string }> => {
    setGuncellenenProgramId(programId);
    const sonuc = await abonelikDurumunuGuncelle({
      program_id: programId,
      durum,
      mutfak_notu: mutfakNotu,
    });
    if (sonuc.basarili) {
      setProgramlar((onceki) =>
        onceki.map((p) =>
          p.id === programId
            ? {
                ...p,
                durum,
                mutfak_notu: mutfakNotu.trim() || p.mutfak_notu,
                guncellenme_tarihi: new Date().toISOString(),
              }
            : p
        )
      );
    }
    setGuncellenenProgramId(null);
    return sonuc;
  };

  return {
    ayarlar,
    ayarYukleniyor,
    ayarKaydediliyor,
    ayarKayitDurumu,
    ayarHatasi,
    ayarlariYukle,
    ayarlariKaydet,
    programlar,
    programYukleniyor,
    programHatasi,
    guncellenenProgramId,
    programlariYukle,
    durumMudahaleEt,
  };
}
