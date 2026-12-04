import { GirisUcretiDurumu, KomisyonAyarTipi } from '@/src/veritabani/VeriTipleri';

export interface MutfakFinansBilgisi {
  komisyon_orani?: number;
  giris_ucreti?: number;
  giris_ucreti_durumu?: GirisUcretiDurumu | string;
}

export const mutfakKomisyonKuraliniBul = (
  ayarlar: KomisyonAyarTipi[],
  mutfakId: string
): KomisyonAyarTipi | undefined => {
  const mutfakAyari = ayarlar.find((a) => a.tip === 'mutfak' && a.hedefId === mutfakId && a.aktif_mi);
  const genelAyar = ayarlar.find((a) => a.tip === 'genel' && a.aktif_mi);
  return mutfakAyari || genelAyar;
};

export const komisyonHesapla = (
  urunTutari: number,
  ayarlar: KomisyonAyarTipi[],
  mutfakId: string,
  mutfakBilgisi?: MutfakFinansBilgisi
) => {
  const guvenliUrunTutari = Math.max(0, Number(urunTutari || 0));
  const mutfakAyari = ayarlar.find((a) => a.tip === 'mutfak' && a.hedefId === mutfakId && a.aktif_mi);
  const genelAyar = ayarlar.find((a) => a.tip === 'genel' && a.aktif_mi);

  const oran =
    mutfakAyari?.oran ??
    (mutfakBilgisi?.komisyon_orani !== undefined && mutfakBilgisi?.komisyon_orani !== null
      ? Number(mutfakBilgisi.komisyon_orani)
      : undefined) ??
    genelAyar?.oran;

  const platformBedeli = Math.max(
    0,
    Number(mutfakAyari?.platformSabitUcret ?? genelAyar?.platformSabitUcret ?? 0)
  );

  if (oran === undefined && platformBedeli === 0) {
    return {
      komisyonOrani: 0,
      komisyonTutari: 0,
      platformBedeli: 0,
      netHakedis: Math.round(guvenliUrunTutari * 100) / 100,
    };
  }

  const gecerliOran = Math.max(0, Number(oran || 0));
  const komisyonTutari = (guvenliUrunTutari * gecerliOran) / 100;
  const netHakedis = Math.max(0, guvenliUrunTutari - komisyonTutari - platformBedeli);

  return {
    komisyonOrani: gecerliOran,
    komisyonTutari: Math.round(komisyonTutari * 100) / 100,
    platformBedeli,
    netHakedis: Math.round(netHakedis * 100) / 100,
  };
};

export const mutfakGirisUcretiBilgisiAl = (
  ayarlar: KomisyonAyarTipi[],
  mutfakId: string,
  mutfakBilgisi?: MutfakFinansBilgisi
): { girisUcreti: number; durum: GirisUcretiDurumu; kesilecekTutar: number } => {
  const mutfakAyari = ayarlar.find((a) => a.tip === 'mutfak' && a.hedefId === mutfakId && a.aktif_mi);
  const genelAyar = ayarlar.find((a) => a.tip === 'genel' && a.aktif_mi);

  const hamUcret =
    mutfakAyari?.girisUcreti ??
    (mutfakBilgisi?.giris_ucreti !== undefined && mutfakBilgisi?.giris_ucreti !== null
      ? Number(mutfakBilgisi.giris_ucreti)
      : undefined) ??
    genelAyar?.girisUcreti ??
    0;

  const girisUcreti = Math.max(0, Number(hamUcret || 0));
  if (girisUcreti <= 0) {
    return { girisUcreti: 0, durum: 'muaf', kesilecekTutar: 0 };
  }

  const hamDurum = mutfakAyari?.girisUcretiDurumu || mutfakBilgisi?.giris_ucreti_durumu || genelAyar?.girisUcretiDurumu;
  const durum: GirisUcretiDurumu =
    hamDurum === 'odendi' || hamDurum === 'muaf' || hamDurum === 'hakedisten_kesilecek'
      ? hamDurum
      : 'hakedisten_kesilecek';

  return {
    girisUcreti,
    durum,
    kesilecekTutar: durum === 'hakedisten_kesilecek' ? girisUcreti : 0,
  };
};
