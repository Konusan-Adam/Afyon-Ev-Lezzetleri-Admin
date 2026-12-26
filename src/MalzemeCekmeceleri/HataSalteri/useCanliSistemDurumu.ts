import { useState, useEffect } from 'react';
import { belgeKaydet, koleksiyonuCanliDinle } from '@/src/veritabani/VeritabaniServisi';
import { SistemDurumuAyari, VARSAYILAN_SISTEM_DURUMU } from './SistemDurumuTipleri';

const YEREL_DURUM_ANAHTARI = 'afyon_sistem_durumu_v1';

function yerelDurumOku(): SistemDurumuAyari {
  try {
    const ham = localStorage.getItem(YEREL_DURUM_ANAHTARI);
    if (ham) {
      return { ...VARSAYILAN_SISTEM_DURUMU, ...JSON.parse(ham) };
    }
  } catch {}
  return VARSAYILAN_SISTEM_DURUMU;
}

function booleanOku(deger: unknown, varsayilan: boolean): boolean {
  if (typeof deger === 'boolean') return deger;
  if (deger === 1 || deger === '1' || deger === 'true') return true;
  if (deger === 0 || deger === '0' || deger === 'false') return false;
  return varsayilan;
}

export function useCanliSistemDurumu() {
  const [ayar, setAyar] = useState<SistemDurumuAyari>(() => yerelDurumOku());
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    let aktif = true;
    const durdur = koleksiyonuCanliDinle<any>(
      'genel_ayarlar',
      (belgeler) => {
        if (!aktif) return;
        const kayit = (belgeler || []).find((b) => b.id === 'sistem_durumu');
        if (kayit) {
          const birlesik: SistemDurumuAyari = {
            id: 'sistem_durumu',
            bakim_modu_aktif: booleanOku(kayit.bakim_modu_aktif, false),
            baslik: typeof kayit.baslik === 'string' && kayit.baslik.trim() ? kayit.baslik : VARSAYILAN_SISTEM_DURUMU.baslik,
            mesaj: typeof kayit.mesaj === 'string' && kayit.mesaj.trim() ? kayit.mesaj : VARSAYILAN_SISTEM_DURUMU.mesaj,
            tahmini_sure:
              typeof kayit.tahmini_sure === 'string' && kayit.tahmini_sure.trim()
                ? kayit.tahmini_sure
                : VARSAYILAN_SISTEM_DURUMU.tahmini_sure,
            otomatik_hata_bildirimi: booleanOku(kayit.otomatik_hata_bildirimi, true),
            son_hata_ozeti: String(kayit.son_hata_ozeti || ''),
            son_hata_kaynagi: String(kayit.son_hata_kaynagi || ''),
            son_hata_zamani: String(kayit.son_hata_zamani || ''),
            son_hata_kodu: String(kayit.son_hata_kodu || ''),
            guncellenme_tarihi: String(kayit.guncellenme_tarihi || ''),
          };
          setAyar(birlesik);
          try {
            localStorage.setItem(YEREL_DURUM_ANAHTARI, JSON.stringify(birlesik));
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
      durdur();
    };
  }, []);

  const ayariKaydet = async (guncelleme: Partial<SistemDurumuAyari>): Promise<boolean> => {
    const paket: SistemDurumuAyari = {
      ...ayar,
      ...guncelleme,
      id: 'sistem_durumu',
      baslik: (guncelleme.baslik ?? ayar.baslik).trim() || VARSAYILAN_SISTEM_DURUMU.baslik,
      mesaj: (guncelleme.mesaj ?? ayar.mesaj).trim() || VARSAYILAN_SISTEM_DURUMU.mesaj,
      tahmini_sure: (guncelleme.tahmini_sure ?? ayar.tahmini_sure).trim() || VARSAYILAN_SISTEM_DURUMU.tahmini_sure,
      guncellenme_tarihi: new Date().toISOString(),
    };
    const basarili = await belgeKaydet('genel_ayarlar', 'sistem_durumu', paket);
    if (!basarili) return false;
    setAyar(paket);
    try {
      localStorage.setItem(YEREL_DURUM_ANAHTARI, JSON.stringify(paket));
    } catch {}
    return true;
  };

  const sonHatayiTemizle = async (): Promise<boolean> => {
    return ayariKaydet({
      son_hata_ozeti: '',
      son_hata_kaynagi: '',
      son_hata_zamani: '',
      son_hata_kodu: '',
    });
  };

  return { ayar, yukleniyor, ayariKaydet, sonHatayiTemizle };
}
