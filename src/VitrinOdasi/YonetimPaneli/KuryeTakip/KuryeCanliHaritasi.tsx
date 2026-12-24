import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  Battery,
  Copy,
  Crosshair,
  ExternalLink,
  Gauge,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Phone,
  Radio,
} from 'lucide-react';
import {
  AFYON_MERKEZ_KONUM,
  androidUygulamaIcindeMi,
  gercekKuryeDurumuHesapla,
  googleHaritalarLinki,
  goreliZamanFormatla,
  hariciHaritaAc,
  type IslenmisKuryeKonumu,
  koordinatPanoyaKopyala,
  kuryeAktifSiparisiBul,
  type KuryeDurumTipi,
  kuryeGorunumEtiketi,
  kuryeGpsKapaliMi,
  kuryeGpsUyariMetni,
  kuryeIcinKonumBul,
  saatFormatla,
  sinyalDurumuHesapla,
  siparisAnahtariTemizle,
} from '@/src/MalzemeCekmeceleri/Kurye/kuryeKonumYardimcisi';

interface KuryeHaritaBilgisi {
  id: string;
  ad_soyad: string;
  telefon: string;
  plaka?: string;
  durum?: KuryeDurumTipi;
}

interface KuryeCanliHaritasiProps {
  kuryeler: KuryeHaritaBilgisi[];
  konumlar: IslenmisKuryeKonumu[];
  aktifSiparisler?: any[];
  bitmisSiparisAnahtarlari?: Set<string>;
  simdiMs: number;
  odakKuryeId: string | null;
  onOdakSec: (kuryeId: string | null) => void;
}

