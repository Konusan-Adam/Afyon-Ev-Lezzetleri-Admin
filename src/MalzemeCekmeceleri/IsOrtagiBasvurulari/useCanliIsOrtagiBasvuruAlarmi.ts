import { useState, useEffect } from 'react';
import { isOrtagiBasvurulariniGetir } from './isOrtagiBasvuruServisi';
import {
  patronZilSesiCal,
  masaustuBildirimGonder,
  patronBildirimiEkle,
} from '../PatronBildirimServisi';
import {
  alarmKimliginiKaydet,
  alarmKimlikleriniTopluKaydet,
} from '../Bildirim/kaliciBildirimHafizasi';

const YOKLAMA_ARALIGI_MS = 10_000;
let ilkIsOrtagiYuklendi = false;

export function useCanliIsOrtagiBasvuruAlarmi() {
  const [bekleyenSayisi, setBekleyenSayisi] = useState<number>(0);

  useEffect(() => {
    let aktif = true;
    let istekSuruyor = false;

    const kontrolEt = async (zorla = false) => {
      if (!aktif || istekSuruyor) return;
      if (!zorla && typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      istekSuruyor = true;
      try {
        const sonuc = await isOrtagiBasvurulariniGetir();
        if (!aktif || sonuc.hata) return;

        const liste = sonuc.basvurular || [];
        const bekleyenler = liste.filter((b) => b.durum === 'bekliyor');
        setBekleyenSayisi(bekleyenler.length);

        if (!ilkIsOrtagiYuklendi) {
          alarmKimlikleriniTopluKaydet(
            liste
              .map((b) => String(b.basvuru_kodu || b.id || '').trim())
              .filter(Boolean)
              .map((kod) => `is_ortagi:${kod}`)
          );
          ilkIsOrtagiYuklendi = true;
          return;
        }

        let yeniGeldiMi = false;
        for (const b of bekleyenler) {
          const kod = String(b.basvuru_kodu || b.id || '').trim();
          if (!kod || !alarmKimliginiKaydet(`is_ortagi:${kod}`)) continue;

          yeniGeldiMi = true;
          const isim = b.ad_soyad || 'Yeni Aday';
          const isletme = b.isletme_adi ? ` (${b.isletme_adi})` : '';
          const ilce = b.ilce ? ` • ${b.ilce}` : '';
          const tur = b.mutfak_tipi || b.basvuru_turu || 'Ev Mutfağı';
          const baslik = '🤝 Yeni İş Ortağı / Mutfak Başvurusu!';
          const detay = `#${kod} • ${isim}${isletme} — ${tur}${ilce}`;

          patronZilSesiCal(baslik, detay);
          masaustuBildirimGonder(baslik, detay, `is-ortagi-${kod}`);
          patronBildirimiEkle('yeni_is_ortagi_basvurusu', baslik, detay, kod, {
            hedefSekme: 'is_ortagi_basvurulari',
          });
        }

        if (yeniGeldiMi && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('afyon_yeni_is_ortagi_basvurusu'));
        }
      } finally {
        istekSuruyor = false;
      }
    };

    const gorunurOldugunda = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void kontrolEt(false);
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', gorunurOldugunda);
    }

    void kontrolEt(true);
    const zamanlayici = setInterval(() => {
      void kontrolEt(false);
    }, YOKLAMA_ARALIGI_MS);

    return () => {
      aktif = false;
      clearInterval(zamanlayici);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', gorunurOldugunda);
      }
    };
  }, []);

  return { bekleyenSayisi };
}
