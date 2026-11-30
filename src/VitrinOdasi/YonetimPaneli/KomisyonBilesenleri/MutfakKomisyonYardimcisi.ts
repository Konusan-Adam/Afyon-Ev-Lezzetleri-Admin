import { GirisUcretiDurumu, KomisyonAyarTipi, MutfakTipi } from '@/src/veritabani/VeriTipleri';

export type KomisyonTabloFiltresi = 'hepsi' | 'ozel' | 'genel' | 'giris_bekleyen';

export interface MutfakKomisyonSatiri {
  mutfak: MutfakTipi;
  ad: string;
  ozelKural?: KomisyonAyarTipi;
  oran: number;
  sabitBedel: number;
  girisUcreti: number;
  girisDurumu: GirisUcretiDurumu;
}

export const mutfakSatirlariniOlustur = (
  mutfaklar: MutfakTipi[],
  ayarlar: KomisyonAyarTipi[],
  genelAyar?: KomisyonAyarTipi
): MutfakKomisyonSatiri[] => {
  const ozelHarita = new Map<string, KomisyonAyarTipi>();
  for (const a of ayarlar) {
    if (a.tip === 'mutfak' && a.hedefId) ozelHarita.set(a.hedefId, a);
  }

  return mutfaklar.map((m) => {
    const ozelKural = ozelHarita.get(m.id);
    const oran = ozelKural?.oran ?? m.komisyon_orani ?? genelAyar?.oran ?? 10;
    const sabitBedel = ozelKural?.platformSabitUcret ?? genelAyar?.platformSabitUcret ?? 0;
    const girisUcreti = Math.max(0, Number(ozelKural?.girisUcreti ?? m.giris_ucreti ?? genelAyar?.girisUcreti ?? 0));
    const girisDurumu: GirisUcretiDurumu =
      girisUcreti <= 0
        ? 'muaf'
        : ozelKural?.girisUcretiDurumu || m.giris_ucreti_durumu || genelAyar?.girisUcretiDurumu || 'hakedisten_kesilecek';

    return {
      mutfak: m,
      ad: m.ad || m.mutfak_adi || m.id,
      ozelKural,
      oran,
      sabitBedel,
      girisUcreti,
      girisDurumu,
    };
  });
};

export const mutfakSatirlariniFiltrele = (
  satirlar: MutfakKomisyonSatiri[],
  arama: string,
  filtre: KomisyonTabloFiltresi
): MutfakKomisyonSatiri[] => {
  const q = arama.trim().toLocaleLowerCase('tr-TR');
  return satirlar.filter((s) => {
    if (filtre === 'ozel' && !s.ozelKural) return false;
    if (filtre === 'genel' && s.ozelKural) return false;
    if (filtre === 'giris_bekleyen' && !(s.girisUcreti > 0 && s.girisDurumu === 'hakedisten_kesilecek')) return false;
    if (!q) return true;
    return `${s.ad} ${s.mutfak.adres || ''} ${s.mutfak.id}`.toLocaleLowerCase('tr-TR').includes(q);
  });
};