function guvenliMetin(deger: string): string {
  return String(deger)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface AktifSiparisOzeti {
  kod: string;
  musteriAdi: string;
  musteriTelefon: string;
  adres: string;
  mutfakAdi: string;
  tutar: number;
}

function aktifSiparisOzetiCikar(siparis: any, yedekKod?: string): AktifSiparisOzeti | null {
  if (!siparis && !yedekKod) return null;
  if (!siparis) {
    return {
      kod: String(yedekKod),
      musteriAdi: '',
      musteriTelefon: '',
      adres: '',
      mutfakAdi: '',
      tutar: 0,
    };
  }
  const kod = String(
    siparis.siparis_kodu || siparis.siparisKodu || siparis.talep_kodu || siparis.id || yedekKod || ''
  ).trim();
  const musteriAdi = String(siparis.musteri_adi || siparis.musteriAdi || siparis.musteri || '').trim();
  const musteriTelefon = String(siparis.musteri_telefon || siparis.telefon || '').trim();
  const adres = String(
    siparis.teslimat_adresi_metni || siparis.adres || siparis.mahalle || ''
  ).trim();
  const mutfakAdi = String(siparis.mutfak_adi || siparis.mutfakAdi || siparis.mutfak || '').trim();
  const tutar = Number(siparis.toplam_tutar ?? siparis.tutar ?? siparis.toplamTutar ?? 0) || 0;
  return { kod, musteriAdi, musteriTelefon, adres, mutfakAdi, tutar };
}

function durumRozetSinifi(durum: KuryeDurumTipi): string {
  if (durum === 'molada') return 'bg-amber-950 text-amber-300 border-amber-600';
  if (durum === 'yolda') return 'bg-sky-950 text-sky-300 border-sky-700';
  if (durum === 'cevrimdisi') return 'bg-gray-900 text-gray-300 border-gray-700';
  return 'bg-emerald-950 text-emerald-300 border-emerald-700';
}

function markerIkonuOlustur(
  adSoyad: string,
  sinyal: 'canli' | 'eski' | 'yok',
  kuryeDurumu: KuryeDurumTipi,
  secili: boolean,
  gpsKapali: boolean
): L.DivIcon {
  const renk = gpsKapali
    ? '#e11d48'
    : kuryeDurumu === 'cevrimdisi'
    ? '#6b7280'
    : kuryeDurumu === 'molada'
    ? '#f59e0b'
    : kuryeDurumu === 'yolda'
    ? '#38bdf8'
    : sinyal === 'canli'
    ? '#10b981'
    : '#f59e0b';
  const halka = secili
    ? '0 0 0 4px rgba(245, 158, 11, 0.55)'
    : gpsKapali
    ? '0 0 0 4px rgba(225, 29, 72, 0.45)'
    : '0 4px 12px rgba(0, 0, 0, 0.45)';
  const ilkAd = guvenliMetin(adSoyad.split(' ')[0] || 'Kurye');
  const durumEk = gpsKapali
    ? ' • GPS Kapalı'
    : kuryeDurumu === 'cevrimdisi'
    ? ' • Çevrimdışı'
    : kuryeDurumu === 'molada'
    ? ' • Molada'
    : kuryeDurumu === 'yolda'
    ? ' • Yolda'
    : '';
  const etiketBg = gpsKapali
    ? '#4c0519'
    : kuryeDurumu === 'cevrimdisi'
    ? '#111827'
    : kuryeDurumu === 'molada'
    ? '#451a03'
    : '#180A1F';

  return L.divIcon({
    className: 'afyon-kurye-marker',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);pointer-events:auto;">
        <div style="background:${etiketBg};color:#fff;border:1.5px solid ${renk};border-radius:8px;padding:2px 7px;font-size:11px;font-weight:800;white-space:nowrap;box-shadow:${halka};margin-bottom:4px;">
          ${ilkAd}${durumEk}
        </div>
        <div style="width:16px;height:16px;border-radius:9999px;background:${renk};border:2.5px solid #fff;box-shadow:${halka};"></div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export const KuryeCanliHaritasi: React.FC<KuryeCanliHaritasiProps> = ({
  kuryeler,
  konumlar,
  aktifSiparisler = [],
  bitmisSiparisAnahtarlari,
  simdiMs,
  odakKuryeId,
  onOdakSec,
}) => {
  const yedekKonumSiparisKodu = useCallback(
    (konum?: IslenmisKuryeKonumu): string | undefined => {
      if (!konum || konum.tamamlandiMi || !konum.siparisId) return undefined;
      const temiz = siparisAnahtariTemizle(konum.siparisId);
      if (temiz && bitmisSiparisAnahtarlari?.has(temiz)) return undefined;
      return konum.siparisId;
    },
    [bitmisSiparisAnahtarlari]
  );
  const haritaKapsayiciRef = useRef<HTMLDivElement | null>(null);
  const haritaRef = useRef<L.Map | null>(null);
  const katmanRef = useRef<L.TileLayer | null>(null);
  const isaretcilerRef = useRef<Map<string, L.Marker>>(new Map());
  const ilkOdakYapildiRef = useRef(false);
  const [haritaKatmani, setHaritaKatmani] = useState<'sokak' | 'uydu'>('sokak');
  const [tamEkranMi, setTamEkranMi] = useState(false);
  const [durumBilgisi, setDurumBilgisi] = useState<string | null>(null);

  const mesajGoster = useCallback((metin: string) => {
    setDurumBilgisi(metin);
  }, []);

  useEffect(() => {
    if (!durumBilgisi) return;
    const zamanlayici = setTimeout(() => setDurumBilgisi(null), 4000);
    return () => clearTimeout(zamanlayici);
  }, [durumBilgisi]);

  const guvenliDisHaritaAc = useCallback(
    async (enlem: number, boylam: number, kuryeId?: string) => {
      if (kuryeId) onOdakSec(kuryeId);
      const sonuc = hariciHaritaAc(enlem, boylam);
      if (sonuc === 'uygulama_ici_yedek') {
        const kopyalandi = await koordinatPanoyaKopyala(enlem, boylam);
        setTamEkranMi(true);
        mesajGoster(
          kopyalandi
            ? `Koordinat panoya kopyalandı (${enlem.toFixed(5)}, ${boylam.toFixed(5)}). Tam ekran harita açıldı.`
            : `Uygulama içi tam ekran harita açıldı (${enlem.toFixed(5)}, ${boylam.toFixed(5)}).`
        );
      }
    },
    [mesajGoster, onOdakSec]
  );

  const birlesikListe = useMemo(() => {
    return kuryeler.map((kurye) => ({
      kurye,
      konum: kuryeIcinKonumBul(konumlar, kurye),
    }));
  }, [kuryeler, konumlar]);

  const ekstraKonumlar = useMemo(() => {
    return konumlar.filter(
      (konum) => !kuryeler.some((k) => kuryeIcinKonumBul([konum], k))
    );
  }, [kuryeler, konumlar]);

  const tumAktifNoktalar = useMemo(() => {
    const noktalar: Array<{
      id: string;
      ad: string;
      telefon: string;
      plaka?: string;
      durum?: KuryeDurumTipi;
      konum: IslenmisKuryeKonumu;
    }> = [];

    for (const satir of birlesikListe) {
      if (satir.konum) {
        noktalar.push({
          id: satir.kurye.id,
          ad: satir.kurye.ad_soyad,
          telefon: satir.kurye.telefon,
          plaka: satir.kurye.plaka || satir.konum.plaka,
          durum: satir.kurye.durum,
          konum: satir.konum,
        });
      }
    }
    for (const k of ekstraKonumlar) {
      noktalar.push({
        id: k.kuryeId,
        ad: k.kuryeAdi,
        telefon: k.kuryeTelefon,
        plaka: k.plaka,
        durum: k.durum,
        konum: k,
      });
    }
    return noktalar;
  }, [birlesikListe, ekstraKonumlar]);

  const uyariKuryeleri = useMemo(() => {
    const liste: Array<{ id: string; ad: string; mesaj: string; aktifPaketVarMi: boolean }> = [];
    for (const nokta of tumAktifNoktalar) {
      const gpsKapali = kuryeGpsKapaliMi(nokta.konum);
      const sinyal = sinyalDurumuHesapla(nokta.konum.zamanMs, simdiMs);
      const aktifSiparis = kuryeAktifSiparisiBul(
        { id: nokta.id, telefon: nokta.telefon, ad_soyad: nokta.ad },
        aktifSiparisler,
        nokta.konum
      );
      if (gpsKapali) {
        liste.push({
          id: nokta.id,
          ad: nokta.ad,
          mesaj: kuryeGpsUyariMetni(nokta.konum),
          aktifPaketVarMi: Boolean(aktifSiparis),
        });
      } else if (aktifSiparis && sinyal === 'yok') {
        liste.push({
          id: nokta.id,
          ad: nokta.ad,
          mesaj: 'Aktif paket var, sinyal kesildi',
          aktifPaketVarMi: true,
        });
      }
    }
    return liste;
  }, [tumAktifNoktalar, aktifSiparisler, simdiMs]);

  useEffect(() => {
    if (!haritaKapsayiciRef.current || haritaRef.current) return;

    const harita = L.map(haritaKapsayiciRef.current, {
      center: AFYON_MERKEZ_KONUM,
      zoom: 13,
      zoomControl: true,
    });

    const sokakKatmani = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(harita);

    katmanRef.current = sokakKatmani;
    haritaRef.current = harita;
    setTimeout(() => harita.invalidateSize(), 120);

    return () => {
      isaretcilerRef.current.clear();
      katmanRef.current = null;
      harita.remove();
      haritaRef.current = null;
    };
  }, []);

  useEffect(() => {
    const harita = haritaRef.current;
    if (!harita) return;
    if (katmanRef.current) {
      harita.removeLayer(katmanRef.current);
      katmanRef.current = null;
    }
    const yeniUrl =
      haritaKatmani === 'uydu'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    const yeniKatman = L.tileLayer(yeniUrl, {
      maxZoom: 19,
      attribution: haritaKatmani === 'uydu' ? '&copy; Esri Satellite' : '&copy; OpenStreetMap',
    }).addTo(harita);
    katmanRef.current = yeniKatman;
  }, [haritaKatmani]);

  useEffect(() => {
    const harita = haritaRef.current;
    if (!harita) return;
    const t = setTimeout(() => harita.invalidateSize(), 150);
    return () => clearTimeout(t);
  }, [tamEkranMi]);

  useEffect(() => {
    const harita = haritaRef.current;
    if (!harita) return;

    const mevcutAnahtarlar = new Set<string>();

    for (const nokta of tumAktifNoktalar) {
      mevcutAnahtarlar.add(nokta.id);
      const sinyal = sinyalDurumuHesapla(nokta.konum.zamanMs, simdiMs);
      const aktifSiparis = kuryeAktifSiparisiBul(
        { id: nokta.id, telefon: nokta.telefon, ad_soyad: nokta.ad },
        aktifSiparisler,
        nokta.konum
      );
      const etkinDurum = gercekKuryeDurumuHesapla({
        kuryeDurum: nokta.durum,
        konum: nokta.konum,
        sinyal,
        aktifSiparisVarMi: Boolean(aktifSiparis),
      });
      const durumMetin = kuryeGorunumEtiketi(etkinDurum);
      const durumRenk =
        etkinDurum === 'cevrimdisi'
          ? '#6b7280'
          : etkinDurum === 'molada'
          ? '#d97706'
          : etkinDurum === 'yolda'
          ? '#0284c7'
          : '#059669';
      const gpsKapali = kuryeGpsKapaliMi(nokta.konum);
      const paketSinyalAlarmi = Boolean(aktifSiparis) && !gpsKapali && sinyal !== 'canli';
      const siparisOzeti = aktifSiparisOzetiCikar(aktifSiparis, yedekKonumSiparisKodu(nokta.konum));
      const secili = odakKuryeId === nokta.id;
      const latLng: [number, number] = [nokta.konum.enlem, nokta.konum.boylam];
      const uyariHtml = gpsKapali
        ? `<div style="margin:5px 0;padding:5px 8px;border-radius:7px;background:#ffe4e6;border:1px solid #fb7185;color:#9f1239;font-size:11px;font-weight:800;">⚠️ ${guvenliMetin(kuryeGpsUyariMetni(nokta.konum))}${aktifSiparis ? ' (Aktif paket var!)' : ''}</div>`
        : paketSinyalAlarmi
        ? `<div style="margin:5px 0;padding:5px 8px;border-radius:7px;background:#ffe4e6;border:1px solid #fb7185;color:#9f1239;font-size:11px;font-weight:800;">⚠️ Aktif paket taşıyor, ${sinyal === 'yok' ? 'sinyal kesildi!' : 'sinyal gecikiyor.'}</div>`
        : '';
      const siparisHtml = siparisOzeti
        ? `
          <div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:#f0f9ff;border:1px solid #bae6fd;color:#0c4a6e;">
            <div style="font-weight:800;font-size:11px;margin-bottom:2px;">📦 Paket: #${guvenliMetin(siparisOzeti.kod)}${siparisOzeti.tutar > 0 ? ` (${siparisOzeti.tutar} ₺)` : ''}</div>
            ${siparisOzeti.mutfakAdi ? `<div style="font-size:11px;">Mutfak: <strong>${guvenliMetin(siparisOzeti.mutfakAdi)}</strong></div>` : ''}
            ${siparisOzeti.musteriAdi ? `<div style="font-size:11px;">Müşteri: <strong>${guvenliMetin(siparisOzeti.musteriAdi)}</strong></div>` : ''}
            ${siparisOzeti.musteriTelefon ? `<div style="font-size:11px;">Müşteri Tel: ${guvenliMetin(siparisOzeti.musteriTelefon)}</div>` : ''}
            ${siparisOzeti.adres ? `<div style="font-size:11px;color:#0369a1;">Adres: ${guvenliMetin(siparisOzeti.adres)}</div>` : ''}
          </div>
        `
        : '';
      const popupIcerigi = `
        <div style="min-width:210px;max-width:260px;font-family:sans-serif;font-size:12px;color:#111827;line-height:1.45;">
          <div style="font-weight:800;font-size:13px;margin-bottom:3px;">${guvenliMetin(nokta.ad)}</div>
          ${uyariHtml}
          <div>Durum: <strong style="color:${gpsKapali && !aktifSiparis ? '#e11d48' : durumRenk};">${guvenliMetin(gpsKapali && !aktifSiparis ? 'GPS Kapalı (Bekleniyor)' : durumMetin)}</strong></div>
          ${nokta.plaka ? `<div>Plaka: <strong>${guvenliMetin(nokta.plaka)}</strong></div>` : ''}
          ${nokta.telefon ? `<div>Tel: ${guvenliMetin(nokta.telefon)}</div>` : ''}
          ${nokta.konum.hizKmh !== undefined ? `<div>Hız: <strong>${nokta.konum.hizKmh} km/s</strong></div>` : ''}
          ${nokta.konum.bataryaYuzde !== undefined ? `<div>Pil: <strong>%${nokta.konum.bataryaYuzde}</strong></div>` : ''}
          ${siparisHtml}
          <div style="color:#4b5563;margin-top:4px;">Son sinyal: ${guvenliMetin(goreliZamanFormatla(nokta.konum.zamanMs, simdiMs))} (${guvenliMetin(saatFormatla(nokta.konum.zamanMs))})</div>
          <div style="display:flex;align-items:center;gap:10px;margin-top:7px;flex-wrap:wrap;">
            <a href="${googleHaritalarLinki(nokta.konum.enlem, nokta.konum.boylam)}" target="_blank" rel="noopener noreferrer" data-harita-enlem="${nokta.konum.enlem}" data-harita-boylam="${nokta.konum.boylam}" data-harita-kurye="${guvenliMetin(nokta.id)}" style="color:#7e22ce;font-weight:700;text-decoration:underline;cursor:pointer;">Google Haritalar'da Aç</a>
            <button type="button" data-tam-ekran-kurye="${guvenliMetin(nokta.id)}" style="background:#f3e8ff;color:#581c87;border:1px solid #d8b4fe;border-radius:6px;padding:2px 7px;font-size:11px;font-weight:700;cursor:pointer;">Tam Ekran</button>
          </div>
        </div>
      `;

      const mevcutIsaretci = isaretcilerRef.current.get(nokta.id);
      const ikon = markerIkonuOlustur(nokta.ad, sinyal, etkinDurum, secili, gpsKapali);

      if (mevcutIsaretci) {
        mevcutIsaretci.setLatLng(latLng);
        mevcutIsaretci.setIcon(ikon);
        mevcutIsaretci.setPopupContent(popupIcerigi);
      } else {
        const yeniIsaretci = L.marker(latLng, { icon: ikon })
          .addTo(harita)
          .bindPopup(popupIcerigi);
        yeniIsaretci.on('click', () => onOdakSec(nokta.id));
        isaretcilerRef.current.set(nokta.id, yeniIsaretci);
      }
    }

    for (const [id, isaretci] of [...isaretcilerRef.current.entries()]) {
      if (!mevcutAnahtarlar.has(id)) {
        isaretci.remove();
        isaretcilerRef.current.delete(id);
      }
    }

    if (!ilkOdakYapildiRef.current && tumAktifNoktalar.length > 0 && !odakKuryeId) {
      ilkOdakYapildiRef.current = true;
      const sinirlar = L.latLngBounds(
        tumAktifNoktalar.map((n) => [n.konum.enlem, n.konum.boylam] as [number, number])
      );
      harita.fitBounds(sinirlar, { padding: [48, 48], maxZoom: 15 });
    }
  }, [tumAktifNoktalar, aktifSiparisler, simdiMs, odakKuryeId, onOdakSec, yedekKonumSiparisKodu]);

  useEffect(() => {
    const harita = haritaRef.current;
    if (!harita || !odakKuryeId) return;
    const hedef = tumAktifNoktalar.find((n) => n.id === odakKuryeId);
    if (!hedef) return;
    harita.setView([hedef.konum.enlem, hedef.konum.boylam], Math.max(harita.getZoom(), 15), {
      animate: true,
    });
    isaretcilerRef.current.get(odakKuryeId)?.openPopup();
  }, [odakKuryeId, tumAktifNoktalar]);

  const tumunuSigdir = () => {
    const harita = haritaRef.current;
    if (!harita) return;
    onOdakSec(null);
    if (tumAktifNoktalar.length === 0) {
      harita.setView(AFYON_MERKEZ_KONUM, 13, { animate: true });
      return;
    }
    const sinirlar = L.latLngBounds(
      tumAktifNoktalar.map((n) => [n.konum.enlem, n.konum.boylam] as [number, number])
    );
    harita.fitBounds(sinirlar, { padding: [48, 48], maxZoom: 15 });
  };

  const haritaTiklamaYonet = async (e: React.MouseEvent<HTMLDivElement>) => {
    const hedef = e.target as HTMLElement | null;
    if (!hedef) return;
    const tamEkranButon = hedef.closest('[data-tam-ekran-kurye]') as HTMLElement | null;
    if (tamEkranButon) {
      e.preventDefault();
      const kId = tamEkranButon.getAttribute('data-tam-ekran-kurye');
      if (kId) onOdakSec(kId);
      setTamEkranMi((onceki) => !onceki);
      return;
    }
    const haritaBaglanti = hedef.closest('[data-harita-enlem]') as HTMLElement | null;
    if (haritaBaglanti && androidUygulamaIcindeMi()) {
      e.preventDefault();
      const enlem = Number(haritaBaglanti.getAttribute('data-harita-enlem'));
      const boylam = Number(haritaBaglanti.getAttribute('data-harita-boylam'));
      const kuryeId = haritaBaglanti.getAttribute('data-harita-kurye') || undefined;
      if (Number.isFinite(enlem) && Number.isFinite(boylam)) {
        await guvenliDisHaritaAc(enlem, boylam, kuryeId);
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div
        className={
          tamEkranMi
            ? 'fixed inset-0 z-50 bg-[#1A0A1D] flex flex-col'
            : 'lg:col-span-2 bg-[#1A0A1D] border border-[#3E1646] rounded-2xl overflow-hidden flex flex-col'
        }
      >
        <div className="px-4 py-3 border-b border-[#3E1646] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 font-bold text-white">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span>Afyon Canlı Kurye Haritası</span>
            <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 text-[10px]">
              {tumAktifNoktalar.length} Konumlu
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setHaritaKatmani((onceki) => (onceki === 'sokak' ? 'uydu' : 'sokak'))}
              className={`px-3 py-1.5 rounded-lg border font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                haritaKatmani === 'uydu'
                  ? 'bg-amber-500 text-gray-950 border-amber-400'
                  : 'bg-purple-950 hover:bg-purple-900 border-purple-700 text-purple-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{haritaKatmani === 'uydu' ? 'Sokak Görünümü' : 'Uydu Görünümü'}</span>
            </button>
            <button
              type="button"
              onClick={tumunuSigdir}
              className="px-3 py-1.5 rounded-lg bg-purple-950 hover:bg-purple-900 border border-purple-700 text-amber-300 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>Tümünü Göster</span>
            </button>
            <button
              type="button"
              onClick={() => setTamEkranMi((onceki) => !onceki)}
              className="px-3 py-1.5 rounded-lg bg-purple-950 hover:bg-purple-900 border border-purple-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              {tamEkranMi ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{tamEkranMi ? 'Küçült' : 'Tam Ekran'}</span>
            </button>
          </div>
        </div>

        {uyariKuryeleri.length > 0 && (
          <div className="px-4 py-2 bg-rose-950/90 border-b border-rose-500/60 flex flex-wrap items-center gap-2 text-[11px] shrink-0">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-rose-200">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
              <span>Konum / Sinyal Uyarısı:</span>
            </span>
            {uyariKuryeleri.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onOdakSec(u.id)}
                className="px-2 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer transition-colors"
                title={u.mesaj}
              >
                {u.ad} ({u.aktifPaketVarMi ? 'Paket var • ' : ''}{u.mesaj})
              </button>
            ))}
          </div>
        )}

        <div
          onClick={haritaTiklamaYonet}
          className={`relative w-full bg-[#120614] ${tamEkranMi ? 'flex-1 min-h-0' : 'h-[460px]'}`}
        >
          <div ref={haritaKapsayiciRef} className="w-full h-full z-0" />
          {durumBilgisi && (
            <div className="pointer-events-none absolute inset-x-4 top-3 z-[450] flex justify-center">
              <div className="px-3.5 py-2 rounded-xl bg-[#180A1F]/95 border border-emerald-500/60 text-xs font-semibold text-emerald-200 shadow-xl">
                {durumBilgisi}
              </div>
            </div>
          )}
          {tumAktifNoktalar.length === 0 && (
            <div className="pointer-events-none absolute inset-x-4 bottom-4 z-[400] p-3 rounded-xl bg-[#180A1F]/95 border border-amber-500/40 text-xs text-amber-200 text-center">
              Henüz aktif GPS konumu gönderen kurye yok. Kurye uygulaması konum gönderdiğinde haritada canlı görünür.
            </div>
          )}
        </div>
      </div>

      <div className="bg-[#1A0A1D] border border-[#3E1646] rounded-2xl p-4 space-y-3 max-h-[520px] overflow-y-auto">
        <div className="text-xs font-extrabold text-white border-b border-[#3E1646] pb-2 flex items-center justify-between">
          <span>Kurye Konum Listesi</span>
          <span className="text-[11px] text-purple-300 font-semibold">{kuryeler.length + ekstraKonumlar.length} Kayıt</span>
        </div>

        {birlesikListe.map(({ kurye, konum }) => {
          const sinyal = konum ? sinyalDurumuHesapla(konum.zamanMs, simdiMs) : 'yok';
          const gpsKapali = kuryeGpsKapaliMi(konum);
          const aktifSiparis = kuryeAktifSiparisiBul(kurye, aktifSiparisler, konum);
          const paketSinyalAlarmi = Boolean(aktifSiparis) && !gpsKapali && sinyal !== 'canli';
          const etkinDurum = gercekKuryeDurumuHesapla({
            kuryeDurum: kurye.durum,
            konum,
            sinyal,
            aktifSiparisVarMi: Boolean(aktifSiparis),
          });
          const siparisOzeti = aktifSiparisOzetiCikar(aktifSiparis, yedekKonumSiparisKodu(konum));
          const secili = odakKuryeId === kurye.id;
          return (
            <div
              key={kurye.id}
              onClick={() => konum && onOdakSec(kurye.id)}
              className={`p-3 rounded-xl border space-y-2 text-xs transition-colors ${
                konum ? 'cursor-pointer' : 'opacity-80'
              } ${
                secili
                  ? 'bg-[#2A1030] border-amber-500'
                  : gpsKapali || paketSinyalAlarmi
                  ? 'bg-[#260910] border-rose-500/80 hover:border-rose-400'
                  : etkinDurum === 'molada'
                  ? 'bg-[#1D120A] border-amber-700/70 hover:border-amber-500'
                  : etkinDurum === 'cevrimdisi'
                  ? 'bg-[#110C13] border-gray-800 hover:border-gray-700'
                  : 'bg-[#130713] border-purple-950 hover:border-purple-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">{kurye.ad_soyad}</div>
                  <div className="text-[11px] text-gray-400 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-amber-400" />
                    <span>{kurye.telefon}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  {(!gpsKapali || aktifSiparis) && (
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${durumRozetSinifi(etkinDurum)}`}>
                      {kuryeGorunumEtiketi(etkinDurum)}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      gpsKapali
                        ? 'bg-rose-600 text-white border-rose-400 animate-pulse'
                        : sinyal === 'canli'
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800'
                        : sinyal === 'eski'
                        ? 'bg-amber-950/60 text-amber-300 border-amber-800'
                        : 'bg-rose-950/60 text-rose-300 border-rose-800'
                    }`}
                  >
                    {gpsKapali ? 'GPS Kapalı' : sinyal === 'canli' ? 'Canlı' : sinyal === 'eski' ? 'Eski' : 'Sinyal Yok'}
                  </span>
                </div>
              </div>

              {(gpsKapali || paketSinyalAlarmi) && (
                <div className="px-2 py-1 rounded-lg bg-rose-950/90 border border-rose-500/60 text-[10px] font-bold text-rose-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
                  <span>
                    {gpsKapali
                      ? kuryeGpsUyariMetni(konum)
                      : sinyal === 'yok'
                      ? 'Aktif paket var, sinyal kesildi!'
                      : 'Aktif paket var, sinyal gecikiyor.'}
                  </span>
                </div>
              )}

              {siparisOzeti && (
                <div className="p-2 rounded-lg bg-sky-950/50 border border-sky-500/40 text-[11px] space-y-0.5 text-sky-100">
                  <div className="flex items-center justify-between gap-2 font-bold text-sky-300">
                    <span className="font-mono truncate">Paket #{siparisOzeti.kod}</span>
                    {siparisOzeti.tutar > 0 && (
                      <span className="text-amber-300 shrink-0">{siparisOzeti.tutar} ₺</span>
                    )}
                  </div>
                  {siparisOzeti.mutfakAdi && (
                    <div className="text-[10px] text-purple-200 truncate">
                      Mutfak: {siparisOzeti.mutfakAdi}
                    </div>
                  )}
                  {siparisOzeti.musteriAdi && (
                    <div className="text-[10px] text-white truncate">
                      Müşteri: {siparisOzeti.musteriAdi}
                      {siparisOzeti.musteriTelefon ? ` (${siparisOzeti.musteriTelefon})` : ''}
                    </div>
                  )}
                  {siparisOzeti.adres && (
                    <div className="text-[10px] text-sky-200/90 line-clamp-2">
                      {siparisOzeti.adres}
                    </div>
                  )}
                </div>
              )}

              {konum ? (
                <div className="space-y-1.5 text-[11px] text-gray-300 tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-amber-200 inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-400" />
                      {konum.enlem.toFixed(5)}, {konum.boylam.toFixed(5)}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          const kopyalandi = await koordinatPanoyaKopyala(konum.enlem, konum.boylam);
                          mesajGoster(
                            kopyalandi
                              ? `${kurye.ad_soyad} koordinatı kopyalandı.`
                              : 'Koordinat kopyalanamadı.'
                          );
                        }}
                        className="text-purple-300 hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                        title="Koordinatı Kopyala"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <a
                        href={googleHaritalarLinki(konum.enlem, konum.boylam)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (androidUygulamaIcindeMi()) {
                            e.preventDefault();
                            void guvenliDisHaritaAc(konum.enlem, konum.boylam, kurye.id);
                          }
                        }}
                        className="text-amber-300 hover:underline inline-flex items-center gap-0.5 shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Aç</span>
                      </a>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-gray-400">
                    <span>{goreliZamanFormatla(konum.zamanMs, simdiMs)} ({saatFormatla(konum.zamanMs)})</span>
                    {konum.hizKmh !== undefined && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-300">
                        <Gauge className="w-3 h-3" /> {konum.hizKmh} km/s
                      </span>
                    )}
                    {konum.bataryaYuzde !== undefined && (
                      <span className="inline-flex items-center gap-0.5 text-amber-300">
                        <Battery className="w-3 h-3" /> %{konum.bataryaYuzde}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-gray-500">GPS verisi bekleniyor.</div>
              )}
            </div>
          );
        })}

        {ekstraKonumlar.map((konum) => {
          const sinyal = sinyalDurumuHesapla(konum.zamanMs, simdiMs);
          const gpsKapali = kuryeGpsKapaliMi(konum);
          const aktifSiparis = kuryeAktifSiparisiBul(
            { id: konum.kuryeId, telefon: konum.kuryeTelefon, ad_soyad: konum.kuryeAdi },
            aktifSiparisler,
            konum
          );
          const paketSinyalAlarmi = Boolean(aktifSiparis) && !gpsKapali && sinyal !== 'canli';
          const etkinDurum = gercekKuryeDurumuHesapla({
            kuryeDurum: konum.durum,
            konum,
            sinyal,
            aktifSiparisVarMi: Boolean(aktifSiparis),
          });
          const siparisOzeti = aktifSiparisOzetiCikar(aktifSiparis, yedekKonumSiparisKodu(konum));
          return (
            <div
              key={konum.kayitId}
              onClick={() => onOdakSec(konum.kuryeId)}
              className={`p-3 rounded-xl border cursor-pointer space-y-1.5 text-xs ${
                gpsKapali || paketSinyalAlarmi
                  ? 'bg-[#260910] border-rose-500/80 hover:border-rose-400'
                  : etkinDurum === 'molada'
                  ? 'bg-[#1D120A] border-amber-700/70 hover:border-amber-500'
                  : etkinDurum === 'cevrimdisi'
                  ? 'bg-[#110C13] border-gray-800 hover:border-gray-700'
                  : 'bg-[#130713] border-purple-900 hover:border-amber-500/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-white truncate">{konum.kuryeAdi}</strong>
                <div className="flex items-center gap-1 shrink-0">
                  {(!gpsKapali || aktifSiparis) && (
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${durumRozetSinifi(etkinDurum)}`}>
                      {kuryeGorunumEtiketi(etkinDurum)}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      gpsKapali
                        ? 'bg-rose-600 text-white border-rose-400 animate-pulse'
                        : sinyal === 'canli'
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800'
                        : sinyal === 'eski'
                        ? 'bg-amber-950/60 text-amber-300 border-amber-800'
                        : 'bg-rose-950/60 text-rose-300 border-rose-800'
                    }`}
                  >
                    {gpsKapali ? 'GPS Kapalı' : sinyal === 'canli' ? 'Canlı' : sinyal === 'eski' ? 'Eski' : 'Sinyal Yok'}
                  </span>
                </div>
              </div>
              {(gpsKapali || paketSinyalAlarmi) && (
                <div className="px-2 py-1 rounded-lg bg-rose-950/90 border border-rose-500/60 text-[10px] font-bold text-rose-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
                  <span>
                    {gpsKapali
                      ? kuryeGpsUyariMetni(konum)
                      : sinyal === 'yok'
                      ? 'Aktif paket var, sinyal kesildi!'
                      : 'Aktif paket var, sinyal gecikiyor.'}
                  </span>
                </div>
              )}
              {siparisOzeti && (
                <div className="p-2 rounded-lg bg-sky-950/50 border border-sky-500/40 text-[11px] space-y-0.5 text-sky-100">
                  <div className="flex items-center justify-between gap-2 font-bold text-sky-300">
                    <span className="font-mono truncate">Paket #{siparisOzeti.kod}</span>
                    {siparisOzeti.tutar > 0 && (
                      <span className="text-amber-300 shrink-0">{siparisOzeti.tutar} ₺</span>
                    )}
                  </div>
                  {siparisOzeti.mutfakAdi && (
                    <div className="text-[10px] text-purple-200 truncate">
                      Mutfak: {siparisOzeti.mutfakAdi}
                    </div>
                  )}
                  {siparisOzeti.musteriAdi && (
                    <div className="text-[10px] text-white truncate">
                      Müşteri: {siparisOzeti.musteriAdi}
                    </div>
                  )}
                  {siparisOzeti.adres && (
                    <div className="text-[10px] text-sky-200/90 line-clamp-2">
                      {siparisOzeti.adres}
                    </div>
                  )}
                </div>
              )}
              <div className="text-[11px] text-amber-200 font-mono">
                {konum.enlem.toFixed(5)}, {konum.boylam.toFixed(5)}
              </div>
              <div className="text-[10px] text-gray-400">
                {goreliZamanFormatla(konum.zamanMs, simdiMs)} ({saatFormatla(konum.zamanMs)})
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
