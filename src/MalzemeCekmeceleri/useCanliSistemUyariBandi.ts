import { useState, useEffect } from 'react';
import { belgeKaydet, koleksiyonuCanliDinle } from '@/src/veritabani/VeritabaniServisi';

export type VurguTipi = 'uyari' | 'bilgi' | 'acil';

export interface SistemUyariBandiAyari {
  id?: string;
  aktif_mi: boolean;
  metin: string;
  vurgu_tipi: VurguTipi;
  guncellenme_tarihi?: string;
}

export const VARSAYILAN_UYARI_BANDI: SistemUyariBandiAyari = {
  aktif_mi: false,
  metin: '⚠️ CANLI TEST YAYINI: Sitemiz şu anda test aşamasındadır. Gerçek sipariş kabul edilmemektedir.',
  vurgu_tipi: 'uyari',
};

const YEREL_UYARI_ANAHTARI = 'afyon_sistem_uyari_bandi';

function yerelAyarOku(): SistemUyariBandiAyari {
  try {
    const ham = localStorage.getItem(YEREL_UYARI_ANAHTARI);
    if (ham) {
      return { ...VARSAYILAN_UYARI_BANDI, ...JSON.parse(ham) };
    }
  } catch {}
  return VARSAYILAN_UYARI_BANDI;
}

function aktifMiOku(deger: unknown, varsayilan: boolean): boolean {
  if (typeof deger === 'boolean') return deger;
  if (deger === 1 || deger === '1' || deger === 'true') return true;
  if (deger === 0 || deger === '0' || deger === 'false') return false;
  return varsayilan;
}

export function useCanliSistemUyariBandi() {
  const [ayar, setAyar] = useState<SistemUyariBandiAyari>(() => yerelAyarOku());
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    let aktif = true;

    const abonelikDurdur = koleksiyonuCanliDinle<any>(
      'genel_ayarlar',
      (belgeler) => {
        if (!aktif) return;
        const veri = (belgeler || []).find((b) => b.id === 'sistem_uyari_bandi');
        if (veri) {
          const birlesik: SistemUyariBandiAyari = {
            id: veri.id,
            aktif_mi: aktifMiOku(veri.aktif_mi, VARSAYILAN_UYARI_BANDI.aktif_mi),
            metin: typeof veri.metin === 'string' && veri.metin ? veri.metin : VARSAYILAN_UYARI_BANDI.metin,
            vurgu_tipi: ['uyari', 'bilgi', 'acil'].includes(veri.vurgu_tipi) ? veri.vurgu_tipi : 'uyari',
            guncellenme_tarihi: veri.guncellenme_tarihi || new Date().toISOString(),
          };
          setAyar(birlesik);
          try {
            localStorage.setItem(YEREL_UYARI_ANAHTARI, JSON.stringify(birlesik));
          } catch {}
        }
        setYukleniyor(false);
      },
      () => {
        if (aktif) setYukleniyor(false);
      }
    );

    return () => {
      aktif = false;
      abonelikDurdur();
    };
  }, []);

  const ayariKaydet = async (yeniVeri: Partial<SistemUyariBandiAyari>): Promise<boolean> => {
    const guncelPaket: SistemUyariBandiAyari = {
      id: 'sistem_uyari_bandi',
      aktif_mi: typeof yeniVeri.aktif_mi === 'boolean' ? yeniVeri.aktif_mi : ayar.aktif_mi,
      metin: (yeniVeri.metin ?? ayar.metin).trim() || VARSAYILAN_UYARI_BANDI.metin,
      vurgu_tipi: yeniVeri.vurgu_tipi ?? ayar.vurgu_tipi,
      guncellenme_tarihi: new Date().toISOString(),
    };

    const basarili = await belgeKaydet('genel_ayarlar', 'sistem_uyari_bandi', guncelPaket);
    if (!basarili) {
      return false;
    }

    setAyar(guncelPaket);
    try {
      localStorage.setItem(YEREL_UYARI_ANAHTARI, JSON.stringify(guncelPaket));
    } catch {}

    return true;
  };

  return {
    ayar,
    yukleniyor,
    ayariKaydet,
  };
}
