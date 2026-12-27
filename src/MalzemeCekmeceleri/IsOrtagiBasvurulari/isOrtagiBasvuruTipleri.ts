export type BasvuruDurumu = 'bekliyor' | 'iletisime_gecildi' | 'onaylandi' | 'reddedildi';

export type BasvuruFiltreTipi = 'tum' | BasvuruDurumu;

export interface IsOrtagiBasvurusu {
  id: string;
  basvuru_kodu: string;
  ad_soyad: string;
  isletme_adi?: string;
  telefon: string;
  eposta?: string;
  ilce?: string;
  mahalle?: string;
  adres?: string;
  ikametgah_adresi?: string;
  isyeri_adresi?: string;
  mutfak_tipi?: string;
  basvuru_turu?: string;
  uzmanlik_alani?: string;
  uzmanlik_alanlari?: string[] | string;
  deneyim_yili?: number | string;
  aciklama?: string;
  notlar?: string;
  kapasite?: string;
  durum: BasvuruDurumu;
  admin_notu?: string;
  olusturma_tarihi?: string;
  guncellenme_tarihi?: string;
  [anahtar: string]: any;
}

export function telefonRakamlariniTemizle(hamTel: string | undefined | null): string {
  if (!hamTel) return '';
  return String(hamTel).replace(/\D/g, '');
}

export function turkiyeWhatsAppNumarasiUret(hamTel: string | undefined | null): string {
  const rakamlar = telefonRakamlariniTemizle(hamTel);
  if (!rakamlar) return '';
  if (rakamlar.startsWith('90') && rakamlar.length >= 12) {
    return rakamlar;
  }
  if (rakamlar.startsWith('0') && rakamlar.length >= 11) {
    return `90${rakamlar.slice(1)}`;
  }
  if (rakamlar.length === 10) {
    return `90${rakamlar}`;
  }
  return rakamlar;
}

export function whatsAppLinkiOlustur(basvuru: IsOrtagiBasvurusu): string | null {
  const tel = turkiyeWhatsAppNumarasiUret(basvuru.telefon);
  if (tel.length < 10) return null;
  const isim = basvuru.ad_soyad || 'İş Ortağımız';
  const kod = basvuru.basvuru_kodu ? ` (#${basvuru.basvuru_kodu})` : '';
  const metin = `Merhaba Sayın ${isim}, Afyon Ev Lezzetleri mutfak & iş ortaklığı başvurunuz${kod} hakkında görüşmek üzere yazıyoruz.`;
  return `https://wa.me/${tel}?text=${encodeURIComponent(metin)}`;
}

export function aramaLinkiOlustur(hamTel: string | undefined | null): string | null {
  const rakamlar = telefonRakamlariniTemizle(hamTel);
  if (rakamlar.length < 7) return null;
  return `tel:${rakamlar}`;
}
