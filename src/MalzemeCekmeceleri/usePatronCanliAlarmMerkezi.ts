import { useState, useEffect, useCallback } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import { koleksiyonuCanliDinle } from '@/src/veritabani/VeritabaniServisi';
import {
  patronZilSesiCal,
  masaustuBildirimGonder,
  patronBildirimiEkle,
} from './PatronBildirimServisi';
import {
  sesMotorunuUyandir,
  sesMotoruCalisiyorMu,
} from './Android/ZilSesiOynatici';
import { tamamlananListedenEskileriTemizle } from './SiparisVeOdeme/siparisArsivServisi';
import {
  alarmKimliginiKaydet,
  alarmKimlikleriniTopluKaydet,
} from './Bildirim/kaliciBildirimHafizasi';

let ilkSiparisYuklendi = false;
let ilkSubeYuklendi = false;
let ilkTopluYuklendi = false;
let ilkTopluPayYuklendi = false;

export function usePatronCanliAlarmMerkezi() {
  const [sesAktifMi, setSesAktifMi] = useState<boolean>(sesMotoruCalisiyorMu());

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

      if (!ilkSiparisYuklendi) {
        alarmKimlikleriniTopluKaydet(
          siparisListesi
            .map((s) => String(s.id || s.siparis_kodu || ''))
            .filter(Boolean)
            .map((id) => `siparis:${id}`)
        );
        ilkSiparisYuklendi = true;
        void tamamlananListedenEskileriTemizle('siparisler', siparisListesi, 180);
        return;
      }

      // Yeni gelen ve daha önce çalınmamış aktif siparişleri bul
      siparisListesi.forEach((s) => {
        const id = String(s.id || s.siparis_kodu || '');
        if (!id || !alarmKimliginiKaydet(`siparis:${id}`)) return;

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

      if (!ilkSubeYuklendi) {
        alarmKimlikleriniTopluKaydet(
          subeListesi
            .map((s) => String(s.id || s.siparis_kodu || s.siparis_no || ''))
            .filter(Boolean)
            .map((rawId) => `sube:${rawId}`)
        );
        ilkSubeYuklendi = true;
        void tamamlananListedenEskileriTemizle('sube_siparisleri', subeListesi, 180);
        return;
      }

      subeListesi.forEach((s) => {
        const rawId = String(s.id || s.siparis_kodu || s.siparis_no || '');
        if (!rawId || !alarmKimliginiKaydet(`sube:${rawId}`)) return;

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

  // 3. Canlı 'toplu_siparis_talepleri' dinleyicisi (Toplu Sipariş / İhale Talepleri)
  useEffect(() => {
    if (!canliFirebaseAktifMi()) return;

    let aktif = true;

    const durdurToplu = koleksiyonuCanliDinle<any>('toplu_siparis_talepleri', (topluListesi) => {
      if (!aktif || !Array.isArray(topluListesi)) return;

      if (!ilkTopluYuklendi) {
        alarmKimlikleriniTopluKaydet(
          topluListesi
            .map((t) => String(t.id || t.talep_kodu || t.kimlik || ''))
            .filter(Boolean)
            .map((rawId) => `toplu:${rawId}`)
        );
        ilkTopluYuklendi = true;
        return;
      }

      topluListesi.forEach((t) => {
        const rawId = String(t.id || t.talep_kodu || t.kimlik || '');
        if (!rawId || !alarmKimliginiKaydet(`toplu:${rawId}`)) return;

        const hamDurum = String(t.durum || '').toLowerCase();
        const aktifTalepMi =
          !hamDurum ||
          hamDurum === 'beklemede' ||
          hamDurum === 'yeni' ||
          hamDurum === 'teklif_toplaniyor' ||
          hamDurum === 'onay_bekliyor' ||
          hamDurum === 'hazirlaniyor';

        if (aktifTalepMi) {
          const musteri = t.musteri_adi || t.ad_soyad || t.kurum_adi || 'Müşteri';
          const kisiSayisi = t.kisi_sayisi || t.porsiyon || t.adet || '';
          const baslik = '🍱 Yeni Toplu Sipariş / İhale Talebi!';
          const detay = `#${t.talep_kodu || rawId} • ${musteri} ${kisiSayisi ? `(${kisiSayisi} Kişilik)` : ''}`;

          patronZilSesiCal(baslik, detay);
          masaustuBildirimGonder(baslik, detay, `toplu-${rawId}`);
          patronBildirimiEkle(
            'toplu_ihale',
            baslik,
            detay,
            rawId,
            { hedefSekme: 'toplu_siparisler' }
          );
        }
      });
    });

    return () => {
      aktif = false;
      durdurToplu();
    };
  }, []);

  // 4. Canlı 'toplu_siparis_paylari' dinleyicisi (Mutfak Pay Alma Bildirimleri)
  useEffect(() => {
    if (!canliFirebaseAktifMi()) return;

    let aktif = true;

    const durdurTopluPay = koleksiyonuCanliDinle<any>('toplu_siparis_paylari', (payListesi) => {
      if (!aktif || !Array.isArray(payListesi)) return;

      if (!ilkTopluPayYuklendi) {
        alarmKimlikleriniTopluKaydet(
          payListesi
            .map((p) => String(p.id || ''))
            .filter(Boolean)
            .map((rawId) => `toplu_pay:${rawId}`)
        );
        ilkTopluPayYuklendi = true;
        return;
      }

      payListesi.forEach((p) => {
        const payId = String(p.id || '');
        if (!payId || !alarmKimliginiKaydet(`toplu_pay:${payId}`)) return;

        const mutfakAdi = String(p.mutfak_adi || p.sube_adi || 'Bir mutfak');
        const talepKodu = String(p.talep_kodu || p.talep_id || '');
        const miktar = Number(p.alinan_miktar ?? p.ustlenilen_miktar ?? p.miktar ?? 0);
        const birim = String(p.olcu_birimi || p.birim || 'birim');
        const baslik = '🤝 Toplu Sipariş Payı Alındı!';
        const detay = `${mutfakAdi}${talepKodu ? ` (#${talepKodu})` : ''}${
          miktar > 0 ? ` • ${miktar} ${birim} üstlendi` : ''
        }`;

        patronZilSesiCal(baslik, detay);
        masaustuBildirimGonder(baslik, detay, `toplu-pay-${payId}`);
        patronBildirimiEkle(
          'toplu_ihale',
          baslik,
          detay,
          String(p.talep_id || talepKodu || payId),
          { hedefSekme: 'toplu_siparisler' }
        );
      });
    });

    return () => {
      aktif = false;
      durdurTopluPay();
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
