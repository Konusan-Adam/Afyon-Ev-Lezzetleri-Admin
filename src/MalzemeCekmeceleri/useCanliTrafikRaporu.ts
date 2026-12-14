import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { yetkiliFetch } from '@/src/MalzemeCekmeceleri/Kimlik/yonetimOturumHafizasi';
import { mariaDbKoleksiyonGetir, mariaDbBelgeSil } from '@/src/veritabani/MariaDbServisi';
import type {
  CanliTrafikRaporu,
  CanliZiyaretciOturumu,
  CanliTrafikOlayi,
  TrafikOlayTipi,
} from '@/src/VitrinOdasi/YonetimPaneli/TrafikIzleme/TrafikTipleri';

const AKTIF_ESIK_MS = 95 * 1000;
const YENILEME_ARALIGI_MS = 15_000;
const MARIADB_TRAFIK_LIMITI = 60;

function etkilesimleriBirlestir(ilk: string[] = [], ikinci: string[] = []): string[] {
  const kume = new Set<string>();
  [...ilk, ...ikinci].forEach((s) => {
    if (typeof s === 'string' && s.trim()) kume.add(s.trim());
  });
  return Array.from(kume)
    .sort((a, b) => Number(a.split('|')[0] || 0) - Number(b.split('|')[0] || 0))
    .slice(-25);
}

function oturumuNormallestir(ham: Partial<CanliZiyaretciOturumu> & { id?: string }, kaynakTip: 'sunucu' | 'paylasimli'): CanliZiyaretciOturumu | null {
  const oturumId = String(ham.oturumId || ham.id || '').trim();
  if (!oturumId) return null;
  const ilkGirisMs = Number(ham.ilkGirisMs) || Date.now();
  const sonGorulmeMs = Number(ham.sonGorulmeMs) || ilkGirisMs;
  return {
    oturumId,
    kaynak: ham.kaynak === 'yonetim' ? 'yonetim' : 'vitrin',
    tur: ham.tur === 'bot' || ham.tur === 'supheli_bot' ? ham.tur : 'musteri',
    botAdi: ham.botAdi,
    durum: ham.durum === 'cikti' ? 'cikti' : 'aktif',
    ip: ham.ip || 'İstemci',
    cihaz: ham.cihaz || 'Masaüstü',
    tarayici: ham.tarayici || 'Diğer',
    isletimSistemi: ham.isletimSistemi || 'Diğer',
    ekran: ham.ekran,
    dil: ham.dil,
    kullaniciEtiketi: ham.kullaniciEtiketi,
    sonSayfa: ham.sonSayfa || '/',
    gezilenSayfalar: Array.isArray(ham.gezilenSayfalar) ? ham.gezilenSayfalar : [ham.sonSayfa || '/'],
    sonEtkilesim: ham.sonEtkilesim,
    sonEtkilesimler: Array.isArray(ham.sonEtkilesimler) ? ham.sonEtkilesimler : [],
    tiklamaSayisi: Math.max(0, Number(ham.tiklamaSayisi) || 0),
    geldigiYer: ham.geldigiYer || 'Doğrudan',
    ilkGirisMs,
    sonGorulmeMs,
    cikisMs: ham.cikisMs ? Number(ham.cikisMs) : undefined,
    sayfaSayisi: Math.max(1, Number(ham.sayfaSayisi) || 1),
    istekSayisi: Math.max(1, Number(ham.istekSayisi) || 1),
    kalinanSureSn: Math.max(0, Math.round(((ham.cikisMs || sonGorulmeMs) - ilkGirisMs) / 1000)),
    userAgent: ham.userAgent,
    kayitKaynagi: kaynakTip,
  };
}

