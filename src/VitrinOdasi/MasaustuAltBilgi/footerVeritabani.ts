import { BASVURU_SAYFA_URL } from '../YonetimPaneli/ReklamYonetimi/butonHedefleriYapisi';

export interface FooterAvantaj {
  id: string;
  baslik: string;
  altBaslik: string;
  ikonAdi: 'ChefHat' | 'Heart' | 'ShieldCheck' | 'Sparkles' | 'UtensilsCrossed' | 'Bike' | 'Flame' | 'Award' | string;
  renk?: 'amber' | 'purple' | 'emerald' | 'rose' | 'blue';
}

export interface FooterBaglanti {
  id?: string;
  baslik: string;
  link: string;
  kategoriSlug?: string;
  yeniSekmedeAc?: boolean;
}

export interface FooterKolon {
  id: string;
  baslik: string;
  noktaRengi?: string;
  baglantilar: FooterBaglanti[];
}

export interface FooterSosyalMedya {
  id: string;
  platform: 'instagram' | 'facebook' | 'twitter' | 'youtube' | 'tiktok' | 'whatsapp';
  url: string;
  aktif: boolean;
}

export interface FooterOzelHizmetler {
  baslik: string;
  noktaRengi: string;
  ihaleAktif: boolean;
  ihaleMetni: string;
  ihaleLinki?: string;
  abonelikAktif: boolean;
  abonelikMetni: string;
  abonelikLinki?: string;
  kombinAktif: boolean;
  kombinMetni: string;
  kombinLinki?: string;
  davetKutusuAktif: boolean;
  davetKutusuBaslik: string;
  davetKutusuAltMetin: string;
  davetKutusuLinki?: string;
}

export interface FooterIletisim {
  baslik: string;
  noktaRengi: string;
  telefon: string;
  calismaSaatleri: string;
  adres: string;
  canliDurumAktif: boolean;
  canliDurumMetni: string;
}

export interface FooterAltSozlesme {
  id: string;
  baslik: string;
  tur: string;
}

export interface FooterAyar {
  sirketUnvani: string;
  altBaslik: string;
  aciklama: string;
  logoUrl: string;
  avantajlar: FooterAvantaj[];
  sosyalMedya: FooterSosyalMedya[];
  kolonlar: FooterKolon[];
  ozelHizmetler: FooterOzelHizmetler;
  iletisim: FooterIletisim;
  telifMetni: string;
  altSozlesmeLinkleri: FooterAltSozlesme[];
  guncellenme_tarihi?: string;
}

export const FOOTER_DEPO_KEY = 'afyon_footer_ozel_ayarlari_v2';

export const VARSAYILAN_FOOTER_AYARI: FooterAyar = {
  sirketUnvani: 'AFYON EV LEZZETLERİ',
  altBaslik: 'Yöresel Ev Yemekleri Pazarı',
  aciklama: "Afyonkarahisar'ın maharetli ev hanımlarının fırından yeni çıkmış bükmelerini, çömlek yemeklerini ve unutulmaz tatlılarını kapınıza ulaştırıyoruz.",
  logoUrl: '/marka_logosu.jpg',
  avantajlar: [
    { id: 'av-1', baslik: 'Doğrulanmış Ev Aşçıları', altBaslik: 'Titiz hijyen ve lezzet kontrolü', ikonAdi: 'ChefHat', renk: 'amber' },
    { id: 'av-2', baslik: '%100 Anne Eli Sıcaklığı', altBaslik: 'Fabrikasyon değil, tencere yemeği', ikonAdi: 'Heart', renk: 'purple' },
    { id: 'av-3', baslik: 'Güvenli ve Sıcak Teslimat', altBaslik: 'Özel termal kutulu kurye ağı', ikonAdi: 'ShieldCheck', renk: 'emerald' },
    { id: 'av-4', baslik: 'Özel Menü & İhale', altBaslik: 'Toplu davet ve gün sofraları', ikonAdi: 'Sparkles', renk: 'rose' }
  ],
  sosyalMedya: [
    { id: 'sos-1', platform: 'instagram', url: 'https://instagram.com', aktif: true },
    { id: 'sos-2', platform: 'facebook', url: 'https://facebook.com', aktif: true },
    { id: 'sos-3', platform: 'twitter', url: 'https://twitter.com', aktif: true },
    { id: 'sos-4', platform: 'youtube', url: 'https://youtube.com', aktif: false },
    { id: 'sos-5', platform: 'tiktok', url: 'https://tiktok.com', aktif: false },
    { id: 'sos-6', platform: 'whatsapp', url: 'https://whatsapp.com', aktif: false }
  ],
  kolonlar: [
    {
      id: 'kol-1',
      baslik: 'MEŞHUR LEZZETLER',
      noktaRengi: '#FFB703',
      baglantilar: [
        { id: 'bg-1', baslik: 'Mercimekli & Haşhaşlı Bükme', link: '#', kategoriSlug: 'Bükme & Hamur' },
        { id: 'bg-2', baslik: 'Çömlek Keşkek & Dana Güveç', link: '#', kategoriSlug: 'Yöresel Ev Yemekleri' },
        { id: 'bg-3', baslik: 'Afyon Mantısı & İlibada Sarması', link: '#', kategoriSlug: 'Mantı & Sarma' },
        { id: 'bg-4', baslik: 'Kaymaklı Ekmek Kadayıfı', link: '#', kategoriSlug: 'Tatlılar' },
        { id: 'bg-5', baslik: 'Köz Patlıcan & Arabaşı Çorbası', link: '#', kategoriSlug: 'Çorbalar' }
      ]
    }
  ],
  ozelHizmetler: {
    baslik: 'ÖZEL HİZMETLER',
    noktaRengi: '#A855F7',
    ihaleAktif: true,
    ihaleMetni: 'Özel Menü İhalesi (Toplu Davetler)',
    ihaleLinki: '#',
    abonelikAktif: true,
    abonelikMetni: 'Haftalık / Aylık Ev Yemeği Aboneliği',
    abonelikLinki: '#',
    kombinAktif: true,
    kombinMetni: 'Akıllı Hızlı Yemek Kombini',
    kombinLinki: '#',
    davetKutusuAktif: true,
    davetKutusuBaslik: 'Ev Aşçısı mısınız?',
    davetKutusuAltMetin: 'Dükkanınızı açın, kazanın.',
    davetKutusuLinki: BASVURU_SAYFA_URL
  },
  iletisim: {
    baslik: 'İLETİŞİM & SİPARİŞ HATTI',
    noktaRengi: '#10B981',
    telefon: '0850 303 03 03',
    calismaSaatleri: 'Her Gün: 09:00 - 22:30',
    adres: 'Dumlupınar Mah. Yeşilyol Cad. No:14/A Afyonkarahisar',
    canliDurumAktif: true,
    canliDurumMetni: 'Kuryelerimiz ve fırınlarımız şu an aktif serviste'
  },
  telifMetni: '© 2026 Afyon Ev Lezzetleri A.Ş. • Tüm Hakları Saklıdır.',
  altSozlesmeLinkleri: [
    { id: 'soz-1', baslik: 'Kullanıcı Sözleşmesi', tur: 'kullanici_sozlesmesi' },
    { id: 'soz-2', baslik: 'Gizlilik & KVKK Aydınlatma', tur: 'kvkk_aydinlatma' },
    { id: 'soz-3', baslik: 'Aşçı Hijyen & İş Ortaklığı', tur: 'mutfak_kayit_sozlesmesi' },
    { id: 'soz-4', baslik: 'Mesafeli Satış Sözleşmesi', tur: 'mesafeli_satis' },
    { id: 'soz-5', baslik: 'Çerez Politikası', tur: 'cerez_politikasi' },
    { id: 'soz-6', baslik: 'İptal ve İade Şartları', tur: 'iptal_iade_kosullari' }
  ]
};

