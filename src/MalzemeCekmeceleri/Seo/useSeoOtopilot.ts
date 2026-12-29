import { useCallback, useEffect, useRef, useState } from 'react';
import { belgeGetir, koleksiyonGetir } from '@/src/veritabani/VeritabaniServisi';
import type { MutfakTipi, YemekTipi } from '@/src/veritabani/VeriTipleri';
import type {
  OtopilotIslemKaydi,
  SeoAyarlari,
  UrunSeoKaydi,
} from './seoTipleri';
import {
  SEO_AYAR_BELGE_ID,
  SEO_AYAR_KOLEKSIYON,
  SEO_KOLEKSIYON_ADI,
  aiIleUrunSeoUret,
  botlaraHaberVerApi,
  seoKaydiDuzelt,
  seoKaydiKaydet,
  seoOnbelleginiEsitle,
} from './seoServisi';
import {
  guvenliUrlDogrula,
  seoImzaOlustur,
  seoPuanHesapla,
  varsayilanSeoAyarlari,
} from './seoYardimcisi';

const GUNLUK_ANAHTARI = 'afyon_seo_otopilot_gunlugu_v1';
const KUYRUK_TARAMA_ARALIGI_MS = 45_000;
const HATA_BEKLEME_MS = 180_000;
const DONGU_BASI_MAKS_URUN = 3;

function gunlukOku(): OtopilotIslemKaydi[] {
  try {
    const ham = localStorage.getItem(GUNLUK_ANAHTARI);
    if (!ham) return [];
    const parsed = JSON.parse(ham);
    return Array.isArray(parsed) ? parsed.slice(0, 60) : [];
  } catch {
    return [];
  }
}

function gunlukYaz(liste: OtopilotIslemKaydi[]): void {
  try {
    localStorage.setItem(GUNLUK_ANAHTARI, JSON.stringify(liste.slice(0, 60)));
  } catch {}
}

export function otopilotGunlugunuGetir(): OtopilotIslemKaydi[] {
  return gunlukOku();
}

