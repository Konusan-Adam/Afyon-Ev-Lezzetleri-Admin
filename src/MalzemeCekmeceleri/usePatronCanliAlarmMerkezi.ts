import { useState, useEffect, useRef, useCallback } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';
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
          masaustuBildirimGonder(baslik, detay);
        }
      });
    });

    return () => {
      aktif = false;
      durdurSiparisler();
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