export function footerAyarBirlestir(ham?: Partial<FooterAyar> | null): FooterAyar {
  if (!ham || typeof ham !== 'object') {
    return VARSAYILAN_FOOTER_AYARI;
  }

  return {
    ...VARSAYILAN_FOOTER_AYARI,
    ...ham,
    ozelHizmetler: (() => {
      const birlesik = {
        ...VARSAYILAN_FOOTER_AYARI.ozelHizmetler,
        ...(ham.ozelHizmetler || {}),
      };
      const hamDavetLinki = String(birlesik.davetKutusuLinki || '').trim();
      if (!hamDavetLinki || hamDavetLinki === '#' || hamDavetLinki === '/asci-basvuru') {
        birlesik.davetKutusuLinki = BASVURU_SAYFA_URL;
      }
      return birlesik;
    })(),
    iletisim: {
      ...VARSAYILAN_FOOTER_AYARI.iletisim,
      ...(ham.iletisim || {})
    },
    sosyalMedya: Array.isArray(ham.sosyalMedya)
      ? ham.sosyalMedya
      : VARSAYILAN_FOOTER_AYARI.sosyalMedya,
    avantajlar: Array.isArray(ham.avantajlar)
      ? ham.avantajlar
      : VARSAYILAN_FOOTER_AYARI.avantajlar,
    kolonlar: Array.isArray(ham.kolonlar)
      ? ham.kolonlar
      : VARSAYILAN_FOOTER_AYARI.kolonlar,
    altSozlesmeLinkleri: Array.isArray(ham.altSozlesmeLinkleri)
      ? ham.altSozlesmeLinkleri.map((soz) => {
          let guncelTur = soz.tur;
          if (soz.tur === 'kullanim_kosullari') guncelTur = 'kullanici_sozlesmesi';
          else if (soz.tur === 'hijyen_sozlesmesi') guncelTur = 'mutfak_kayit_sozlesmesi';
          else if (soz.tur === 'iptal_iade') guncelTur = 'iptal_iade_kosullari';
          return { ...soz, tur: guncelTur };
        })
      : VARSAYILAN_FOOTER_AYARI.altSozlesmeLinkleri
  };
}

export function footerAyariniGetir(): FooterAyar {
  try {
    const kayit = localStorage.getItem(FOOTER_DEPO_KEY);
    if (kayit) {
      return footerAyarBirlestir(JSON.parse(kayit));
    }
  } catch {}
  return VARSAYILAN_FOOTER_AYARI;
}

export function footerAyariniKaydet(ayar: FooterAyar): void {
  try {
    localStorage.setItem(FOOTER_DEPO_KEY, JSON.stringify(ayar));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('afyon_footer_guncellendi', { detail: ayar }));
    }
  } catch {}
}