function etkilesimdenOlayCikar(oturum: CanliZiyaretciOturumu): CanliTrafikOlayi[] {
  const liste = oturum.sonEtkilesimler || [];
  const sonuc: CanliTrafikOlayi[] = [];
  for (const satir of liste.slice(-6)) {
    const parcalar = satir.split('|');
    if (parcalar.length < 4) continue;
    const zamanMs = Number(parcalar[0]) || oturum.sonGorulmeMs;
    const hamTip = parcalar[1];
    const olay: TrafikOlayTipi =
      hamTip === 'sayfa' || hamTip === 'tiklama' || hamTip === 'arama' || hamTip === 'sepet' || hamTip === 'cikis'
        ? hamTip
        : 'giris';
    sonuc.push({
      id: `etk_${oturum.oturumId}_${zamanMs}_${olay}`,
      zamanMs,
      oturumId: oturum.oturumId,
      kaynak: oturum.kaynak,
      tur: oturum.tur,
      botAdi: oturum.botAdi,
      olay,
      sayfa: parcalar[2] || oturum.sonSayfa,
      hedef: parcalar.slice(3).join('|'),
      ip: oturum.ip,
      cihaz: oturum.cihaz,
    });
  }
  return sonuc;
}

function raporlariBirlestir(
  sunucuRaporu: CanliTrafikRaporu | null,
  paylasimliOturumlar: CanliZiyaretciOturumu[],
  simdiMs: number
): CanliTrafikRaporu {
  const harita = new Map<string, CanliZiyaretciOturumu>();

  for (const s of sunucuRaporu?.oturumlar || []) {
    const norm = oturumuNormallestir(s, 'sunucu');
    if (norm) harita.set(norm.oturumId, norm);
  }

  for (const p of paylasimliOturumlar) {
    const mevcut = harita.get(p.oturumId);
    if (!mevcut) {
      harita.set(p.oturumId, p);
      continue;
    }

    const yeniSonGorulme = Math.max(mevcut.sonGorulmeMs, p.sonGorulmeMs);
    const sonDurum = p.sonGorulmeMs >= mevcut.sonGorulmeMs ? p.durum : mevcut.durum;
    const sonCikisMs = sonDurum === 'cikti' ? p.cikisMs || mevcut.cikisMs || yeniSonGorulme : undefined;
    const guncelGecerliIp =
      mevcut.ip && mevcut.ip !== 'Bilinmiyor' && mevcut.ip !== 'İstemci'
        ? mevcut.ip
        : p.ip || mevcut.ip;

    harita.set(p.oturumId, {
      ...mevcut,
      ...p,
      ip: guncelGecerliIp,
      ilkGirisMs: Math.min(mevcut.ilkGirisMs, p.ilkGirisMs),
      sonGorulmeMs: yeniSonGorulme,
      durum: sonDurum,
      cikisMs: sonCikisMs,
      sayfaSayisi: Math.max(mevcut.sayfaSayisi, p.sayfaSayisi),
      istekSayisi: Math.max(mevcut.istekSayisi, p.istekSayisi),
      tiklamaSayisi: Math.max(mevcut.tiklamaSayisi || 0, p.tiklamaSayisi || 0),
      sonEtkilesim: p.sonGorulmeMs >= mevcut.sonGorulmeMs ? p.sonEtkilesim || mevcut.sonEtkilesim : mevcut.sonEtkilesim || p.sonEtkilesim,
      sonEtkilesimler: etkilesimleriBirlestir(mevcut.sonEtkilesimler, p.sonEtkilesimler),
      gezilenSayfalar:
        (p.gezilenSayfalar?.length || 0) >= (mevcut.gezilenSayfalar?.length || 0)
          ? p.gezilenSayfalar
          : mevcut.gezilenSayfalar,
      kayitKaynagi: 'hibrit',
    });
  }

  const oturumlar = Array.from(harita.values())
    .map((o) => {
      const aktifMi = o.durum === 'aktif' && simdiMs - o.sonGorulmeMs <= AKTIF_ESIK_MS;
      const guncelDurum: 'aktif' | 'cikti' = aktifMi ? 'aktif' : 'cikti';
      const bitisMs = guncelDurum === 'cikti' ? o.cikisMs || o.sonGorulmeMs : simdiMs;
      return {
        ...o,
        durum: guncelDurum,
        cikisMs: guncelDurum === 'cikti' ? o.cikisMs || o.sonGorulmeMs : undefined,
        kalinanSureSn: Math.max(0, Math.round((bitisMs - o.ilkGirisMs) / 1000)),
      };
    })
    .sort((a, b) => b.sonGorulmeMs - a.sonGorulmeMs);

  let anlikAktifMusteri = 0;
  let anlikAktifBot = 0;
  let toplamGirisMusteri = 0;
  let toplamGirisBot = 0;
  let toplamCikis = 0;
  let vitrinAktifSayisi = 0;
  let yonetimAktifSayisi = 0;
  let toplamSureSn = 0;
  let toplamTiklama = 0;

  const sayfaSayaci = new Map<string, number>();
  const botSayaci = new Map<string, number>();
  const cihazSayaci = new Map<string, number>();

  for (const o of oturumlar) {
    toplamSureSn += o.kalinanSureSn;
    toplamTiklama += o.tiklamaSayisi || 0;
    const aktifMi = o.durum === 'aktif';

    if (o.tur === 'musteri') {
      toplamGirisMusteri += 1;
      if (aktifMi) anlikAktifMusteri += 1;
    } else {
      toplamGirisBot += 1;
      if (aktifMi) anlikAktifBot += 1;
      const botEtiket = o.botAdi || 'Bilinmeyen Bot';
      botSayaci.set(botEtiket, (botSayaci.get(botEtiket) || 0) + 1);
    }

    if (!aktifMi) toplamCikis += 1;
    if (aktifMi && o.kaynak === 'vitrin') vitrinAktifSayisi += 1;
    if (aktifMi && o.kaynak === 'yonetim') yonetimAktifSayisi += 1;

    cihazSayaci.set(o.cihaz, (cihazSayaci.get(o.cihaz) || 0) + 1);
    sayfaSayaci.set(o.sonSayfa, (sayfaSayaci.get(o.sonSayfa) || 0) + o.sayfaSayisi);
  }

  const birlesikOlaylar = new Map<string, CanliTrafikOlayi>();
  for (const olay of sunucuRaporu?.sonOlaylar || []) {
    birlesikOlaylar.set(`${olay.oturumId}_${olay.zamanMs}_${olay.olay}`, olay);
  }
  for (const o of oturumlar.slice(0, 25)) {
    for (const olay of etkilesimdenOlayCikar(o)) {
      const anahtar = `${olay.oturumId}_${olay.zamanMs}_${olay.olay}`;
      if (!birlesikOlaylar.has(anahtar)) {
        birlesikOlaylar.set(anahtar, olay);
      }
    }
  }
  const siraliOlaylar = Array.from(birlesikOlaylar.values())
    .sort((a, b) => b.zamanMs - a.zamanMs)
    .slice(0, 60);

  return {
    guncellenmeMs: simdiMs,
    ozet: {
      anlikAktifMusteri,
      anlikAktifBot,
      vitrinAktifSayisi,
      yonetimAktifSayisi,
      toplamGirisMusteri,
      toplamGirisBot,
      toplamCikis,
      toplamTiklama,
      ortalamaSureSn: oturumlar.length > 0 ? Math.round(toplamSureSn / oturumlar.length) : 0,
    },
    oturumlar: oturumlar.slice(0, 120),
    sonOlaylar: siraliOlaylar,
    enCokGezilenSayfalar: Array.from(sayfaSayaci.entries())
      .map(([sayfa, goruntulenme]) => ({ sayfa, goruntulenme }))
      .sort((a, b) => b.goruntulenme - a.goruntulenme)
      .slice(0, 10),
    botDagilimi: Array.from(botSayaci.entries())
      .map(([botAdi, sayi]) => ({ botAdi, sayi }))
      .sort((a, b) => b.sayi - a.sayi)
      .slice(0, 8),
    cihazDagilimi: Array.from(cihazSayaci.entries())
      .map(([cihaz, sayi]) => ({ cihaz, sayi }))
      .sort((a, b) => b.sayi - a.sayi),
  };
}

