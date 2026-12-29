import { useState, useEffect } from 'react';
import { canliFirebaseAktifMi, koleksiyonuCanliDinle } from '@/src/veritabani/VeritabaniServisi';
import {
  turkiyeTarihiCoz,
  turkiyeTarihSaatBicimlendir,
} from '@/src/MalzemeCekmeceleri/Yardimcilar/turkiyeTarihYardimcisi';
import { hukukiLoglariGetir, hukukiSozlesmeleriGetir } from './hukukDeposu';
import { HukukiOnayLogu, HukukiSozlesme } from './tipler';

function logNormalizeEt(ham: any): HukukiOnayLogu {
  const icVeri = ham?.veri && typeof ham.veri === 'object' ? ham.veri : {};
  const sunucuUtc = ham?.sunucuUtc || icVeri?.sunucuUtc || undefined;
  const sunucuKayitZamani =
    ham?.sunucuKayitZamani || ham?.olusturma_tarihi || ham?.guncellenme_tarihi || sunucuUtc;
  const hamTarihSaat = ham?.tarihSaat || ham?.sunucuYerelTr || icVeri?.sunucuYerelTr;
  const tarihSaat =
    hamTarihSaat ||
    (sunucuUtc
      ? turkiyeTarihSaatBicimlendir(sunucuUtc)
      : sunucuKayitZamani
      ? turkiyeTarihSaatBicimlendir(sunucuKayitZamani)
      : '');

  return {
    ...icVeri,
    ...ham,
    kimlik: String(ham?.kimlik || ham?.id || icVeri?.kimlik || ''),
    islemTuru: String(ham?.islemTuru || ham?.olayTuru || icVeri?.islemTuru || icVeri?.olayTuru || 'ozel_onay'),
    sozlesmeTuru: String(ham?.sozlesmeTuru || icVeri?.sozlesmeTuru || 'genel'),
    sozlesmeVersiyonu: String(ham?.sozlesmeVersiyonu || icVeri?.sozlesmeVersiyonu || '1.0.0'),
    tarihSaat: String(tarihSaat || '-'),
    sunucuUtc,
    sunucuKayitZamani,
    ipAdresi: String(ham?.ipAdresi || icVeri?.ipAdresi || 'Bilinmiyor'),
    cihazBilgisi: String(ham?.cihazBilgisi || icVeri?.cihazBilgisi || '-'),
    onaylandiMi: ham?.onaylandiMi !== undefined ? Boolean(ham.onaylandiMi) : icVeri?.onaylandiMi !== false,
  };
}

export function logZamanDamgasiMs(log: HukukiOnayLogu): number {
  const adaylar = [log.sunucuKayitZamani, log.sunucuUtc, log.tarihSaat];
  for (const aday of adaylar) {
    const d = turkiyeTarihiCoz(aday);
    if (d) return d.getTime();
  }
  const kimlikZaman = (log.kimlik || '').match(/(\d{13})/);
  return kimlikZaman ? Number(kimlikZaman[1]) : 0;
}

export function sunucuZamaniBicimlendir(deger: unknown): string {
  if (!deger) return 'Bekleniyor / Yok';
  const tarih = turkiyeTarihiCoz(deger);
  return tarih ? `${turkiyeTarihSaatBicimlendir(tarih)} (${tarih.toISOString()})` : String(deger);
}

export function useCanliHukukiDeliller(): {
  loglar: HukukiOnayLogu[];
  sozlesmeHaritasi: Record<string, HukukiSozlesme>;
  yukleniyor: boolean;
} {
  const [loglar, setLoglar] = useState<HukukiOnayLogu[]>(() => hukukiLoglariGetir());
  const [sozlesmeHaritasi, setSozlesmeHaritasi] = useState<Record<string, HukukiSozlesme>>(() =>
    hukukiSozlesmeleriGetir()
  );
  const [yukleniyor, setYukleniyor] = useState<boolean>(canliFirebaseAktifMi());

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    const logDurdur = koleksiyonuCanliDinle<any>('hukuki_onay_loglari', (veriler) => {
      const sirali = [...veriler]
        .map(logNormalizeEt)
        .filter((l) => Boolean(l.kimlik))
        .sort((a, b) => logZamanDamgasiMs(b) - logZamanDamgasiMs(a));
      setLoglar(sirali);
      setYukleniyor(false);
    });

    const sozlesmeDurdur = koleksiyonuCanliDinle<HukukiSozlesme>('sozlesmeler', (veriler) => {
      const harita: Record<string, HukukiSozlesme> = { ...hukukiSozlesmeleriGetir() };
      veriler.forEach((s) => {
        const anahtar = s.tur || s.id;
        if (anahtar) harita[anahtar] = s;
      });
      setSozlesmeHaritasi(harita);
    });

    return () => {
      logDurdur();
      sozlesmeDurdur();
    };
  }, []);

  return { loglar, sozlesmeHaritasi, yukleniyor };
}
