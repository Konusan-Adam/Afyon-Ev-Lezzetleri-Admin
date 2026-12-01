import { useEffect, useState } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';

export interface KuryeCanliKonumVerisi {
  siparis_id: string;
  enlem: number;
  boylam: number;
  kurye_adi: string;
  kurye_telefon: string;
  tahmini_dakika: number;
  guncellenme_zamani: string;
}

export function useCanliKurye(siparisId: string) {
  const [konum, setKonum] = useState<KuryeCanliKonumVerisi | null>(null);
  const [canliBaglantiAktif, setCanliBaglantiAktif] = useState(false);

  useEffect(() => {
    if (!siparisId || !canliFirebaseAktifMi()) return;

    const durdur = koleksiyonuCanliDinle<any>('kurye_konumlari', (veriler) => {
      const eslesen = veriler.find(
        (v) =>
          v.id === siparisId ||
          v.siparis_id === siparisId ||
          (Array.isArray(v.aktif_siparis_idleri) && v.aktif_siparis_idleri.includes(siparisId))
      );
      if (eslesen && eslesen.enlem && eslesen.boylam) {
        setKonum({
          siparis_id: siparisId,
          enlem: Number(eslesen.enlem),
          boylam: Number(eslesen.boylam),
          kurye_adi: eslesen.kurye_adi || '',
          kurye_telefon: eslesen.kurye_telefon || eslesen.telefon || '',
          tahmini_dakika: Number(eslesen.tahmini_dakika) || 0,
          guncellenme_zamani: eslesen.guncellenme_zamani || new Date().toISOString()
        });
        setCanliBaglantiAktif(true);
      }
    });

    return () => durdur();
  }, [siparisId]);

  return { konum, canliBaglantiAktif };
}
