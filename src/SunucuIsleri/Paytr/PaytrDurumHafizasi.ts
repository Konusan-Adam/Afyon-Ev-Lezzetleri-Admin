export type PaytrOdemeDurumu =
  | 'beklemede'
  | 'odendi'
  | 'basarisiz'
  | 'iade_bekliyor'
  | 'iade_edildi'
  | 'kismi_iade';

export interface PaytrIslemKaydi {
  id?: string;
  merchantOid: string;
  siparis_id?: string;
  siparisKoleksiyon?: 'siparisler' | 'sube_siparisleri';
  durum: PaytrOdemeDurumu;
  toplamKurus: number;
  toplamTl?: number;
  iadeEdilenKurus?: number;
  iadeReferansNo?: string;
  iadeGerekcesi?: string;
  iadeTarihi?: string;
  odemeTipi?: string;
  paraBirimi?: string;
  testModu?: boolean;
  demoMod?: boolean;
  musteriAdi?: string;
  hataNedeni?: string;
  olusturmaZamani?: number;
  guncellemeZamani: number;
}

const islemHavuzu = new Map<string, PaytrIslemKaydi>();

export function paytrIslemKaydet(kayit: PaytrIslemKaydi): void {
  const onceki = islemHavuzu.get(kayit.merchantOid);
  islemHavuzu.set(kayit.merchantOid, { ...onceki, ...kayit, id: kayit.merchantOid });
  if (islemHavuzu.size > 500) {
    const enEski = islemHavuzu.keys().next().value;
    if (enEski) islemHavuzu.delete(enEski);
  }
}

export function paytrIslemDurumuGetir(merchantOid: string): PaytrIslemKaydi | null {
  return islemHavuzu.get(merchantOid) || null;
}

export function paytrBellekIslemleriniListele(): PaytrIslemKaydi[] {
  return Array.from(islemHavuzu.values());
}
