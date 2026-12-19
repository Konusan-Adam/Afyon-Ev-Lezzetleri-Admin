import { useState, useEffect } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import {
  belgeKaydet,
  belgeSil,
  koleksiyonuCanliDinle
} from '@/src/veritabani/VeritabaniServisi';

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

import { patronZilSesiCal, masaustuBildirimGonder } from './PatronBildirimServisi';
import {
  alarmKimliginiKaydet,
  alarmKimlikleriniTopluKaydet,
} from './Bildirim/kaliciBildirimHafizasi';

let ilkKacirilanVerisiAlindi = false;

/**
 * Firestore'daki `kacirilan_siparisler` koleksiyonunu canlı dinleyen hook
 */
export function useCanliKacirilanSiparisler() {
  const [talepler, setTalepler] = useState<KacirilanSiparis[]>(() => {
    const baslangic = yerelKacirilanSiparisleriGetir();
    alarmKimlikleriniTopluKaydet(baslangic.filter((k) => k?.id).map((k) => `kacirilan:${k.id}`));
    return baslangic;
  });
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    let aktif = true;
    let abonelikDurdur = () => {};

    if (canliFirebaseAktifMi()) {
      abonelikDurdur = koleksiyonuCanliDinle<KacirilanSiparis>(
        'kacirilan_siparisler',
        (veriler) => {
          if (!aktif) return;
          if (veriler && Array.isArray(veriler)) {
            const sirali = [...veriler].sort((a, b) => {
              const tA = new Date(a.olusturma_tarihi || 0).getTime();
              const tB = new Date(b.olusturma_tarihi || 0).getTime();
              return tB - tA;
            });

            // Yeni gelen sıcak talep varsa kalıcı hafızaya göre tek sefer alarm ve bildirim tetikle
            if (!ilkKacirilanVerisiAlindi) {
              alarmKimlikleriniTopluKaydet(sirali.filter((k) => k?.id).map((k) => `kacirilan:${k.id}`));
              ilkKacirilanVerisiAlindi = true;
            } else {
              sirali.forEach((k) => {
                if (k?.id && alarmKimliginiKaydet(`kacirilan:${k.id}`)) {
                  if (k.durum === 'yeni' || !k.durum) {
                    const baslik = '🚨 Kaçırılan Sıcak Sipariş Talebi!';
                    const detay = `${k.musteri_adi || 'Müşteri'} — Sepet: ₺${Number(k.toplam_tutar || 0).toFixed(2)}`;
                    patronZilSesiCal(baslik, detay);
                    masaustuBildirimGonder(baslik, detay, `kacirilan-${k.id}`);
                  }
                }
              });
            }

            setTalepler(sirali);
            yerelKacirilanSiparisleriKaydet(sirali);
          }
          setYukleniyor(false);
        },
        () => {
          if (aktif) setYukleniyor(false);
        }
      );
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