export function useCanliTrafikRaporu() {
  const [sunucuRaporu, setSunucuRaporu] = useState<CanliTrafikRaporu | null>(null);
  const [paylasimliOturumlar, setPaylasimliOturumlar] = useState<CanliZiyaretciOturumu[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [yenileniyor, setYenileniyor] = useState<boolean>(false);
  const [temizleniyor, setTemizleniyor] = useState<boolean>(false);
  const [hata, setHata] = useState<string | null>(null);
  const [otomatikYenile, setOtomatikYenile] = useState<boolean>(true);
  const [sonYenilemeMs, setSonYenilemeMs] = useState<number>(Date.now());
  const [simdiMs, setSimdiMs] = useState<number>(Date.now());

  const sonPaylasimliOkumaMsRef = useRef<number>(0);

  const sunucudanGetir = useCallback(async () => {
    try {
      const yanit = await yetkiliFetch(`/api/trafik/rapor?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!yanit.ok) {
        setHata('Sunucu trafik verisi alınamadı, MariaDB kayıtları gösteriliyor.');
        return;
      }
      const veri = await yanit.json();
      if (veri?.basarili) {
        setSunucuRaporu(veri as CanliTrafikRaporu);
        setHata(null);
        setSonYenilemeMs(Date.now());
      }
    } catch {
      setHata('Sunucu trafik servisine bağlanılamadı.');
    } finally {
      setYukleniyor(false);
    }
  }, []);

  const paylasimliOturumlariGetir = useCallback(async (zorla = false) => {
    if (!zorla && typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    const simdi = Date.now();
    if (!zorla && simdi - sonPaylasimliOkumaMsRef.current < 10_000) return;

    sonPaylasimliOkumaMsRef.current = simdi;
    try {
      const mariaVeriler = await mariaDbKoleksiyonGetir<any>('canli_trafik', MARIADB_TRAFIK_LIMITI);
      const liste: CanliZiyaretciOturumu[] = [];
      (mariaVeriler || []).forEach((d) => {
        const norm = oturumuNormallestir(d, 'paylasimli');
        if (norm) liste.push(norm);
      });
      setPaylasimliOturumlar(liste);
      setSonYenilemeMs(Date.now());
    } catch {
    } finally {
      setYukleniyor(false);
    }
  }, []);

  useEffect(() => {
    void sunucudanGetir();
    void paylasimliOturumlariGetir(true);

    const saatZamanlayici = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        setSimdiMs(Date.now());
      }
    }, 5000);

    const gorunurlukDinle = () => {
      if (document.visibilityState === 'visible' && otomatikYenile) {
        void sunucudanGetir();
        void paylasimliOturumlariGetir(false);
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', gorunurlukDinle);
    }

    if (!otomatikYenile) {
      return () => {
        clearInterval(saatZamanlayici);
        if (typeof document !== 'undefined') {
          document.removeEventListener('visibilitychange', gorunurlukDinle);
        }
      };
    }

    // MariaDB api.php ve Express üzerinden 15 saniyede bir hafif çekim
    const periyodikZamanlayici = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void sunucudanGetir();
        void paylasimliOturumlariGetir(false);
      }
    }, YENILEME_ARALIGI_MS);

    return () => {
      clearInterval(saatZamanlayici);
      clearInterval(periyodikZamanlayici);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', gorunurlukDinle);
      }
    };
  }, [otomatikYenile, sunucudanGetir, paylasimliOturumlariGetir]);

  const simdiYenile = useCallback(async () => {
    setYenileniyor(true);
    setSimdiMs(Date.now());
    try {
      await Promise.allSettled([sunucudanGetir(), paylasimliOturumlariGetir(true)]);
      setSonYenilemeMs(Date.now());
    } finally {
      setTimeout(() => setYenileniyor(false), 300);
    }
  }, [sunucudanGetir, paylasimliOturumlariGetir]);

  const kayitlariTemizle = useCallback(async () => {
    setTemizleniyor(true);
    try {
      await yetkiliFetch('/api/trafik/temizle', { method: 'POST' }).catch(() => {});
      const mariaVeriler = await mariaDbKoleksiyonGetir<any>('canli_trafik', 100);
      if (Array.isArray(mariaVeriler) && mariaVeriler.length > 0) {
        await Promise.allSettled(
          mariaVeriler.map((d) => (d?.id ? mariaDbBelgeSil('canli_trafik', String(d.id)) : Promise.resolve(false)))
        );
      }
      setPaylasimliOturumlar([]);
      await sunucudanGetir();
    } catch {} finally {
      setTemizleniyor(false);
    }
  }, [sunucudanGetir]);

  const rapor = useMemo(
    () => raporlariBirlestir(sunucuRaporu, paylasimliOturumlar, simdiMs),
    [sunucuRaporu, paylasimliOturumlar, simdiMs]
  );

  return {
    rapor,
    yukleniyor,
    yenileniyor,
    temizleniyor,
    sonYenilemeMs,
    hata,
    otomatikYenile,
    setOtomatikYenile,
    simdiYenile,
    kayitlariTemizle,
  };
}
