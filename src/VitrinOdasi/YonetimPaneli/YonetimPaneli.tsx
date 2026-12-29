import React, { Suspense, useState, useEffect, useRef, useCallback } from 'react';
import {
  BarChart3,
  Store,
  UtensilsCrossed,
  ShoppingBag,
  LogOut,
  Menu,
  X,
  Sparkles,
  Bike,
  Users,
  FileText,
  Database,
  Bell,
  MapPin,
  Percent,
  Megaphone,
  FileCheck2,
  AlertOctagon,
  Volume2,
  Activity,
  Layers,
  BellRing,
  Globe,
  CalendarCheck2,
  Handshake,
  Ticket,
  PawPrint,
  Package
} from 'lucide-react';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { PatronBildirimKutusu, type BildirimYonlendirmeHedefi } from './PatronBildirimKutusu';
import { type SubeYonlendirmeBilgisi } from '../PatronMasasi/SubeYonetimi/SubeYonetimSekmesi';
import { usePatronBildirimleri } from '@/src/MalzemeCekmeceleri/PatronBildirimServisi';
import { usePatronCanliAlarmMerkezi } from '@/src/MalzemeCekmeceleri/usePatronCanliAlarmMerkezi';
import { useCanliHakedisTalepleri } from '@/src/MalzemeCekmeceleri/useCanliHakedisTalepleri';
import { useCanliMutfakAfisleri } from '@/src/MalzemeCekmeceleri/useCanliMutfakAfisleri';
import { useCanliCokluMenuler } from '@/src/MalzemeCekmeceleri/useCanliCokluMenuler';
import { useCanliKacirilanSiparisler } from '@/src/MalzemeCekmeceleri/useCanliKacirilanSiparisler';
import { useBekleyenDegerlendirmeSayisi } from '@/src/MalzemeCekmeceleri/Degerlendirme/useBekleyenDegerlendirmeSayisi';
import type { MutfakYonlendirmeBilgisi } from './YonetimMutfaklar';
import type { TopluSiparisYonlendirmeBilgisi } from './TopluSiparis/TopluSiparisYonetimi';
import { canDostlarAdminListele } from '@/src/MalzemeCekmeceleri/CanDostlar/canDostlarServisi';
import type { KuryeYonlendirmeBilgisi } from './YonetimKuryeBirlesik';
import type { MenuYonlendirmeBilgisi } from './YonetimMenuBirlesik';
import type { MusteriYonlendirmeBilgisi } from './YonetimMusteriBirlesik';
import type { SistemYonlendirmeBilgisi } from './YonetimSistemBirlesik';
import { useCanliSistemDurumu } from '@/src/MalzemeCekmeceleri/HataSalteri/useCanliSistemDurumu';
import { MobilPatronAltMenu, type MobilAnaSekmeKimligi } from './MobilPatronAltMenu';
import { ApkGuncellemeUyarisi } from '../Bilesenler/Android/ApkGuncellemeUyarisi';
import { uygulamaSurumuGetir } from '@/src/MalzemeCekmeceleri/Android/AndroidKopruServisi';
import { useYonetimTrafikIzleyici } from '@/src/MalzemeCekmeceleri/Trafik/useYonetimTrafikIzleyici';
import { useSeoOtopilot } from '@/src/MalzemeCekmeceleri/Seo/useSeoOtopilot';
import { useOtomatikYedekleme } from '@/src/MalzemeCekmeceleri/useOtomatikYedekleme';
import { useOtomatikHakedisIsleyici } from '@/src/MalzemeCekmeceleri/Finans/useOtomatikHakedisIsleyici';
import paketBilgisi from '@/package.json';

