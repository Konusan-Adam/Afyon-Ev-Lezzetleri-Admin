import { useState, useEffect } from 'react';
import { 
  ReklamAyarlari, 
  TepeBantOgesi, 
  AnaAfisOgesi, 
  KareReklamOgesi 
} from '@/src/veritabani/GercekVeriYardimcisi';
import { 
  koleksiyonuCanliDinle, 
  koleksiyonGetirDetayli, 
  belgeKaydet 
} from '@/src/veritabani/FirebaseKoleksiyonServisi';

export const VARSAYILAN_REKLAM_VERILERI: ReklamAyarlari = {
  tepeBantAktif: false,
  tepeMetin: '',
  afisAktif: false,
  afisBaslik: '',
  afisAciklama: '',
  afisGorselUrl: '',
  kareReklamAktif: false,
  kareBaslik: '',
  kareAciklama: '',
  kareGorselUrl: '',
  tepeBantListesi: [],
  anaAfisListesi: [],
  kareReklamListesi: []
};

const YEREL_REKLAM_ANAHTARI = 'afyon_reklam_ayarlari';

function yerelReklamOku(): ReklamAyarlari {
  try {
    const kayitli = localStorage.getItem(YEREL_REKLAM_ANAHTARI);
    if (kayitli) {
      return { ...VARSAYILAN_REKLAM_VERILERI, ...JSON.parse(kayitli) };
    }
  } catch {}
  return VARSAYILAN_REKLAM_VERILERI;
}

export function useCanliReklamAyarlari() {
  const [ayarlar, setAyarlar] = useState<ReklamAyarlari>(() => yerelReklamOku());
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let aktif = true;

    const abonelikDurdur = koleksiyonuCanliDinle<any>('reklam_ayarlari', (list) => {
      if (!aktif) return;
      const ana = list.find((item) => item.id === 'ana_ayarlar');
      if (ana) {
        const birlesik = { ...VARSAYILAN_REKLAM_VERILERI, ...ana };
        setAyarlar(birlesik);
        try {
          localStorage.setItem(YEREL_REKLAM_ANAHTARI, JSON.stringify(birlesik));
        } catch {}
      }
      setYukleniyor(false);
    }, () => {
      if (aktif) setYukleniyor(false);
    });

    koleksiyonGetirDetayli<any>('reklam_ayarlari').then(({ veriler, yetkiHatasi }) => {
      if (!aktif) return;
      const ana = veriler.find((item) => item.id === 'ana_ayarlar');
      if (ana) {
        const birlesik = { ...VARSAYILAN_REKLAM_VERILERI, ...ana };
        setAyarlar(birlesik);
        try {
          localStorage.setItem(YEREL_REKLAM_ANAHTARI, JSON.stringify(birlesik));
        } catch {}
      }
      setYukleniyor(false);
    }).catch(() => {
      if (aktif) setYukleniyor(false);
    });

    return () => {
      aktif = false;
      abonelikDurdur();
    };
  }, []);

  const reklamAyarlariniGuncelle = async (yeniAyarlar: ReklamAyarlari): Promise<boolean> => {
    setAyarlar(yeniAyarlar);
    try {
      localStorage.setItem(YEREL_REKLAM_ANAHTARI, JSON.stringify(yeniAyarlar));
    } catch {}
    try {
      const basarili = await belgeKaydet('reklam_ayarlari', 'ana_ayarlar', {
        ...yeniAyarlar,
        guncellenme_tarihi: new Date().toISOString()
      });
      return basarili;
    } catch (hata) {
      console.warn('Canlı reklam ayarı kaydetme hatası:', hata);
      return false;
    }
  };

  return {
    ayarlar,
    tepeBantListesi: ayarlar.tepeBantListesi || [],
    anaAfisListesi: ayarlar.anaAfisListesi || [],
    kareReklamListesi: ayarlar.kareReklamListesi || [],
    yukleniyor,
    reklamAyarlariniGuncelle
  };
}
