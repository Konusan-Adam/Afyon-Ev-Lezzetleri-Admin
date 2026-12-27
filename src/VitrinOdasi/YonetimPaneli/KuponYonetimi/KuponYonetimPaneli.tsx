import React, { useState, useEffect } from 'react';
import {
  Ticket,
  Tag,
  RefreshCw,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  Power,
  AlertCircle,
  Inbox,
} from 'lucide-react';
import { useMutfakKuponlari } from '@/src/MalzemeCekmeceleri/MutfakKuponlari/useMutfakKuponlari';
import { type MutfakKuponFiltreTipi } from '@/src/MalzemeCekmeceleri/MutfakKuponlari/mutfakKuponTipleri';
import { MutfakKuponKarti } from './MutfakKuponKarti';
import { KuponAyarKarti } from '../ReklamYonetimi/KuponAyarKarti';

interface KuponYonetimPaneliProps {
  onBekleyenSayisiDegisti?: (sayi: number) => void;
}

export const KuponYonetimPaneli: React.FC<KuponYonetimPaneliProps> = ({
  onBekleyenSayisiDegisti,
}) => {
  const [altSekme, setAltSekme] = useState<'mutfak_kuponlari' | 'genel_kupon'>('mutfak_kuponlari');
  const {
    kuponlar,
    filtrelenmisKuponlar,
    yukleniyor,
    hata,
    filtre,
    aramaMetni,
    guncellenenId,
    istatistikler,
    setFiltre,
    setAramaMetni,
    kuponlariYenile,
    durumGuncelle,
  } = useMutfakKuponlari();

  useEffect(() => {
    if (onBekleyenSayisiDegisti) {
      onBekleyenSayisiDegisti(istatistikler.bekleyen);
    }
  }, [istatistikler.bekleyen, onBekleyenSayisiDegisti]);

  const filtreler: { id: MutfakKuponFiltreTipi; etiket: string; sayi: number }[] = [
    { id: 'tum', etiket: 'Tümü', sayi: istatistikler.toplam },
    { id: 'beklemede', etiket: 'Onay Bekliyor', sayi: istatistikler.bekleyen },
    { id: 'onaylandi', etiket: 'Onaylandı', sayi: istatistikler.onayli },
    { id: 'reddedildi', etiket: 'Reddedildi', sayi: istatistikler.reddedilen },
  ];

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Üst Başlık ve Alt Sekme Geçişi */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[#34113B]">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/20 to-purple-600/20 border border-amber-500/30 text-amber-300 shadow-md">
            <Ticket className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2 flex-wrap">
              <span>Kupon & İndirim Kampanyası Yönetimi</span>
              {istatistikler.bekleyen > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-purple-950 font-black text-[11px] animate-pulse">
                  {istatistikler.bekleyen} Onay Bekliyor
                </span>
              )}
            </h2>
            <p className="text-xs text-purple-300">
              Mutfakların oluşturduğu indirim kuponlarını onaylayın, durdurun veya genel vitrin kuponunu yönetin.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#180A1F] border border-[#3E1646] w-fit">
          <button
            type="button"
            onClick={() => setAltSekme('mutfak_kuponlari')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              altSekme === 'mutfak_kuponlari'
                ? 'bg-amber-500 text-purple-950 font-black shadow'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Mutfak Kuponları ({istatistikler.toplam})</span>
          </button>

          <button
            type="button"
            onClick={() => setAltSekme('genel_kupon')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              altSekme === 'genel_kupon'
                ? 'bg-amber-500 text-purple-950 font-black shadow'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Genel Vitrin Kuponu</span>
          </button>
        </div>
      </div>

      {altSekme === 'genel_kupon' ? (
        <KuponAyarKarti />
      ) : (
        <div className="space-y-4">
          {/* Özet Kartları */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#190A20] border border-[#3E1646]">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>Toplam Kupon</span>
                <Ticket className="w-4 h-4 text-gray-400" />
              </div>
              <div className="text-xl font-black text-white mt-1.5">{istatistikler.toplam}</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#190A20] border border-amber-500/30">
              <div className="flex items-center justify-between text-xs text-amber-300 font-bold">
                <span>Onay Bekliyor</span>
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-xl font-black text-amber-400 mt-1.5">
                {istatistikler.bekleyen}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#190A20] border border-emerald-500/30">
              <div className="flex items-center justify-between text-xs text-emerald-300 font-bold">
                <span>Onaylı</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-xl font-black text-emerald-400 mt-1.5">
                {istatistikler.onayli}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#190A20] border border-sky-500/30">
              <div className="flex items-center justify-between text-xs text-sky-300 font-bold">
                <span>Yayında (Aktif)</span>
                <Power className="w-4 h-4 text-sky-400" />
              </div>
              <div className="text-xl font-black text-sky-400 mt-1.5">
                {istatistikler.aktifYayinda}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#190A20] border border-rose-500/30 col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between text-xs text-rose-300 font-bold">
                <span>Reddedildi</span>
                <XCircle className="w-4 h-4 text-rose-400" />
              </div>
              <div className="text-xl font-black text-rose-400 mt-1.5">
                {istatistikler.reddedilen}
              </div>
            </div>
          </div>

          {/* Filtre + Arama + Yenile */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-2.5 rounded-2xl bg-[#15071B] border border-[#3E1646]">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              {filtreler.map((f) => {
                const secili = filtre === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFiltre(f.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                      secili
                        ? 'bg-amber-500 text-purple-950 font-black shadow'
                        : 'text-gray-400 hover:text-white hover:bg-purple-950/50'
                    }`}
                  >
                    <span>{f.etiket}</span>
                    <span
                      className={`text-[10px] px-1.5 rounded-full font-black ${
                        secili ? 'bg-purple-950/25 text-purple-950' : 'bg-purple-950 text-gray-400'
                      }`}
                    >
                      {f.sayi}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 md:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={aramaMetni}
                  onChange={(e) => setAramaMetni(e.target.value)}
                  placeholder="Mutfak, kupon kodu veya not ara..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#1F0A27] border border-[#3E1646] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="button"
                onClick={() => void kuponlariYenile()}
                disabled={yukleniyor}
                className="px-3.5 py-2 rounded-xl bg-[#200B29] hover:bg-[#2C0E38] border border-purple-800/50 text-gray-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${yukleniyor ? 'animate-spin' : ''}`} />
                <span>Yenile</span>
              </button>
            </div>
          </div>

          {hata && (
            <div className="p-3.5 rounded-2xl bg-rose-950/80 border border-rose-600/50 text-rose-200 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{hata}</span>
            </div>
          )}

          {yukleniyor && kuponlar.length === 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="p-5 rounded-2xl bg-[#190A20] border border-[#3E1646] animate-pulse space-y-3"
                >
                  <div className="h-4 bg-purple-900/40 rounded w-1/3" />
                  <div className="h-3 bg-purple-900/30 rounded w-1/2" />
                  <div className="h-8 bg-purple-900/20 rounded w-full" />
                </div>
              ))}
            </div>
          ) : filtrelenmisKuponlar.length === 0 ? (
            <div className="p-10 text-center rounded-3xl bg-[#15071B] border border-[#3E1646] flex flex-col items-center gap-3">
              <div className="p-4 rounded-full bg-purple-950/60 border border-purple-800/40 text-purple-400">
                <Inbox className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-white">
                {aramaMetni || filtre !== 'tum'
                  ? 'Filtreye Uygun Mutfak Kuponu Bulunamadı'
                  : 'Henüz Mutfak Kuponu Talebi Yok'}
              </h3>
              <p className="text-xs text-purple-300 max-w-md">
                Mutfaklar yeni indirim kuponu tanımladığında otomatik olarak bu ekrana düşecektir.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filtrelenmisKuponlar.map((kupon) => (
                <MutfakKuponKarti
                  key={kupon.id}
                  kupon={kupon}
                  guncelleniyor={guncellenenId === kupon.id}
                  onDurumGuncelle={durumGuncelle}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