const YonetimMutfaklar = React.lazy(() => import('./YonetimMutfaklar').then((m) => ({ default: m.YonetimMutfaklar })));
const YonetimMutfakAfisleri = React.lazy(() => import('./YonetimMutfaklar/YonetimMutfakAfisleri').then((m) => ({ default: m.YonetimMutfakAfisleri })));
const IsOrtagiBasvuruYonetimi = React.lazy(() => import('./IsOrtagiBasvurulari/IsOrtagiBasvuruYonetimi').then((m) => ({ default: m.IsOrtagiBasvuruYonetimi })));
const KuponYonetimPaneli = React.lazy(() => import('./KuponYonetimi/KuponYonetimPaneli').then((m) => ({ default: m.KuponYonetimPaneli })));
const CanDostlarYonetimPaneli = React.lazy(() => import('./CanDostlar/CanDostlarYonetimPaneli').then((m) => ({ default: m.CanDostlarYonetimPaneli })));
const ToptanYonetimPaneli = React.lazy(() => import('./ToptanKiler/ToptanYonetimPaneli').then((m) => ({ default: m.ToptanYonetimPaneli })));
const YonetimSiparisBirlesik = React.lazy(() => import('./YonetimSiparisBirlesik').then((m) => ({ default: m.YonetimSiparisBirlesik })));
const TopluSiparisYonetimi = React.lazy(() => import('./TopluSiparis/TopluSiparisYonetimi').then((m) => ({ default: m.TopluSiparisYonetimi })));
const YemekAboneligiYonetimPaneli = React.lazy(() => import('./YemekAboneligi/YemekAboneligiYonetimPaneli').then((m) => ({ default: m.YemekAboneligiYonetimPaneli })));
const YonetimKacirilanSiparisler = React.lazy(() => import('./YonetimKacirilanSiparisler').then((m) => ({ default: m.YonetimKacirilanSiparisler })));
const YonetimKuryeBirlesik = React.lazy(() => import('./YonetimKuryeBirlesik').then((m) => ({ default: m.YonetimKuryeBirlesik })));
const YonetimMenuBirlesik = React.lazy(() => import('./YonetimMenuBirlesik').then((m) => ({ default: m.YonetimMenuBirlesik })));
const FaturaMerkezi = React.lazy(() => import('./FaturaYonetimi/FaturaMerkezi').then((m) => ({ default: m.FaturaMerkezi })));
const YonetimKomisyonlar = React.lazy(() => import('./YonetimKomisyonlar').then((m) => ({ default: m.YonetimKomisyonlar })));
const YonetimOzetBirlesik = React.lazy(() => import('./YonetimOzetBirlesik').then((m) => ({ default: m.YonetimOzetBirlesik })));
const YonetimGelAlSubeleri = React.lazy(() => import('./YonetimGelAlSubeleri').then((m) => ({ default: m.YonetimGelAlSubeleri })));
const YonetimMusteriBirlesik = React.lazy(() => import('./YonetimMusteriBirlesik').then((m) => ({ default: m.YonetimMusteriBirlesik })));
const YonetimTrafikIzleme = React.lazy(() => import('./TrafikIzleme/YonetimTrafikIzleme').then((m) => ({ default: m.YonetimTrafikIzleme })));
const HukukVeZamanDamgasiMasasi = React.lazy(() => import('./HukukiDelilMerkezi/HukukVeZamanDamgasiMasasi').then((m) => ({ default: m.HukukVeZamanDamgasiMasasi })));
const SistemBildirimleriMerkezi = React.lazy(() => import('./SistemBildirimleri/SistemBildirimleriMerkezi').then((m) => ({ default: m.SistemBildirimleriMerkezi })));
const SeoMerkezi = React.lazy(() => import('./SeoMerkezi/SeoMerkezi').then((m) => ({ default: m.SeoMerkezi })));
const YonetimSistemBirlesik = React.lazy(() => import('./YonetimSistemBirlesik').then((m) => ({ default: m.YonetimSistemBirlesik })));
const YonetimLezzetDanismani = React.lazy(() => import('../Bilesenler/YapayZekaDanismani/YonetimLezzetDanismani').then((m) => ({ default: m.YonetimLezzetDanismani })));

type YonetimSekmesi = MobilAnaSekmeKimligi;

