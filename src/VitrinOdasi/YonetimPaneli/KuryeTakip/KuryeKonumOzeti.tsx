import React from 'react';
import { AlertTriangle, Battery, ExternalLink, Gauge, MapPin, Navigation, Radio } from 'lucide-react';
import {
  androidUygulamaIcindeMi,
  gercekKuryeDurumuHesapla,
  googleHaritalarLinki,
  goreliZamanFormatla,
  hariciHaritaAc,
  type IslenmisKuryeKonumu,
  koordinatPanoyaKopyala,
  type KuryeDurumTipi,
  kuryeGorunumEtiketi,
  kuryeGpsKapaliMi,
  kuryeGpsUyariMetni,
  saatFormatla,
  sinyalDurumuHesapla,
} from '@/src/MalzemeCekmeceleri/Kurye/kuryeKonumYardimcisi';

interface KuryeKonumOzetiProps {
  konum?: IslenmisKuryeKonumu;
  kuryeDurumu?: KuryeDurumTipi;
  aktifSiparisVarMi?: boolean;
  aktifSiparisKodu?: string;
  simdiMs: number;
  onHaritadaAc: () => void;
}

function durumRozetSinifi(durum: KuryeDurumTipi): string {
  if (durum === 'molada') return 'bg-amber-950 text-amber-300 border-amber-600';
  if (durum === 'yolda') return 'bg-sky-950 text-sky-300 border-sky-700';
  if (durum === 'cevrimdisi') return 'bg-gray-900 text-gray-300 border-gray-700';
  return 'bg-emerald-950 text-emerald-300 border-emerald-700';
}

export const KuryeKonumOzeti: React.FC<KuryeKonumOzetiProps> = ({
  konum,
  kuryeDurumu,
  aktifSiparisVarMi = false,
  aktifSiparisKodu,
  simdiMs,
  onHaritadaAc,
}) => {
  const sinyal = konum ? sinyalDurumuHesapla(konum.zamanMs, simdiMs) : 'yok';
  const gpsKapali = kuryeGpsKapaliMi(konum);
  const paketSinyalAlarmi = aktifSiparisVarMi && !gpsKapali && sinyal !== 'canli';
  const etkinDurum = gercekKuryeDurumuHesapla({
    kuryeDurum: kuryeDurumu,
    konum,
    sinyal,
    aktifSiparisVarMi,
  });

  return (
    <div
      className={`border rounded-xl p-3 space-y-2 text-[11px] ${
        gpsKapali || paketSinyalAlarmi
          ? 'bg-[#260910] border-rose-500/70'
          : 'bg-[#130713] border-purple-900/70'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-purple-200 font-bold flex items-center gap-1.5">
          {gpsKapali || paketSinyalAlarmi ? (
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
          ) : (
            <Radio
              className={`w-3.5 h-3.5 ${
                etkinDurum === 'cevrimdisi'
                  ? 'text-gray-500'
                  : etkinDurum === 'molada'
                  ? 'text-amber-400'
                  : etkinDurum === 'yolda'
                  ? 'text-sky-400 animate-pulse'
                  : sinyal === 'canli'
                  ? 'text-emerald-400 animate-pulse'
                  : 'text-amber-400'
              }`}
            />
          )}
          <span>Anlık GPS Durumu</span>
        </span>
        <div className="flex items-center gap-1">
          {(!gpsKapali || aktifSiparisVarMi) && (
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${durumRozetSinifi(etkinDurum)}`}>
              {kuryeGorunumEtiketi(etkinDurum)}
            </span>
          )}
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
              gpsKapali
                ? 'bg-rose-600 text-white border-rose-400 animate-pulse'
                : sinyal === 'canli'
                ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                : sinyal === 'eski'
                ? 'bg-amber-950 text-amber-300 border-amber-700'
                : 'bg-rose-950/70 text-rose-300 border-rose-800/80'
            }`}
          >
            {gpsKapali
              ? 'GPS Kapalı'
              : sinyal === 'canli'
              ? 'Canlı Sinyal'
              : sinyal === 'eski'
              ? 'Sinyal Eskidi'
              : 'Sinyal Yok'}
          </span>
        </div>
      </div>

      {gpsKapali && (
        <div className="px-2.5 py-1.5 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-200 font-bold text-[10px] leading-snug">
          {kuryeGpsUyariMetni(konum)}
          {aktifSiparisVarMi ? ' — Elinde aktif paket var!' : ''}
        </div>
      )}

      {!gpsKapali && paketSinyalAlarmi && (
        <div className="px-2.5 py-1.5 rounded-lg bg-rose-950/80 border border-rose-500/50 text-rose-200 font-bold text-[10px] leading-snug">
          {sinyal === 'yok'
            ? 'Aktif paket taşıyan kuryenin sinyali kesildi!'
            : 'Aktif paket taşıyan kuryenin sinyali gecikiyor.'}
        </div>
      )}

      {konum ? (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-gray-300 tabular-nums">
            <span className="inline-flex items-center gap-1 text-amber-200 font-mono text-[10px]">
              <MapPin className="w-3 h-3 text-amber-400" />
              {konum.enlem.toFixed(5)}, {konum.boylam.toFixed(5)}
            </span>
            <span className="text-gray-400">
              {goreliZamanFormatla(konum.zamanMs, simdiMs)} • {saatFormatla(konum.zamanMs)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[10px] text-gray-300 tabular-nums">
            {konum.hizKmh !== undefined && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-950/80 border border-purple-800/60">
                <Gauge className="w-3 h-3 text-emerald-400" />
                {konum.hizKmh} km/s
              </span>
            )}
            {konum.bataryaYuzde !== undefined && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-950/80 border border-purple-800/60">
                <Battery className="w-3 h-3 text-amber-400" />
                %{konum.bataryaYuzde}
              </span>
            )}
            {aktifSiparisVarMi && (aktifSiparisKodu || konum.siparisId) && (
              <span className="px-2 py-0.5 rounded bg-sky-950/70 border border-sky-700/70 text-sky-200">
                Aktif Sipariş: {aktifSiparisKodu || konum.siparisId}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onHaritadaAc}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#7B258B] hover:bg-[#912EA3] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Navigation className="w-3 h-3" />
              <span>Konumu Canlı Haritada Aç</span>
            </button>
            <a
              href={googleHaritalarLinki(konum.enlem, konum.boylam)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={async (e) => {
                if (androidUygulamaIcindeMi()) {
                  e.preventDefault();
                  const sonuc = hariciHaritaAc(konum.enlem, konum.boylam);
                  if (sonuc === 'uygulama_ici_yedek') {
                    await koordinatPanoyaKopyala(konum.enlem, konum.boylam);
                    onHaritadaAc();
                  }
                }
              }}
              className="py-1.5 px-2.5 rounded-lg bg-purple-950/90 hover:bg-purple-900 border border-purple-700 text-amber-300 font-bold text-[11px] inline-flex items-center gap-1 shrink-0"
              title="Google Haritalar'da Aç"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Harita</span>
            </a>
          </div>
        </>
      ) : (
        <p className="text-[11px] text-gray-400 leading-relaxed">
          Kurye uygulamasından henüz canlı GPS verisi gelmedi. Kurye nöbete/göreve başladığında konum otomatik görünür.
        </p>
      )}
    </div>
  );
};
