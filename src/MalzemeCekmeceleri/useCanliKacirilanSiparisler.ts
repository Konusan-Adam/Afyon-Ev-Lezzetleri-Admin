import { useState, useEffect } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import {
  belgeKaydet,
  belgeSil,
  koleksiyonGetir,
  koleksiyonuCanliDinle
} from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { patronBildirimiEkle } from './PatronBildirimServisi';

export type KacirilanSiparisDurumu = 'yeni' | 'incelendi' | 'donus_yapildi';

export interface KacirilanSiparisUrun {
  baslik: string;
  adet: number;
  birim_fiyat: number;
}

export interface KacirilanSiparis {
  id: string;
  musteri_adi: string;
  musteri_telefon: string;
  mutfak_id?: string;
  mutfak_adi?: string;
  sube_adi?: string;
  urunler: KacirilanSiparisUrun[];
  toplam_tutar: number;
  mahalle?: string;
  teslimat_adresi?: string;
  odeme_yontemi?: string;
  durum: KacirilanSiparisDurumu;
  olusturma_tarihi: string;
  not?: string;
}

const YEREL_DEPO_ANAHTARI = 'afyon_kacirilan_siparisler_v1';

export const yerelKacirilanSiparisleriGetir = (): KacirilanSiparis[] => {
  if (typeof window === 'undefined') return [];
  try {
    const ham = localStorage.getItem(YEREL_DEPO_ANAHTARI);
    return ham ? JSON.parse(ham) : [];
  } catch {
    return [];
  }
};

export const yerelKacirilanSiparisleriKaydet = (liste: KacirilanSiparis[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(YEREL_DEPO_ANAHTARI, JSON.stringify(liste));
  } catch {}
};

/**
 * Test modunda sepette onay butonuna basan müşterinin kaçırılan sipariş talebini kaydeder
 * ve patron paneline anında sesli bildirim fırlatır.
 */
export const kacirilanSiparisKaydet = async (
  veri: Omit<KacirilanSiparis, 'id' | 'olusturma_tarihi' | 'durum'> &
    Partial<Pick<KacirilanSiparis, 'durum' | 'olusturma_tarihi'>>
): Promise<string> => {
  const yeniId = `kacirilan_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const kayit: KacirilanSiparis = {
    ...veri,
    id: yeniId,
    durum: veri.durum || 'yeni',
    olusturma_tarihi: veri.olusturma_tarihi || new Date().toISOString()
  };

  // Yerel depoyu güncelle
  const mevcut = yerelKacirilanSiparisleriGetir();
  mevcut.unshift(kayit);
  yerelKacirilanSiparisleriKaydet(mevcut);

  // Canlı Firestore'a kaydet
  if (canliFirebaseAktifMi()) {
    try {
      await belgeKaydet('kacirilan_siparisler', kayit.id, kayit);
    } catch (hata) {
      console.warn('Kaçırılan sipariş Firestore kayıt uyarısı:', hata);
    }
  }

  // Patron bildirimini tetikle
  try {
    const urunOzet = (kayit.urunler || [])
      .map((u) => `${u.adet}x ${u.baslik}`)
      .slice(0, 3)
      .join(', ');
    const detayMetni = `${kayit.musteri_adi} (${kayit.musteri_telefon}) • ₺${kayit.toplam_tutar.toFixed(2)} • ${urunOzet || 'Ürünler'}`;

    patronBildirimiEkle(
      'kacirilan_siparis',
      '⚠️ Kaçırılan Müşteri Siparişi (Test Aşaması)',
      detayMetni,
      kayit.id,
      { hedefSekme: 'kacirilan_siparisler' }
    );
  } catch (err) {
    console.warn('Patron bildirim tetikleme hatası:', err);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('afyon_kacirilan_siparis_guncellendi', { detail: kayit }));
  }

  return yeniId;
};

/**
 * Kaçırılan sipariş talebinin durumunu günceller ('yeni' | 'incelendi' | 'donus_yapildi')
 */
export const kacirilanDurumGuncelle = async (
  id: string,
  yeniDurum: KacirilanSiparisDurumu
): Promise<void> => {
  const mevcut = yerelKacirilanSiparisleriGetir();
  const guncel = mevcut.map((k) => (k.id === id ? { ...k, durum: yeniDurum } : k));
  yerelKacirilanSiparisleriKaydet(guncel);

  if (canliFirebaseAktifMi()) {
    try {
      await belgeKaydet('kacirilan_siparisler', id, { durum: yeniDurum });
    } catch (err) {
      console.warn('Firestore durum güncelleme uyarısı:', err);
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('afyon_kacirilan_siparis_guncellendi', { detail: { id, durum: yeniDurum } }));
  }
};

/**
 * Kaçırılan sipariş kaydını siler
 */
export const kacirilanSiparisSil = async (id: string): Promise<void> => {
  const mevcut = yerelKacirilanSiparisleriGetir();
  const guncel = mevcut.filter((k) => k.id !== id);
  yerelKacirilanSiparisleriKaydet(guncel);

  if (canliFirebaseAktifMi()) {
    try {
      await belgeSil('kacirilan_siparisler', id);
    } catch (err) {
      console.warn('Firestore sipariş silme uyarısı:', err);
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('afyon_kacirilan_siparis_guncellendi', { detail: { id, silindi: true } }));
  }
};

/**
 * Firestore'daki `kacirilan_siparisler` koleksiyonunu canlı dinleyen hook
 */
export function useCanliKacirilanSiparisler() {
  const [talepler, setTalepler] = useState<KacirilanSiparis[]>(yerelKacirilanSiparisleriGetir());
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    let aktif = true;
    let abonelikDurdur = () => {};

    if (canliFirebaseAktifMi()) {
      koleksiyonGetir<KacirilanSiparis>('kacirilan_siparisler')
        .then((veriler) => {
          if (!aktif) return;
          if (veriler && Array.isArray(veriler)) {
            const sirali = [...veriler].sort((a, b) => {
              const tA = new Date(a.olusturma_tarihi || 0).getTime();
              const tB = new Date(b.olusturma_tarihi || 0).getTime();
              return tB - tA;
            });
            setTalepler(sirali);
            yerelKacirilanSiparisleriKaydet(sirali);
          }
          setYukleniyor(false);
        })
        .catch(() => {
          if (aktif) setYukleniyor(false);
        });

      abonelikDurdur = koleksiyonuCanliDinle<KacirilanSiparis>('kacirilan_siparisler', (veriler) => {
        if (!aktif) return;
        if (veriler && Array.isArray(veriler)) {
          const sirali = [...veriler].sort((a, b) => {
            const tA = new Date(a.olusturma_tarihi || 0).getTime();
            const tB = new Date(b.olusturma_tarihi || 0).getTime();
            return tB - tA;
          });
          setTalepler(sirali);
          yerelKacirilanSiparisleriKaydet(sirali);
        }
        setYukleniyor(false);
      });
    } else {
      setYukleniyor(false);
    }

    const yerelDinleyici = () => {
      setTalepler(yerelKacirilanSiparisleriGetir());
    };

    window.addEventListener('afyon_kacirilan_siparis_guncellendi', yerelDinleyici);

    return () => {
      aktif = false;
      abonelikDurdur();
      window.removeEventListener('afyon_kacirilan_siparis_guncellendi', yerelDinleyici);
    };
  }, []);

  const yeniSayisi = talepler.filter((t) => t.durum === 'yeni').length;

  return {
    talepler,
    yeniSayisi,
    yukleniyor,
    durumGuncelle: kacirilanDurumGuncelle,
    talepSil: kacirilanSiparisSil
  };
}
