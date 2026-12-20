import {
  mariaDbBelgeGetir,
  mariaDbBelgeKaydet,
  mariaDbKoleksiyonGetirDetayli,
  mariaDbSorgula,
} from '../../veritabani/MariaDbServisi';
import {
  paytrBellekIslemleriniListele,
  paytrIslemDurumuGetir,
  paytrIslemKaydet,
  type PaytrIslemKaydi,
} from './PaytrDurumHafizasi';

const KOLEKSIYON = 'paytr_oturumlari';

export async function paytrKaydiKaliciSakla(kayit: PaytrIslemKaydi): Promise<boolean> {
  const toplamTl = Number(((kayit.toplamKurus || 0) / 100).toFixed(2));
  const tamKayit: PaytrIslemKaydi = {
    ...kayit,
    id: kayit.merchantOid,
    toplamTl: kayit.toplamTl ?? toplamTl,
    olusturmaZamani: kayit.olusturmaZamani ?? Date.now(),
    guncellemeZamani: kayit.guncellemeZamani || Date.now(),
  };
  paytrIslemKaydet(tamKayit);
  return mariaDbBelgeKaydet(KOLEKSIYON, tamKayit.merchantOid, tamKayit as Record<string, any>, true);
}

export async function paytrKaydiGetir(merchantOid: string): Promise<PaytrIslemKaydi | null> {
  const temizId = String(merchantOid || '').trim();
  if (!temizId) return null;

  const dbKayit = await mariaDbBelgeGetir<PaytrIslemKaydi>(KOLEKSIYON, temizId);
  if (dbKayit) {
    const birlesik = { ...dbKayit, merchantOid: dbKayit.merchantOid || dbKayit.id || temizId };
    paytrIslemKaydet(birlesik);
    return birlesik;
  }
  return paytrIslemDurumuGetir(temizId);
}

export async function paytrKaydiSiparistenBul(siparisId: string): Promise<PaytrIslemKaydi | null> {
  const temizSiparisId = String(siparisId || '').trim();
  if (!temizSiparisId) return null;

  const kayitlar = await mariaDbSorgula<PaytrIslemKaydi>({
    koleksiyon: KOLEKSIYON,
    alan: 'siparis_id',
    deger: temizSiparisId,
    maks: 5,
  });
  if (kayitlar.length > 0) {
    const ilk = kayitlar[0];
    const birlesik = { ...ilk, merchantOid: ilk.merchantOid || ilk.id || '' };
    if (birlesik.merchantOid) paytrIslemKaydet(birlesik);
    return birlesik;
  }
  return paytrBellekIslemleriniListele().find((k) => k.siparis_id === temizSiparisId) || null;
}

export async function paytrSonIslemleriListele(maks = 100): Promise<PaytrIslemKaydi[]> {
  const sonuc = await mariaDbKoleksiyonGetirDetayli<PaytrIslemKaydi>(KOLEKSIYON, maks);
  const liste = sonuc.hataOlustu ? paytrBellekIslemleriniListele() : sonuc.veriler;
  return liste
    .map((k) => ({ ...k, merchantOid: k.merchantOid || k.id || '' }))
    .filter((k) => Boolean(k.merchantOid))
    .sort((a, b) => Number(b.guncellemeZamani || 0) - Number(a.guncellemeZamani || 0));
}
