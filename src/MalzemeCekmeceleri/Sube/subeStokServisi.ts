import { useState, useEffect } from 'react';
import { GelAlSubesi, SubeStokTipi } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi, belgeGetir, belgeKaydet, belgeSil, koleksiyonuCanliDinle } from '@/src/veritabani/VeritabaniServisi';
import { patronZilSesiCal, patronBildirimiEkle } from '@/src/MalzemeCekmeceleri/PatronBildirimServisi';
import { mariaDbSubeStokIslem, SubeStokKalem } from '@/src/veritabani/MariaDbServisi';

export function subeStokServisi(seciliSubeId?: string) {
  const [stoklar, setStoklar] = useState<SubeStokTipi[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let iptal = false;
    let durdur = () => {};

    if (canliFirebaseAktifMi()) {
      durdur = koleksiyonuCanliDinle<SubeStokTipi>(
        'sube_stoklari',
        (guncel) => {
          if (!iptal && Array.isArray(guncel)) {
            setStoklar(guncel);
            setYukleniyor(false);
          }
        },
        () => {
          if (!iptal) {
            setStoklar([]);
            setYukleniyor(false);
          }
        }
      );
    } else {
      setStoklar([]);
      setYukleniyor(false);
    }

    return () => {
      iptal = true;
      durdur();
    };
  }, []);

  const stokGuncelle = async (stokId: string, degisim: Partial<SubeStokTipi>) => {
    const eski = stoklar.find((s) => s.id === stokId);
    const yeni = { ...eski, ...degisim, guncellenme_tarihi: 'Az önce' } as SubeStokTipi;
    setStoklar((prev) => prev.map((s) => (s.id === stokId ? yeni : s)));
    if (canliFirebaseAktifMi()) {
      await belgeKaydet('sube_stoklari', stokId, yeni);
    }

    if (degisim.stok_adedi !== undefined && degisim.stok_adedi <= 0) {
      patronZilSesiCal();
      patronBildirimiEkle(
        'genel',
        '⚠️ Tezgâh Stoğu Tükendi!',
        `${yeni.ad || yeni.urun_adi} ürününün stoğu sıfırlandı.`,
        stokId,
        { hedefSekme: 'gel_al_subeleri', subeId: yeni.sube_id }
      );
    }
  };

  const stokEkle = async (yeni: Omit<SubeStokTipi, 'id'>): Promise<boolean> => {
    const temizSubeId = String(yeni.sube_id || '').trim();
    if (!temizSubeId) return false;

    let gercekSubeId = temizSubeId;
    if (canliFirebaseAktifMi()) {
      const gercekSube = await belgeGetir<GelAlSubesi>('gel_al_subeleri', temizSubeId);
      if (!gercekSube) {
        console.warn('Geçersiz veya bulunamayan şube ID ile stok ekleme engellendi:', temizSubeId);
        return false;
      }
      gercekSubeId = gercekSube.id || temizSubeId;
    }

    const id = `sube-urun-${Date.now()}`;
    const veri: SubeStokTipi = {
      ...yeni,
      id,
      sube_id: gercekSubeId,
      yemek_id: String(yeni.yemek_id || ''),
      tedarikci_id: String(yeni.tedarikci_id || ''),
      tedarikci_adi: String(yeni.tedarikci_adi || ''),
      fiyat: Number(yeni.fiyat || 0),
      alis_fiyati: Number(yeni.alis_fiyati || 0),
      stok_adedi: Number(yeni.stok_adedi || 0),
      marka: 'Afyon Ev Lezzetleri',
      guncellenme_tarihi: 'Şimdi'
    };

    if (canliFirebaseAktifMi()) {
      const basarili = await belgeKaydet('sube_stoklari', id, veri);
      if (!basarili) return false;
    }
    setStoklar((prev) => [...prev, veri]);
    return true;
  };

  const stokSil = async (id: string) => {
    if (canliFirebaseAktifMi()) {
      const basarili = await belgeSil('sube_stoklari', id);
      if (!basarili) return;
    }
    setStoklar((prev) => prev.filter((s) => s.id !== id));
  };

  const filtrelenmisStoklar = seciliSubeId
    ? stoklar.filter((s) => s.sube_id === seciliSubeId)
    : stoklar;

  return { stoklar: filtrelenmisStoklar, yukleniyor, stokGuncelle, stokEkle, stokSil };
}

export async function subeStokDus(kalemler: SubeStokKalem[]): Promise<{ basarili: boolean; mesaj?: string }> {
  return mariaDbSubeStokIslem('sube_stok_dus', kalemler);
}

export async function subeStokIadeEt(kalemler: SubeStokKalem[]): Promise<{ basarili: boolean; mesaj?: string }> {
  return mariaDbSubeStokIslem('sube_stok_iade', kalemler);
}
