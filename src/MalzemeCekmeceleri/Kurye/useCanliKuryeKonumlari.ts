import { useEffect, useMemo, useState } from 'react';
import { canliVeritabaniAktifMi, koleksiyonuCanliDinle } from '@/src/veritabani/VeritabaniServisi';
import {
  hamKonumuIsle,
  type IslenmisKuryeKonumu,
  kuryeGpsKapaliMi,
  sinyalDurumuHesapla,
  telefonNormallestir,
} from './kuryeKonumYardimcisi';

function enGuncelKuryeKonumlariniBirlestir(hamListe: any[]): IslenmisKuryeKonumu[] {
  const harita = new Map<string, IslenmisKuryeKonumu>();

  for (const ham of hamListe || []) {
    const islenmis = hamKonumuIsle(ham);
    if (!islenmis) continue;

    const anahtar =
      islenmis.kuryeId ||
      telefonNormallestir(islenmis.kuryeTelefon) ||
      islenmis.kayitId;

    const mevcut = harita.get(anahtar);
    if (!mevcut || islenmis.zamanMs >= mevcut.zamanMs) {
      harita.set(anahtar, islenmis);
    }
  }

  return Array.from(harita.values()).sort((a, b) => b.zamanMs - a.zamanMs);
}

export function useCanliKuryeKonumlari() {
  const [hamKonumlar, setHamKonumlar] = useState<any[]>([]);
  const [simdiMs, setSimdiMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!canliVeritabaniAktifMi()) {
      setHamKonumlar([]);
      return;
    }

    const durdur = koleksiyonuCanliDinle<any>('kurye_konumlari', (guncel) => {
      setHamKonumlar(Array.isArray(guncel) ? guncel : []);
    });

    const saat = setInterval(() => {
      setSimdiMs(Date.now());
    }, 1000);

    return () => {
      durdur();
      clearInterval(saat);
    };
  }, []);

  const konumlar = useMemo(
    () => enGuncelKuryeKonumlariniBirlestir(hamKonumlar),
    [hamKonumlar]
  );

  const canliSayisi = useMemo(
    () =>
      konumlar.filter(
        (k) => !kuryeGpsKapaliMi(k) && sinyalDurumuHesapla(k.zamanMs, simdiMs) === 'canli'
      ).length,
    [konumlar, simdiMs]
  );

  const gpsKapaliSayisi = useMemo(
    () => konumlar.filter((k) => kuryeGpsKapaliMi(k)).length,
    [konumlar]
  );

  return { konumlar, canliSayisi, gpsKapaliSayisi, simdiMs };
}
