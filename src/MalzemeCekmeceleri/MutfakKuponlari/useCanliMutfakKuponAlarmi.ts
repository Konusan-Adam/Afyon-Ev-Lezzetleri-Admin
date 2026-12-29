import { useState, useEffect } from 'react';
import { mutfakKuponlariniGetir } from './mutfakKuponServisi';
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
let ilkMutfakKuponuYuklendi = false;

export function useCanliMutfakKuponAlarmi() {
  const [bekleyenSayisi, setBekleyenSayisi] = useState<number>(0);

  useEffect(() => {
    let aktif = true;
    let istekSuruyor = false;

    const kontrolEt = async (zorla = false) => {
      if (!aktif || istekSuruyor) return;
      if (!zorla && typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      istekSuruyor = true;
      try {
        const sonuc = await mutfakKuponlariniGetir();
        if (!aktif || sonuc.hata) return;

        const liste = sonuc.kuponlar || [];
        const bekleyenler = liste.filter((k) => k.onay_durumu === 'beklemede');
        setBekleyenSayisi(bekleyenler.length);

        if (!ilkMutfakKuponuYuklendi) {
          alarmKimlikleriniTopluKaydet(
            liste.map((k) => String(k.id || '').trim()).filter(Boolean).map((id) => `mutfak_kupon:${id}`)
          );
          ilkMutfakKuponuYuklendi = true;
          return;
        }

        let yeniGeldiMi = false;
        for (const k of bekleyenler) {
          const kuponId = String(k.id || '').trim();
          if (!kuponId || !alarmKimliginiKaydet(`mutfak_kupon:${kuponId}`)) continue;

          yeniGeldiMi = true;
          const degerMetni =
            k.indirim_tipi === 'tutar' ? `${k.indirim_orani} ₺` : `%${k.indirim_orani}`;
          const baslik = '🎟️ Yeni Mutfak Kuponu Onay Bekliyor!';
          const detay = `${k.mutfak_adi} • Kod: ${k.kod} (${degerMetni})`;

          patronZilSesiCal(baslik, detay);
          masaustuBildirimGonder(baslik, detay, `mutfak-kupon-${kuponId}`);
          patronBildirimiEkle('yeni_mutfak_kuponu', baslik, detay, kuponId, {
            hedefSekme: 'kupon_yonetimi',
          });
        }

        if (yeniGeldiMi && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('afyon_yeni_mutfak_kuponu'));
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