export const YonetimPaneli: React.FC = () => {
  const { aktifKullanici, cikisYap } = kullaniciHafizasiKullan();
  const gosterilenSurum = uygulamaSurumuGetir()?.surumAdi || paketBilgisi.version;
  const [aktifSekme, setAktifSekme] = useState<YonetimSekmesi>('mutfaklar');
  const [mobilMenuAcik, setMobilMenuAcik] = useState<boolean>(false);

  useYonetimTrafikIzleyici({
    sayfaBasligi: `/admin > ${aktifSekme}`,
    kullaniciEtiketi: aktifKullanici?.ad_soyad || 'Süper Admin',
  });
  const { talepler } = useCanliHakedisTalepleri();
  const { bekleyenSayisi: bekleyenAfisSayisi } = useCanliMutfakAfisleri();
  const { bekleyenSayisi: bekleyenCokluMenuSayisi } = useCanliCokluMenuler();
  const { yeniSayisi: yeniKacirilanSayisi } = useCanliKacirilanSiparisler();
  const bekleyenYorumSayisi = useBekleyenDegerlendirmeSayisi();
  const [bekleyenBasvuruSayisi, setBekleyenBasvuruSayisi] = useState<number>(0);
  const [bekleyenKuponSayisi, setBekleyenKuponSayisi] = useState<number>(0);
  const [bekleyenCanDostlarSayisi, setBekleyenCanDostlarSayisi] = useState<number>(0);
  const {
    sesAktifMi,
    sesiEtkinlestir,
    bekleyenBasvuruSayisi: canliBekleyenBasvuruSayisi,
    bekleyenKuponSayisi: canliBekleyenKuponSayisi,
  } = usePatronCanliAlarmMerkezi();

  useEffect(() => {
    setBekleyenBasvuruSayisi(canliBekleyenBasvuruSayisi);
  }, [canliBekleyenBasvuruSayisi]);

  useEffect(() => {
    setBekleyenKuponSayisi(canliBekleyenKuponSayisi);
  }, [canliBekleyenKuponSayisi]);

  useEffect(() => {
    let aktif = true;
    const canDostlarYenile = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void canDostlarAdminListele().then((sonuc) => {
        if (!aktif || sonuc.hata) return;
        const toplam =
          sonuc.fonOzeti.bekleyen_tedavi +
          sonuc.fonOzeti.bekleyen_kayip +
          sonuc.fonOzeti.bekleyen_yorum +
          sonuc.fonOzeti.bekleyen_guncelleme;
        setBekleyenCanDostlarSayisi(toplam);
      });
    };
    canDostlarYenile();
    const aralik = setInterval(canDostlarYenile, 60_000);
    return () => {
      aktif = false;
      clearInterval(aralik);
    };
  }, []);
  const { otopilotDurumu, sonOzet: otopilotSonOzet } = useSeoOtopilot(true);
  useOtomatikYedekleme(true);
  useOtomatikHakedisIsleyici(true);

  const bekleyenHakedisSayisi = talepler.filter(t => t.durum === 'beklemede').length;
  const [bildirimKutusuAcik, setBildirimKutusuAcik] = useState(false);
  const [subeYonlendirme, setSubeYonlendirme] = useState<SubeYonlendirmeBilgisi | null>(null);
  const [mutfakYonlendirme, setMutfakYonlendirme] = useState<MutfakYonlendirmeBilgisi | null>(null);
  const [menuYonlendirme, setMenuYonlendirme] = useState<MenuYonlendirmeBilgisi | null>(null);
  const [topluSiparisYonlendirme, setTopluSiparisYonlendirme] =
    useState<TopluSiparisYonlendirmeBilgisi | null>(null);
  const [kuryeYonlendirme, setKuryeYonlendirme] =
    useState<KuryeYonlendirmeBilgisi | null>(null);
  const [musteriYonlendirme, setMusteriYonlendirme] =
    useState<MusteriYonlendirmeBilgisi | null>(null);
  const [sistemYonlendirme, setSistemYonlendirme] =
    useState<SistemYonlendirmeBilgisi | null>(null);
  const { ayar: sistemDurumu } = useCanliSistemDurumu();
  const { okunmamisSayisi: okunmamisBildirimSayisi } = usePatronBildirimleri();
  const [altMenuGorunur, setAltMenuGorunur] = useState(true);
  const [sayfaAsagidaMi, setSayfaAsagidaMi] = useState(false);
  const sagIcerikRef = useRef<HTMLDivElement | null>(null);
  const sonKaydirmaKonumuRef = useRef<number>(0);

  const kaydirmaYonunuGuncelle = useCallback((yeniKonum: number) => {
    const onceki = sonKaydirmaKonumuRef.current;
    const fark = yeniKonum - onceki;

    setSayfaAsagidaMi(yeniKonum > 130);

    if (yeniKonum <= 48) {
      setAltMenuGorunur(true);
      sonKaydirmaKonumuRef.current = yeniKonum;
      return;
    }

    if (Math.abs(fark) < 8) return;

    if (fark > 0 && yeniKonum > 64) {
      setAltMenuGorunur(false);
    } else if (fark < 0) {
      setAltMenuGorunur(true);
    }

    sonKaydirmaKonumuRef.current = yeniKonum;
  }, []);

  useEffect(() => {
    const pencereKaydirildi = () => {
      kaydirmaYonunuGuncelle(window.scrollY || document.documentElement.scrollTop || 0);
    };
    window.addEventListener('scroll', pencereKaydirildi, { passive: true });
    return () => window.removeEventListener('scroll', pencereKaydirildi);
  }, [kaydirmaYonunuGuncelle]);

  useEffect(() => {
    setAltMenuGorunur(true);
    setSayfaAsagidaMi(false);
    sonKaydirmaKonumuRef.current = 0;
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (sagIcerikRef.current) {
      sagIcerikRef.current.scrollTop = 0;
    }
  }, [aktifSekme]);

  useEffect(() => {
    if (mobilMenuAcik) {
      setAltMenuGorunur(true);
    }
  }, [mobilMenuAcik]);

  useEffect(() => {
    const kuryeOdakDinleyici = (e: Event) => {
      const detay = (e as CustomEvent<Omit<KuryeYonlendirmeBilgisi, 'anahtar'>>).detail || {};
      setKuryeYonlendirme({ ...detay, anahtar: Date.now() });
      setAktifSekme('kuryeler');
      setMobilMenuAcik(false);
    };
    window.addEventListener('afyon_patron_kurye_odakla', kuryeOdakDinleyici);
    return () => window.removeEventListener('afyon_patron_kurye_odakla', kuryeOdakDinleyici);
  }, []);

  const bildirimSekmesineGit = (sekme: string, hedef?: BildirimYonlendirmeHedefi) => {
    setAktifSekme(sekme as YonetimSekmesi);
    setMobilMenuAcik(false);
    if (sekme === 'gel_al_subeleri' && hedef?.altSekme) {
      setSubeYonlendirme({
        altSekme: hedef.altSekme as SubeYonlendirmeBilgisi['altSekme'],
        subeId: hedef.subeId,
        metinIpucu: hedef.metinIpucu,
        anahtar: Date.now(),
      });
    }
    if (sekme === 'mutfaklar' && hedef?.altSekme) {
      setMutfakYonlendirme({
        altSekme: hedef.altSekme as MutfakYonlendirmeBilgisi['altSekme'],
        anahtar: Date.now(),
      });
    }
    if (sekme === 'yemekler' && hedef?.altSekme) {
      setMenuYonlendirme({
        altSekme: hedef.altSekme as MenuYonlendirmeBilgisi['altSekme'],
        anahtar: Date.now(),
      });
    }
    if (sekme === 'toplu_siparisler') {
      setTopluSiparisYonlendirme({
        talepIpucu: hedef?.metinIpucu,
        anahtar: Date.now(),
      });
    }
    if (sekme === 'musteriler' && hedef?.altSekme === 'yorumlar') {
      setMusteriYonlendirme({
        altSekme: 'yorum',
        anahtar: Date.now(),
      });
    }
    if (sekme === 'sistem_ayarlari' && hedef?.altSekme) {
      setSistemYonlendirme({
        altSekme: hedef.altSekme as SistemYonlendirmeBilgisi['altSekme'],
        anahtar: Date.now(),
      });
    }
  };

  const menuElemanlari: { id: YonetimSekmesi; baslik: string; ikon: any; rozet?: string; sayi?: number }[] = [
    {
      id: 'mutfaklar',
      baslik: 'Mutfak & Hakediş',
      ikon: Store,
      rozet: bekleyenHakedisSayisi > 0 ? `${bekleyenHakedisSayisi} Bekleyen` : undefined
    },
    {
      id: 'mutfak_afisleri',
      baslik: 'Mutfak Afişleri & Vitrin',
      ikon: Megaphone,
      rozet: bekleyenAfisSayisi > 0 ? `${bekleyenAfisSayisi} Bekleyen` : undefined
    },
    {
      id: 'is_ortagi_basvurulari',
      baslik: 'İş Ortağı & Mutfak Başvuruları',
      ikon: Handshake,
      rozet: bekleyenBasvuruSayisi > 0 ? `${bekleyenBasvuruSayisi} Yeni` : undefined
    },
    {
      id: 'kupon_yonetimi',
      baslik: 'Kupon Yönetimi',
      ikon: Ticket,
      rozet: bekleyenKuponSayisi > 0 ? `${bekleyenKuponSayisi} Onay` : undefined
    },
    {
      id: 'can_dostlar',
      baslik: 'Can Dostlar',
      ikon: PawPrint,
      rozet: bekleyenCanDostlarSayisi > 0 ? `${bekleyenCanDostlarSayisi} Bekleyen` : undefined
    },
    {
      id: 'toptan_kiler',
      baslik: 'Toptan Kiler',
      ikon: Package,
      rozet: 'Admin'
    },
    { id: 'siparisler', baslik: 'Sipariş & Ciro Takibi', ikon: ShoppingBag },
    { id: 'toplu_siparisler', baslik: 'Toplu Sipariş & İhale', ikon: Layers },
    { id: 'yemek_aboneligi', baslik: 'Yemek Aboneliği', ikon: CalendarCheck2, rozet: 'Yeni' },
    {
      id: 'kacirilan_siparisler',
      baslik: 'Kaçırılan Siparişler',
      ikon: AlertOctagon,
      rozet: yeniKacirilanSayisi > 0 ? `${yeniKacirilanSayisi} Yeni` : undefined
    },
    { id: 'kuryeler', baslik: 'Kurye & Rota', ikon: Bike },
    {
      id: 'yemekler',
      baslik: 'Menü, Kategori & Varyasyon',
      ikon: UtensilsCrossed,
      rozet: bekleyenCokluMenuSayisi > 0 ? `${bekleyenCokluMenuSayisi} Çoklu Menü` : undefined
    },
    { id: 'fatura', baslik: 'Fatura Yönetimi', ikon: FileText, rozet: 'E-Arşiv' },
    { id: 'komisyonlar', baslik: 'Komisyon Yönetimi', ikon: Percent },
    { id: 'ozet', baslik: 'Genel Özet & Raporlar', ikon: BarChart3 },
    { id: 'gel_al_subeleri', baslik: 'Şube & Gel-Al', ikon: MapPin },
    {
      id: 'musteriler',
      baslik: 'Müşteri & Yorumlar',
      ikon: Users,
      rozet: bekleyenYorumSayisi > 0 ? `${bekleyenYorumSayisi} Yorum` : undefined,
    },
    { id: 'trafik_analiz', baslik: 'Canlı Ziyaretçi & Bot', ikon: Activity, rozet: 'Canlı' },
    { id: 'hukuki_delil', baslik: 'Hukuki Delil & Damga', ikon: FileCheck2, rozet: 'Salt-Okunur' },
    { id: 'sistem_bildirimleri', baslik: 'Sistem Bildirimleri & Duyurular', ikon: BellRing },
    { id: 'seo_merkezi', baslik: 'SEO & Bot Karşılama', ikon: Globe, rozet: 'Yeni' },
    { id: 'sistem_ayarlari', baslik: 'Sistem, Ödeme & Site', ikon: Database },
    { id: 'lezzet_danismani', baslik: 'Lezzet Danışmanı', ikon: Sparkles }
  ];

  const baslikGetir = () => {
    switch (aktifSekme) {
      case 'mutfaklar': return 'Mutfak Yönetimi, Hakediş & Toplu Ödeme Merkezi';
      case 'mutfak_afisleri': return 'Mutfak Afişleri ve Tepe Vitrin Yönetimi';
      case 'is_ortagi_basvurulari': return 'Mutfak ve İş Ortağı Başvuru Yönetim Masası';
      case 'kupon_yonetimi': return 'Mutfak Kuponları ve Vitrin İndirim Kampanyası';
      case 'can_dostlar': return 'Afyon Can Dostlar — %1 Tedavi Fonu, Kayıp İlanları & Yorumlar';
      case 'toptan_kiler': return 'Toptan Kiler Yönetimi (/toptan) — Ürünler, Şerit & WhatsApp';
      case 'siparisler': return 'Canlı Sipariş Sevk ve Ciro Takip Masası';
      case 'toplu_siparisler': return 'Toplu Sipariş İhale ve Mutfak Pay Dağıtım Merkezi';
      case 'yemek_aboneligi': return 'Kişisel Yemek Aboneliği Kuralları ve Program Denetimi';
      case 'kacirilan_siparisler': return 'Test Aşamasında Kaçırılan Müşteri Siparişleri ve Sıcak Talepler';
      case 'kuryeler': return 'Kurye Operasyonları, Rota ve KM Fiyatlandırma';
      case 'yemekler': return 'Menü, Kategori ve Varyasyon Yönetimi';
      case 'fatura': return 'Fatura & Gider Pusulası Yönetim Merkezi';
      case 'komisyonlar': return 'Komisyon ve Hizmet Bedeli Yönetimi';
      case 'ozet': return 'Genel Durum, Kasa ve Mali Raporlar';
      case 'gel_al_subeleri': return 'Şube & Gel-Al Yönetim Modülü';
      case 'musteriler': return 'Müşteriler, Cüzdan ve Yorum Yönetimi';
      case 'trafik_analiz': return 'Canlı Ziyaretçi, Müşteri & Bot Trafik Analiz Masası';
      case 'hukuki_delil': return 'Hukuki Delil & Zaman Damgası Çıktı Merkezi';
      case 'sistem_bildirimleri': return 'Sistem Bildirimleri & Duyurular';
      case 'seo_merkezi': return 'Yapay Zeka SEO & Bot Karşılama Merkezi';
      case 'sistem_ayarlari': return 'Ödeme Seçenekleri, Sanal POS, Arşiv, Reklam, Hukuk ve Footer';
      case 'lezzet_danismani': return 'Lezzet Danışmanı Yönetimi';
      default: return 'Patron Masası';
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#0C020E] text-gray-200 flex flex-col lg:flex-row select-none">
      
      {/* Mobil Üst Bar */}
      <div className="lg:hidden flex items-center justify-between px-4 py-2.5 bg-[#180A1F]/95 backdrop-blur-md border-b border-[#3E1646] sticky top-0 z-50">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl overflow-hidden border border-amber-500/50 bg-[#1C0922] flex items-center justify-center shadow-md shrink-0">
            <img
              src="/marka_logosu.jpg"
              alt="Afyon Ev Lezzetleri"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="text-white font-bold text-xs truncate">PATRON MASASI</div>
            <div className="text-[10px] text-amber-300 font-medium truncate">
              Süper Admin • v{gosterilenSurum}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 relative shrink-0">
          {!sesAktifMi && (
            <button
              type="button"
              onClick={sesiEtkinlestir}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500 text-purple-950 font-black text-[10px] shadow animate-pulse cursor-pointer shrink-0"
              title="Zil ve alarm seslerini açmak için dokunun"
            >
              <Volume2 className="w-3 h-3" />
              <span>Sesi Aç</span>
            </button>
          )}

          {/* Mobil & Tablet Bildirim Çanı */}
          <button
            type="button"
            onClick={() => setBildirimKutusuAcik(!bildirimKutusuAcik)}
            className="relative min-w-[40px] min-h-[40px] p-2 rounded-xl bg-purple-900/40 hover:bg-purple-900/70 text-amber-300 border border-purple-800 cursor-pointer flex items-center justify-center active:scale-95"
            title="Patron Canlı Bildirimleri"
          >
            <Bell className="w-4 h-4" />
            {okunmamisBildirimSayisi > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-purple-950 text-[9px] font-black flex items-center justify-center shadow animate-pulse">
                {okunmamisBildirimSayisi}
              </span>
            )}
          </button>

          <PatronBildirimKutusu
            acikMi={bildirimKutusuAcik}
            onKapat={() => setBildirimKutusuAcik(false)}
            onSekmeSec={bildirimSekmesineGit}
          />

          <button
            type="button"
            onClick={() => {
              setMobilMenuAcik(false);
              cikisYap();
            }}
            className="flex min-w-[40px] min-h-[40px] px-2.5 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800/50 text-rose-300 text-xs font-bold cursor-pointer items-center justify-center gap-1.5 transition-colors whitespace-nowrap active:scale-95"
            title="Güvenli Çıkış"
            aria-label="Güvenli Çıkış"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="text-[11px]">Çıkış</span>
          </button>
          <button
            type="button"
            onClick={() => setMobilMenuAcik(!mobilMenuAcik)}
            className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-purple-900/40 text-amber-300 border border-purple-800 cursor-pointer flex items-center justify-center"
            aria-label={mobilMenuAcik ? 'Menüyü Kapat' : 'Menüyü Aç'}
          >
            {mobilMenuAcik ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Kenar Çubuğu (Sidebar - Mobilde tam ekran üstü kaydırılabilir çekmece, masaüstünde sabit sol panel) */}
      <aside className={`w-full lg:w-80 bg-[#14061A] border-r border-[#34113B] flex-col justify-between p-4 lg:p-5 shrink-0 ${
        mobilMenuAcik
          ? 'flex fixed inset-x-0 top-[61px] bottom-[60px] z-50 overflow-y-auto pb-6 lg:static lg:inset-auto lg:bottom-auto lg:z-auto lg:overflow-visible lg:pb-6'
          : 'hidden lg:flex'
      }`}>
        <div className="space-y-6">
          {/* Logo / Başlık */}
          <div className="hidden lg:flex items-center gap-3 p-3 rounded-2xl bg-[#1C0922] border border-[#3E1646]">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-amber-500/50 bg-[#1C0922] flex items-center justify-center shadow-lg shrink-0">
              <img
                src="/marka_logosu.jpg"
                alt="Afyon Ev Lezzetleri"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-white font-black text-sm">PATRON MASASI</h2>
              <p className="text-[10px] text-amber-400 font-bold">
                Afyon Ev Lezzetleri — Süper Admin • v{gosterilenSurum}
              </p>
            </div>
          </div>

          {/* Menü Navigasyonu */}
          <nav className="space-y-1.5">
            {menuElemanlari.map((eleman) => {
              const Icon = eleman.ikon;
              const aktif = aktifSekme === eleman.id;
              return (
                <button
                  key={eleman.id}
                  type="button"
                  onClick={() => {
                    setAktifSekme(eleman.id);
                    setMobilMenuAcik(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer text-left ${
                    aktif
                      ? 'bg-gradient-to-r from-[#7B258B] to-[#551461] text-white shadow-lg border border-purple-500/40'
                      : 'text-gray-400 hover:text-white hover:bg-[#1C0922]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${aktif ? 'text-amber-300' : 'text-gray-400'}`} />
                    <span className="whitespace-nowrap truncate">{eleman.baslik}</span>
                  </div>

                  {eleman.rozet && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 whitespace-nowrap shrink-0">
                      {eleman.rozet}
                    </span>
                  )}

                  {eleman.sayi !== undefined && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-950/80 text-gray-300 border border-purple-800/40">
                      {eleman.sayi}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sol Alt */}
        <div className="pt-3 border-t border-purple-950/80 space-y-1.5">
          <button
            type="button"
            onClick={() => {
              setMobilMenuAcik(false);
              cikisYap();
            }}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-900/40 text-xs font-bold transition-all cursor-pointer active:scale-95"
          >
            <LogOut className="w-4 h-4" />
            <span>Güvenli Çıkış</span>
          </button>
        </div>
      </aside>

      {/* 👉 SAĞ İÇERİK ALANI */}
      <div
        ref={sagIcerikRef}
        onScroll={(e) => kaydirmaYonunuGuncelle(e.currentTarget.scrollTop)}
        className="flex-1 flex flex-col min-h-screen lg:overflow-y-auto"
      >
        <header className="hidden lg:flex items-center justify-between px-8 py-5 bg-[#14061A]/80 backdrop-blur-md border-b border-[#34113B] sticky top-0 z-30">
          <div>
            <h1 className="text-white font-extrabold text-lg">{baslikGetir()}</h1>
            <p className="text-xs text-purple-300/80">Afyon Ev Lezzetleri — Patron Operasyon Merkezi</p>
          </div>
          <div className="flex items-center gap-3 relative">
            {!sesAktifMi && (
              <button
                type="button"
                onClick={sesiEtkinlestir}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-purple-950 font-black text-xs shadow-md animate-pulse cursor-pointer hover:brightness-110 active:scale-95 shrink-0"
                title="Zil ve alarm seslerinin kesin çalması için tıklayın"
              >
                <Volume2 className="w-4 h-4" />
                <span>Alarm Sesini Aç</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setBildirimKutusuAcik(!bildirimKutusuAcik)}
              className="relative p-2.5 rounded-xl bg-[#23092A] hover:bg-[#320D3C] text-amber-300 border border-purple-800/60 transition-all cursor-pointer flex items-center justify-center shadow-md"
              title="Patron Canlı Bildirimleri"
            >
              <Bell className="w-4 h-4" />
              {okunmamisBildirimSayisi > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-500 text-purple-950 text-[10px] font-black flex items-center justify-center shadow animate-pulse">
                  {okunmamisBildirimSayisi}
                </span>
              )}
            </button>

            <PatronBildirimKutusu
              acikMi={bildirimKutusuAcik}
              onKapat={() => setBildirimKutusuAcik(false)}
              onSekmeSec={bildirimSekmesineGit}
            />

            <span className="px-3 py-1.5 rounded-xl bg-[#23092A] text-amber-300 border border-purple-800/40 text-xs font-bold">
              👑 Süper Patron Yetkisi
            </span>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-4 pb-24 lg:p-8">
          <ApkGuncellemeUyarisi />
          {sistemDurumu.bakim_modu_aktif && (
            <div className="mb-4 p-3 rounded-xl bg-rose-950/75 border border-rose-500/60 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-100 shadow-lg">
              <span className="font-bold">
                Bakım modu şu anda AÇIK. Müşteri vitrini ve bağlı paneller bakım ekranında; Patron paneli açık kalmaya devam ediyor.
              </span>
              <button
                type="button"
                onClick={() => bildirimSekmesineGit('sistem_ayarlari', { sekme: 'sistem_ayarlari', altSekme: 'bakim_salteri' as any })}
                className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-black cursor-pointer shrink-0"
              >
                Şalteri Yönet
              </button>
            </div>
          )}
          <Suspense
            fallback={
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-purple-200/80">
                <div className="w-7 h-7 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-semibold">Modül yükleniyor...</span>
              </div>
            }
          >
            {aktifSekme === 'mutfaklar' && (
              <YonetimMutfaklar
                mutfakYonlendirme={mutfakYonlendirme}
                mobilBarlarGorunur={altMenuGorunur || mobilMenuAcik}
                sayfaAsagidaMi={sayfaAsagidaMi}
              />
            )}
            {aktifSekme === 'mutfak_afisleri' && <YonetimMutfakAfisleri />}
            {aktifSekme === 'is_ortagi_basvurulari' && (
              <IsOrtagiBasvuruYonetimi onBekleyenSayisiDegisti={setBekleyenBasvuruSayisi} />
            )}
            {aktifSekme === 'kupon_yonetimi' && (
              <KuponYonetimPaneli onBekleyenSayisiDegisti={setBekleyenKuponSayisi} />
            )}
            {aktifSekme === 'can_dostlar' && (
              <CanDostlarYonetimPaneli onBekleyenSayisiDegisti={setBekleyenCanDostlarSayisi} />
            )}
            {aktifSekme === 'toptan_kiler' && <ToptanYonetimPaneli />}
            {aktifSekme === 'siparisler' && <YonetimSiparisBirlesik />}
            {aktifSekme === 'toplu_siparisler' && <TopluSiparisYonetimi yonlendirme={topluSiparisYonlendirme} />}
            {aktifSekme === 'yemek_aboneligi' && <YemekAboneligiYonetimPaneli />}
            {aktifSekme === 'kacirilan_siparisler' && <YonetimKacirilanSiparisler />}
            {aktifSekme === 'kuryeler' && (
              <YonetimKuryeBirlesik kuryeYonlendirme={kuryeYonlendirme} />
            )}
            {aktifSekme === 'yemekler' && <YonetimMenuBirlesik menuYonlendirme={menuYonlendirme} />}
            {aktifSekme === 'fatura' && <FaturaMerkezi />}
            {aktifSekme === 'komisyonlar' && <YonetimKomisyonlar />}
            {aktifSekme === 'ozet' && <YonetimOzetBirlesik />}
            {aktifSekme === 'gel_al_subeleri' && <YonetimGelAlSubeleri subeYonlendirme={subeYonlendirme} />}
            {aktifSekme === 'musteriler' && (
              <YonetimMusteriBirlesik musteriYonlendirme={musteriYonlendirme} />
            )}
            {aktifSekme === 'trafik_analiz' && <YonetimTrafikIzleme />}
            {aktifSekme === 'hukuki_delil' && <HukukVeZamanDamgasiMasasi />}
            {aktifSekme === 'sistem_bildirimleri' && <SistemBildirimleriMerkezi />}
            {aktifSekme === 'seo_merkezi' && (
              <SeoMerkezi
                otopilotDurumu={otopilotDurumu}
                otopilotSonOzet={otopilotSonOzet}
              />
            )}
            {aktifSekme === 'sistem_ayarlari' && <YonetimSistemBirlesik yonlendirme={sistemYonlendirme} />}
            {aktifSekme === 'lezzet_danismani' && <YonetimLezzetDanismani />}
          </Suspense>
        </main>
      </div>

      {/* Mobil Alt Menü (Aşağı kaydırırken gizlenir, yukarı çıkarken açılır) */}
      <MobilPatronAltMenu
        aktifSekme={aktifSekme}
        gorunurMu={altMenuGorunur || mobilMenuAcik}
        tumMenuAcikMi={mobilMenuAcik}
        bekleyenHakedisSayisi={bekleyenHakedisSayisi}
        bekleyenCokluMenuSayisi={bekleyenCokluMenuSayisi}
        onSekmeSec={(sekme) => {
          setAktifSekme(sekme);
          setMobilMenuAcik(false);
        }}
        onTumMenuDegistir={() => setMobilMenuAcik((onceki) => !onceki)}
      />

    </div>
  );
};
