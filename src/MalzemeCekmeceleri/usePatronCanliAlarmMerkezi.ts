import { useState, useEffect, useRef, useCallback } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import { koleksiyonuCanliDinle } from '@/src/veritabani/VeritabaniServisi';
import {
  patronZilSesiCal,
  masaustuBildirimGonder,
} from './PatronBildirimServisi';
import {
  sesMotorunuUyandir,
  sesMotoruCalisiyorMu,
} from './Android/ZilSesiOynatici';
import { tamamlananListedenEskileriTemizle } from './SiparisVeOdeme/siparisArsivServisi';

// Sayfa yenilemelerinde veya bileşen unmount/mount anlarında aynı siparişin tekrar çalmasını önleyen modül hafızası
const calinanSiparisKimlikleri = new Set<string>();

export function usePatronCanliAlarmMerkezi() {
  const [sesAktifMi, setSesAktifMi] = useState<boolean>(sesMotoruCalisiyorMu());
  const ilkSiparisYuklendiRef = useRef<boolean>(false);

  // Ses motoru durumunu periyodik ve etkileşimle takip et
  const sesDurumunuGuncelle = useCallback(() => {
    setSesAktifMi(sesMotoruCalisiyorMu());
  }, []);

  useEffect(() => {
    sesDurumunuGuncelle();
    const dinleyici = () => {
      sesMotorunuUyandir();
      sesDurumunuGuncelle();
    };

    window.addEventListener('pointerdown', dinleyici, { passive: true });
    window.addEventListener('click', dinleyici, { passive: true });
    window.addEventListener('touchstart', dinleyici, { passive: true });
    window.addEventListener('keydown', dinleyici, { passive: true });

    const aralik = setInterval(sesDurumunuGuncelle, 2500);

    return () => {
      window.removeEventListener('pointerdown', dinleyici);
      window.removeEventListener('click', dinleyici);
      window.removeEventListener('touchstart', dinleyici);
      window.removeEventListener('keydown', dinleyici);
      clearInterval(aralik);
    };
  }, [sesDurumunuGuncelle]);

  const ilkSubeYuklendiRef = useRef<boolean>(false);

  // 1. Canlı 'siparisler' dinleyicisi (Normal siparişler)
  useEffect(() => {
    if (!canliFirebaseAktifMi()) return;

    let aktif = true;

    const durdurSiparisler = koleksiyonuCanliDinle<any>('siparisler', (siparisListesi) => {
      if (!aktif || !Array.isArray(siparisListesi)) return;

      if (!ilkSiparisYuklendiRef.current) {
        siparisListesi.forEach((s) => {
          const id = String(s.id || s.siparis_kodu || '');
          if (id) calinanSiparisKimlikleri.add(id);
        });
        ilkSiparisYuklendiRef.current = true;
        void tamamlananListedenEskileriTemizle('siparisler', siparisListesi, 180);
        return;
      }

      // Yeni gelen ve daha önce çalınmamış aktif siparişleri bul
      siparisListesi.forEach((s) => {
        const id = String(s.id || s.siparis_kodu || '');
        if (!id || calinanSiparisKimlikleri.has(id)) return;

        calinanSiparisKimlikleri.add(id);

        const hamDurum = String(s.durum || s.asama || '').toLowerCase();
        const aktifSiparisMi =
          !hamDurum ||
          hamDurum === 'hazirlaniyor' ||
          hamDurum === 'beklemede' ||
          hamDurum === 'yeni' ||
          hamDurum === 'kuryede' ||
          hamDurum === 'yolda';

        if (aktifSiparisMi) {
          const musteri = s.musteri_adi || s.musteri || 'Müşteri';
          const tutar = Number(s.toplam_tutar || s.tutar || 0);
          const baslik = '🔔 Yeni Normal Sipariş Geldi!';
          const detay = `#${id} • ${musteri} (₺${tutar.toFixed(2)})`;

          patronZilSesiCal(baslik, detay);
          masaustuBildirimGonder(baslik, detay, `siparis-${id}`);
        }
      });
    });

    return () => {
      aktif = false;
      durdurSiparisler();
    };
  }, []);

  // 2. Canlı 'sube_siparisleri' dinleyicisi (Gel-Al Şube siparişleri)
  useEffect(() => {
    if (!canliFirebaseAktifMi()) return;

    let aktif = true;

    const durdurSube = koleksiyonuCanliDinle<any>('sube_siparisleri', (subeListesi) => {
      if (!aktif || !Array.isArray(subeListesi)) return;

      if (!ilkSubeYuklendiRef.current) {
        subeListesi.forEach((s) => {
          const rawId = String(s.id || s.siparis_kodu || s.siparis_no || '');
          if (rawId) calinanSiparisKimlikleri.add('sube_' + rawId);
        });
        ilkSubeYuklendiRef.current = true;
        void tamamlananListedenEskileriTemizle('sube_siparisleri', subeListesi, 180);
        return;
      }

      subeListesi.forEach((s) => {
        const rawId = String(s.id || s.siparis_kodu || s.siparis_no || '');
        const id = 'sube_' + rawId;
        if (!rawId || calinanSiparisKimlikleri.has(id)) return;

        calinanSiparisKimlikleri.add(id);

        const hamDurum = String(s.durum || '').toLowerCase();
        const aktifMi = !hamDurum || hamDurum === 'hazirlaniyor' || hamDurum === 'beklemede' || hamDurum === 'yeni';

        if (aktifMi) {
          const sube = s.sube_adi || 'Gel-Al Şubesi';
          const musteri = s.musteri_adi || 'Müşteri';
          const tutar = Number(s.toplam_tutar || 0);
          const baslik = '🛍️ Yeni Şube Siparişi Geldi!';
          const detay = `#${rawId} • ${sube} (${musteri} - ₺${tutar.toFixed(2)})`;

          patronZilSesiCal(baslik, detay);
          masaustuBildirimGonder(baslik, detay, `sube-${rawId}`);
        }
      });
    });

    return () => {
      aktif = false;
      durdurSube();
    };
  }, []);

  const sesiEtkinlestir = () => {
    sesMotorunuUyandir();
    setSesAktifMi(true);
    patronZilSesiCal('Afyon Ses Testi', 'Ses motoru başarıyla etkinleştirildi.');
  };

  return {
    sesAktifMi,
    sesiEtkinlestir,
  };
}