export function otopilotGunluguEkle(kayit: Omit<OtopilotIslemKaydi, 'id' | 'tarih'>): OtopilotIslemKaydi[] {
  const yeni: OtopilotIslemKaydi = {
    ...kayit,
    id: `ot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    tarih: new Date().toISOString(),
  };
  const guncel = [yeni, ...gunlukOku()].slice(0, 60);
  gunlukYaz(guncel);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('afyon_seo_otopilot_olayi', { detail: guncel }));
  }
  return guncel;
}

export async function otopilotTekTurCalistir(param?: {
  maksUrun?: number;
  onKayitHazir?: (kayit: UrunSeoKaydi) => void;
}): Promise<{
  islenenSayisi: number;
  bildirilenSayisi: number;
  bekleyenSayisi: number;
  sonHata: string | null;
}> {
  const maksUrun = param?.maksUrun ?? DONGU_BASI_MAKS_URUN;

  const [yemekListesi, mutfakListesi] = await Promise.all([
    koleksiyonGetir<YemekTipi>('yemekler'),
    koleksiyonGetir<MutfakTipi>('mutfaklar'),
  ]);

  const urunler = Array.isArray(yemekListesi) ? yemekListesi : [];
  const mutfaklar = Array.isArray(mutfakListesi) ? mutfakListesi : [];
  const mutfakMap = new Map<string, MutfakTipi>();
  for (const m of mutfaklar) {
    if (m?.id) mutfakMap.set(m.id, m);
  }

  let ayarlar = varsayilanSeoAyarlari();
  try {
    const ayarBelge = await belgeGetir(SEO_AYAR_KOLEKSIYON, SEO_AYAR_BELGE_ID);
    if (ayarBelge && typeof ayarBelge === 'object') {
      ayarlar = {
        ...varsayilanSeoAyarlari(),
        ...(ayarBelge as Partial<SeoAyarlari>),
      };
    }
  } catch {}

  const seoMap = new Map<string, UrunSeoKaydi>();
  try {
    const kayitlar = await koleksiyonGetir<Record<string, unknown>>(SEO_KOLEKSIYON_ADI);
    if (Array.isArray(kayitlar)) {
      for (const ham of kayitlar) {
        const kimlik = String(ham?.urun_id || ham?.id || '').trim();
        if (kimlik) seoMap.set(kimlik, seoKaydiDuzelt(ham, kimlik));
      }
    }
  } catch {}

  await seoOnbelleginiEsitle({
    ayarlar,
    urunler,
    mutfaklar,
    kayitlar: Array.from(seoMap.values()),
  });

  if (!ayarlar.otomatik_ai_aktif) {
    return {
      islenenSayisi: 0,
      bildirilenSayisi: 0,
      bekleyenSayisi: 0,
      sonHata: null,
    };
  }

  const adaylar = urunler.filter((urun) => {
    if (!urun?.id || !urun.baslik) return false;
    const mevcut = seoMap.get(urun.id);
    if (mevcut?.kilitli_mi) return false;
    if (!mevcut) return true;
    const puan = seoPuanHesapla(urun, mevcut).puan;
    if (puan < 70) return true;
    const guncelImza = seoImzaOlustur(urun, mutfakMap.get(urun.mutfak_id));
    return Boolean(mevcut.kaynak_imza) && mevcut.kaynak_imza !== guncelImza;
  });

  if (adaylar.length === 0) {
    return {
      islenenSayisi: 0,
      bildirilenSayisi: 0,
      bekleyenSayisi: 0,
      sonHata: null,
    };
  }

  let islenenSayisi = 0;
  let bildirilenSayisi = 0;
  let sonHata: string | null = null;
  const yeniUrller: string[] = [];
  const siteUrl = guvenliUrlDogrula(ayarlar.site_url);

  for (const urun of adaylar.slice(0, maksUrun)) {
    const mutfak = mutfakMap.get(urun.mutfak_id);
    try {
      const uretilen = await aiIleUrunSeoUret(urun, mutfak, ayarlar);
      const kayitli = await seoKaydiKaydet(urun, mutfak, uretilen, ayarlar).catch(
        () => uretilen
      );
      seoMap.set(urun.id, kayitli);
      param?.onKayitHazir?.(kayitli);
      islenenSayisi += 1;
      yeniUrller.push(`${siteUrl}/urun-seo/${encodeURIComponent(kayitli.slug)}`);

      otopilotGunluguEkle({
        urunId: urun.id,
        urunBaslik: urun.baslik,
        adim: 'ai_uretim',
        mesaj: `"${kayitli.seo_baslik}" başlığı ile otomatik optimize edildi (${kayitli.puan ?? 100}/100).`,
      });
    } catch (err: unknown) {
      sonHata = err instanceof Error ? err.message : 'Otomatik SEO üretimi duraklatıldı.';
      otopilotGunluguEkle({
        urunId: urun.id,
        urunBaslik: urun.baslik,
        adim: 'hata',
        mesaj: sonHata,
      });
      break;
    }
  }

  if (islenenSayisi > 0) {
    await seoOnbelleginiEsitle({
      ayarlar,
      urunler,
      mutfaklar,
      kayitlar: Array.from(seoMap.values()),
    });

    if (ayarlar.otomatik_bot_davet_aktif && ayarlar.indexnow_anahtari && yeniUrller.length > 0) {
      const botSonuc = await botlaraHaberVerApi(yeniUrller, ayarlar).catch(() => null);
      if (botSonuc?.basarili) {
        bildirilenSayisi = yeniUrller.length;
        otopilotGunluguEkle({
          urunId: 'toplu',
          urunBaslik: `${yeniUrller.length} ürün`,
          adim: 'bot_davet',
          mesaj: botSonuc.mesaj,
        });
      }
    }
  }

  return {
    islenenSayisi,
    bildirilenSayisi,
    bekleyenSayisi: Math.max(0, adaylar.length - islenenSayisi),
    sonHata,
  };
}

export function useSeoOtopilot(aktifMi = true) {
  const calisiyorRef = useRef(false);
  const sonHataZamanRef = useRef(0);
  const [otopilotDurumu, setOtopilotDurumu] = useState<'bekliyor' | 'calisiyor' | 'duraklatildi'>('bekliyor');
  const [sonOzet, setSonOzet] = useState<string>('');

  const turuTetikle = useCallback(async () => {
    if (!aktifMi || calisiyorRef.current) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (Date.now() - sonHataZamanRef.current < HATA_BEKLEME_MS) return;

    calisiyorRef.current = true;
    setOtopilotDurumu('calisiyor');
    try {
      const sonuc = await otopilotTekTurCalistir();
      if (sonuc.sonHata) {
        sonHataZamanRef.current = Date.now();
        setOtopilotDurumu('duraklatildi');
        setSonOzet(sonuc.sonHata);
      } else {
        setOtopilotDurumu('bekliyor');
        if (sonuc.islenenSayisi > 0) {
          setSonOzet(`${sonuc.islenenSayisi} ürün otomatik optimize edildi`);
        }
      }
    } catch {
      setOtopilotDurumu('bekliyor');
    } finally {
      calisiyorRef.current = false;
    }
  }, [aktifMi]);

  useEffect(() => {
    if (!aktifMi) return;
    const ilkGecikme = setTimeout(() => {
      void turuTetikle();
    }, 6500);
    const aralik = setInterval(() => {
      void turuTetikle();
    }, KUYRUK_TARAMA_ARALIGI_MS);
    return () => {
      clearTimeout(ilkGecikme);
      clearInterval(aralik);
    };
  }, [aktifMi, turuTetikle]);

  return {
    otopilotDurumu,
    sonOzet,
    turuTetikle,
  };
}
