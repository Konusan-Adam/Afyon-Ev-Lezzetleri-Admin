import { useState, useEffect } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import {
  belgeKaydet,
  koleksiyonuCanliDinle,
} from '@/src/veritabani/VeritabaniServisi';
import { patronZilSesiCal, masaustuBildirimGonder } from './PatronBildirimServisi';

const bilinenMenuIdleri = new Set<string>();
let ilkMenuYuklendi = false;

export interface CokluMenuKaydi {
  id: string;
  mutfak_id?: string;
  mutfak_adi?: string;
  baslik?: string;
  ad?: string;
  menu_adi?: string;
  aciklama?: string;
  kategori?: string;
  fiyat?: number;
  toplam_fiyat?: number;
  indirimli_fiyat?: number;
  gorsel_url?: string;
  urunler?: any[];
  yemekler?: any[];
  kalemler?: any[];
  ogeler?: any[];
  aktif_mi?: boolean;
  onay_durumu?: 'beklemede' | 'onaylandi' | 'reddedildi';
  onayli_mi?: boolean;
  red_gerekcesi?: string;
  olusturma_tarihi?: string;
  guncelleme_tarihi?: string;
}

export function useCanliCokluMenuler() {
  const [menuler, setMenuler] = useState<CokluMenuKaydi[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let aktif = true;
    let durdur = () => {};

    if (canliFirebaseAktifMi()) {
      durdur = koleksiyonuCanliDinle<CokluMenuKaydi>(
        'coklu_menuler',
        (veri) => {
          if (aktif) {
            const liste = veri || [];
            if (!ilkMenuYuklendi) {
              liste.forEach((m) => bilinenMenuIdleri.add(m.id));
              ilkMenuYuklendi = true;
            } else {
              liste.forEach((m) => {
                if (!bilinenMenuIdleri.has(m.id)) {
                  bilinenMenuIdleri.add(m.id);
                  if (!m.onay_durumu || m.onay_durumu === 'beklemede') {
                    const baslik = '🍲 Yeni Çoklu Menü Onayı!';
                    const ad = m.baslik || m.menu_adi || m.ad || 'Yeni Menü Paketi';
                    const detay = `${m.mutfak_adi || 'Mutfak'} — "${ad}" onayı bekliyor.`;
                    patronZilSesiCal(baslik, detay);
                    masaustuBildirimGonder(baslik, detay);
                  }
                }
              });
            }
            setMenuler(liste);
            setYukleniyor(false);
          }
        },
        () => {
          if (aktif) setYukleniyor(false);
        }
      );
    } else {
      setYukleniyor(false);
    }

    return () => {
      aktif = false;
      durdur();
    };
  }, []);

  const menuOnayGuncelle = async (
    menuId: string,
    onayli: boolean,
    redGerekcesi = ''
  ) => {
    const yeniDurum: 'onaylandi' | 'reddedildi' = onayli ? 'onaylandi' : 'reddedildi';
    const guncelAlanlar = {
      onay_durumu: yeniDurum,
      onayli_mi: onayli,
      red_gerekcesi: onayli ? '' : redGerekcesi,
      guncelleme_tarihi: new Date().toISOString(),
    };

    setMenuler((onceki) =>
      onceki.map((m) => (m.id === menuId ? { ...m, ...guncelAlanlar } : m))
    );

    if (canliFirebaseAktifMi()) {
      try {
        await belgeKaydet('coklu_menuler', menuId, guncelAlanlar);
      } catch (err) {
        console.warn('Çoklu menü onay güncelleme hatası:', err);
      }
    }
  };

  const bekleyenSayisi = menuler.filter(
    (m) => !m.onay_durumu || m.onay_durumu === 'beklemede'
  ).length;

  return { menuler, setMenuler, bekleyenSayisi, yukleniyor, menuOnayGuncelle };
}
