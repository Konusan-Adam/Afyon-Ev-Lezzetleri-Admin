export type ButonHedefAnahtari =
  | 'mutfak_basvurusu'
  | 'kesfet'
  | 'mutfaklar'
  | 'mutfak_detay'
  | 'kampanyalar'
  | 'kayit'
  | 'can_dostlar'
  | 'toptan'
  | 'ozel_url';

export interface ButonHedefSecenegi {
  deger: ButonHedefAnahtari;
  etiket: string;
  grup: 'basvuru' | 'vitrin' | 'ozel';
  varsayilanUrl?: string;
  aciklama: string;
}

export const VITRIN_SITE_KOK_URL = 'https://afyonevlezzetleri.com.tr';
export const BASVURU_SAYFA_URL = `${VITRIN_SITE_KOK_URL}/basvur`;
export const CAN_DOSTLAR_SAYFA_URL = `${VITRIN_SITE_KOK_URL}/can-dostlar`;
export const TOPTAN_SAYFA_URL = `${VITRIN_SITE_KOK_URL}/toptan`;

export const VITRIN_BUTON_HEDEF_GRUPLARI: {
  id: ButonHedefSecenegi['grup'];
  etiket: string;
}[] = [
  { id: 'basvuru', etiket: 'Başvuru & İş Ortaklığı' },
  { id: 'vitrin', etiket: 'Vitrin & Sayfa İçi Aksiyonlar' },
  { id: 'ozel', etiket: 'Özel Sayfa & Bağlantı' },
];

export const VITRIN_BUTON_HEDEF_SECENEKLERI: ButonHedefSecenegi[] = [
  {
    deger: 'mutfak_basvurusu',
    etiket: 'İş Ortağı & Mutfak Başvurusu (/basvur)',
    grup: 'basvuru',
    varsayilanUrl: BASVURU_SAYFA_URL,
    aciklama: 'Doğrudan https://afyonevlezzetleri.com.tr/basvur sayfasını açar.',
  },
  {
    deger: 'kesfet',
    etiket: 'Ürünler & Keşfet Bölümüne Kaydır',
    grup: 'vitrin',
    aciklama: 'Ana sayfadaki lezzet/ürün listesine kaydırır.',
  },
  {
    deger: 'mutfaklar',
    etiket: 'Yöresel Mutfaklar Listesine Kaydır',
    grup: 'vitrin',
    aciklama: 'Ana sayfadaki mutfak kartları bölümüne kaydırır.',
  },
  {
    deger: 'mutfak_detay',
    etiket: 'Seçili Mutfağın Vitrinini Aç',
    grup: 'vitrin',
    aciklama: 'Afişe bağlı mutfağın detay sayfasını açar.',
  },
  {
    deger: 'kampanyalar',
    etiket: 'Kampanyalar Bölümüne / Sayfasına Git',
    grup: 'vitrin',
    aciklama: 'Aktif indirim ve kampanyalar alanına yönlendirir.',
  },
  {
    deger: 'kayit',
    etiket: 'Giriş & Kayıt Penceresini Aç',
    grup: 'vitrin',
    aciklama: 'Müşteri giriş veya üye olma penceresini açar.',
  },
  {
    deger: 'can_dostlar',
    etiket: 'Afyon Can Dostlar (/can-dostlar)',
    grup: 'ozel',
    varsayilanUrl: CAN_DOSTLAR_SAYFA_URL,
    aciklama: 'Doğrudan Can Dostlar dayanışma ve ilan sayfasını açar.',
  },
  {
    deger: 'toptan',
    etiket: 'Toptan Kiler (/toptan)',
    grup: 'ozel',
    varsayilanUrl: TOPTAN_SAYFA_URL,
    aciklama: 'Doğrudan Toptan Kiler (Un, Yağ, Şeker, Bakliyat) sayfasını açar.',
  },
  {
    deger: 'ozel_url',
    etiket: 'Özel Bağlantı / URL Gir',
    grup: 'ozel',
    aciklama: 'İstediğiniz site içi veya dış bağlantıyı manuel tanımlayın.',
  },
];

const BILINEN_ANAHTARLAR = new Set<string>(
  VITRIN_BUTON_HEDEF_SECENEKLERI.map((s) => s.deger)
);

export function butonHedefiSecenekGetir(deger: string): ButonHedefSecenegi | undefined {
  return VITRIN_BUTON_HEDEF_SECENEKLERI.find((s) => s.deger === deger);
}

export function butonHedefiCoz(
  hamHedef?: string,
  hamUrl?: string
): { hedef: ButonHedefAnahtari; url: string } {
  const temizHedef = String(hamHedef || '').trim();
  const temizUrl = String(hamUrl || '').trim();

  if (
    temizHedef === BASVURU_SAYFA_URL ||
    temizHedef === '/basvur' ||
    temizHedef === 'basvur'
  ) {
    return { hedef: 'mutfak_basvurusu', url: BASVURU_SAYFA_URL };
  }

  if (
    temizHedef === CAN_DOSTLAR_SAYFA_URL ||
    temizHedef === '/can-dostlar' ||
    temizHedef === 'can-dostlar'
  ) {
    return { hedef: 'can_dostlar', url: CAN_DOSTLAR_SAYFA_URL };
  }

  if (
    temizHedef === TOPTAN_SAYFA_URL ||
    temizHedef === '/toptan' ||
    temizHedef === 'toptan'
  ) {
    return { hedef: 'toptan', url: TOPTAN_SAYFA_URL };
  }

  if (BILINEN_ANAHTARLAR.has(temizHedef)) {
    const secenek = butonHedefiSecenekGetir(temizHedef);
    return {
      hedef: temizHedef as ButonHedefAnahtari,
      url: temizUrl || secenek?.varsayilanUrl || '',
    };
  }

  if (
    temizHedef.startsWith('http://') ||
    temizHedef.startsWith('https://') ||
    temizHedef.startsWith('/')
  ) {
    return { hedef: 'ozel_url', url: temizHedef };
  }

  return { hedef: 'kesfet', url: temizUrl };
}
