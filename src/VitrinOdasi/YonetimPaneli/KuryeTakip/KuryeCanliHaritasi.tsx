import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Battery, Crosshair, ExternalLink, Gauge, MapPin, Phone, Radio } from 'lucide-react';
import {
  AFYON_MERKEZ_KONUM,
  gercekKuryeDurumuHesapla,
  googleHaritalarLinki,
  goreliZamanFormatla,
  type IslenmisKuryeKonumu,
  kuryeAktifSiparisiBul,
  type KuryeDurumTipi,
  kuryeGorunumEtiketi,
  kuryeIcinKonumBul,
  saatFormatla,
  sinyalDurumuHesapla,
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
  secili: boolean
): L.DivIcon {
  const renk =
    kuryeDurumu === 'cevrimdisi'
      ? '#6b7280'
      : kuryeDurumu === 'molada'
      ? '#f59e0b'
      : kuryeDurumu === 'yolda'
      ? '#38bdf8'
      : sinyal === 'canli'
      ? '#10b981'
      : '#f59e0b';
  const halka = secili ? '0 0 0 4px rgba(245, 158, 11, 0.55)' : '0 4px 12px rgba(0, 0, 0, 0.45)';
  const ilkAd = guvenliMetin(adSoyad.split(' ')[0] || 'Kurye');
  const durumEk =
    kuryeDurumu === 'cevrimdisi'
      ? ' • Çevrimdışı'
      : kuryeDurumu === 'molada'
      ? ' • Molada'
      : kuryeDurumu === 'yolda'
      ? ' • Yolda'
      : '';
  const etiketBg =
    kuryeDurumu === 'cevrimdisi' ? '#111827' : kuryeDurumu === 'molada' ? '#451a03' : '#180A1F';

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
  simdiMs,
  odakKuryeId,
  onOdakSec,
}) => {
  const haritaKapsayiciRef = useRef<HTMLDivElement | null>(null);
  const haritaRef = useRef<L.Map | null>(null);
  const isaretcilerRef = useRef<Map<string, L.Marker>>(new Map());
  const ilkOdakYapildiRef = useRef(false);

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

  useEffect(() => {
    if (!haritaKapsayiciRef.current || haritaRef.current) return;

    const harita = L.map(haritaKapsayiciRef.current, {
      center: AFYON_MERKEZ_KONUM,
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(harita);

    haritaRef.current = harita;
    setTimeout(() => harita.invalidateSize(), 120);

    return () => {
      isaretcilerRef.current.clear();
      harita.remove();
      haritaRef.current = null;
    };
  }, []);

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
      const aktifSiparisKod = aktifSiparis
        ? String(
            aktifSiparis.siparis_kodu ||
              aktifSiparis.siparisKodu ||
              aktifSiparis.talep_kodu ||
              aktifSiparis.id ||
              nokta.konum.siparisId ||
              ''
          )
        : '';
      const secili = odakKuryeId === nokta.id;
      const latLng: [number, number] = [nokta.konum.enlem, nokta.konum.boylam];
      const popupIcerigi = `
        <div style="min-width:190px;font-family:sans-serif;font-size:12px;color:#111827;line-height:1.45;">
          <div style="font-weight:800;font-size:13px;margin-bottom:3px;">${guvenliMetin(nokta.ad)}</div>
          <div>Durum: <strong style="color:${durumRenk};">${guvenliMetin(durumMetin)}</strong></div>
          ${nokta.plaka ? `<div>Plaka: <strong>${guvenliMetin(nokta.plaka)}</strong></div>` : ''}
          ${nokta.telefon ? `<div>Tel: ${guvenliMetin(nokta.telefon)}</div>` : ''}
          ${nokta.konum.hizKmh !== undefined ? `<div>Hız: <strong>${nokta.konum.hizKmh} km/s</strong></div>` : ''}
          ${nokta.konum.bataryaYuzde !== undefined ? `<div>Pil: <strong>%${nokta.konum.bataryaYuzde}</strong></div>` : ''}
          ${aktifSiparisKod ? `<div>Aktif Sipariş: <strong>${guvenliMetin(aktifSiparisKod)}</strong></div>` : ''}
          <div style="color:#4b5563;margin-top:4px;">Son sinyal: ${guvenliMetin(goreliZamanFormatla(nokta.konum.zamanMs, simdiMs))} (${guvenliMetin(saatFormatla(nokta.konum.zamanMs))})</div>
          <a href="${googleHaritalarLinki(nokta.konum.enlem, nokta.konum.boylam)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;color:#7e22ce;font-weight:700;text-decoration:underline;">Google Haritalar'da Aç</a>
        </div>
      `;

      const mevcutIsaretci = isaretcilerRef.current.get(nokta.id);
      const ikon = markerIkonuOlustur(nokta.ad, sinyal, etkinDurum, secili);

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
  }, [tumAktifNoktalar, aktifSiparisler, simdiMs, odakKuryeId, onOdakSec]);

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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 bg-[#1A0A1D] border border-[#3E1646] rounded-2xl overflow-hidden flex flex-col">
        <div className="px-4 py-3 border-b border-[#3E1646] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-white">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span>Afyon Canlı Kurye Haritası</span>
            <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 text-[10px]">
              {tumAktifNoktalar.length} Konumlu
            </span>
          </div>
          <button
            type="button"
            onClick={tumunuSigdir}
            className="px-3 py-1.5 rounded-lg bg-purple-950 hover:bg-purple-900 border border-purple-700 text-amber-300 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Tümünü Göster</span>
          </button>
        </div>

        <div className="relative w-full h-[460px] bg-[#120614]">
          <div ref={haritaKapsayiciRef} className="w-full h-full z-0" />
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
          const aktifSiparis = kuryeAktifSiparisiBul(kurye, aktifSiparisler, konum);
          const etkinDurum = gercekKuryeDurumuHesapla({
            kuryeDurum: kurye.durum,
            konum,
            sinyal,
            aktifSiparisVarMi: Boolean(aktifSiparis),
          });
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
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${durumRozetSinifi(etkinDurum)}`}>
                    {kuryeGorunumEtiketi(etkinDurum)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      sinyal === 'canli'
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800'
                        : sinyal === 'eski'
                        ? 'bg-amber-950/60 text-amber-300 border-amber-800'
                        : 'bg-rose-950/60 text-rose-300 border-rose-800'
                    }`}
                  >
                    {sinyal === 'canli' ? 'Canlı' : sinyal === 'eski' ? 'Eski' : 'Sinyal Yok'}
                  </span>
                </div>
              </div>

              {konum ? (
                <div className="space-y-1.5 text-[11px] text-gray-300 tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-amber-200 inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-400" />
                      {konum.enlem.toFixed(5)}, {konum.boylam.toFixed(5)}
                    </span>
                    <a
                      href={googleHaritalarLinki(konum.enlem, konum.boylam)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-amber-300 hover:underline inline-flex items-center gap-0.5 shrink-0"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Aç</span>
                    </a>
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
          const aktifSiparis = kuryeAktifSiparisiBul(
            { id: konum.kuryeId, telefon: konum.kuryeTelefon, ad_soyad: konum.kuryeAdi },
            aktifSiparisler,
            konum
          );
          const etkinDurum = gercekKuryeDurumuHesapla({
            kuryeDurum: konum.durum,
            konum,
            sinyal,
            aktifSiparisVarMi: Boolean(aktifSiparis),
          });
          return (
            <div
              key={konum.kayitId}
              onClick={() => onOdakSec(konum.kuryeId)}
              className={`p-3 rounded-xl border cursor-pointer space-y-1 text-xs ${
                etkinDurum === 'molada'
                  ? 'bg-[#1D120A] border-amber-700/70 hover:border-amber-500'
                  : etkinDurum === 'cevrimdisi'
                  ? 'bg-[#110C13] border-gray-800 hover:border-gray-700'
                  : 'bg-[#130713] border-purple-900 hover:border-amber-500/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-white truncate">{konum.kuryeAdi}</strong>
                <div className="flex items-center gap-1 shrink-0">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${durumRozetSinifi(etkinDurum)}`}>
                    {kuryeGorunumEtiketi(etkinDurum)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      sinyal === 'canli'
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800'
                        : sinyal === 'eski'
                        ? 'bg-amber-950/60 text-amber-300 border-amber-800'
                        : 'bg-rose-950/60 text-rose-300 border-rose-800'
                    }`}
                  >
                    {sinyal === 'canli' ? 'Canlı' : sinyal === 'eski' ? 'Eski' : 'Sinyal Yok'}
                  </span>
                </div>
              </div>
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
