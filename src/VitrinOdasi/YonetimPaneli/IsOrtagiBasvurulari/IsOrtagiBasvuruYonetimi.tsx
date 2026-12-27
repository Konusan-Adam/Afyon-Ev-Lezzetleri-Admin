import React, { useState, useEffect } from 'react';
import {
  ChefHat,
  Search,
  RefreshCw,
  Clock,
  PhoneCall,
  CheckCircle2,
  XCircle,
  Users,
  Inbox,
  AlertCircle,
  Palette,
} from 'lucide-react';
import { useIsOrtagiBasvurulari } from '@/src/MalzemeCekmeceleri/IsOrtagiBasvurulari/useIsOrtagiBasvurulari';
import {
  type IsOrtagiBasvurusu,
  type BasvuruFiltreTipi,
} from '@/src/MalzemeCekmeceleri/IsOrtagiBasvurulari/isOrtagiBasvuruTipleri';
import { BasvuruKarti } from './BasvuruKarti';
import { BasvuruDetayModali } from './BasvuruDetayModali';
import { BasvuruVitrinAnahtari } from './BasvuruVitrinAnahtari';
import { BasvuruAfisiAyarKarti } from './BasvuruAfisiAyarKarti';

interface IsOrtagiBasvuruYonetimiProps {
  onBekleyenSayisiDegisti?: (sayi: number) => void;
}

export const IsOrtagiBasvuruYonetimi: React.FC<IsOrtagiBasvuruYonetimiProps> = ({
  onBekleyenSayisiDegisti,
}) => {
  const {
    basvurular,
    filtrelenmisBasvurular,
    yukleniyor,
    hata,
    filtre,
    aramaMetni,
    guncelleniyorKodu,
    istatistikler,
    setFiltre,
    setAramaMetni,
    basvurulariYenile,
    durumGuncelle,
  } = useIsOrtagiBasvurulari();

  const [seciliBasvuru, setSeciliBasvuru] = useState<IsOrtagiBasvurusu | null>(null);
  const [altSekme, setAltSekme] = useState<'basvurular' | 'afis_ayarlari'>('basvurular');

  useEffect(() => {
    if (onBekleyenSayisiDegisti) {
      onBekleyenSayisiDegisti(istatistikler.bekleyen);
    }
  }, [istatistikler.bekleyen, onBekleyenSayisiDegisti]);

  const filtreSecenekleri: { id: BasvuruFiltreTipi; etiket: string; sayi: number }[] = [
    { id: 'tum', etiket: 'Tümü', sayi: istatistikler.toplam },
    { id: 'bekliyor', etiket: 'Bekliyor', sayi: istatistikler.bekleyen },
    { id: 'iletisime_gecildi', etiket: 'İletişime Geçildi', sayi: istatistikler.iletisimeGecildi },
    { id: 'onaylandi', etiket: 'Onaylandı', sayi: istatistikler.onaylandi },
    { id: 'reddedildi', etiket: 'Reddedildi', sayi: istatistikler.reddedildi },
  ];

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Tepe Başlık ve Yenile */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#34113B]">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/20 to-purple-600/20 border border-amber-500/30 text-amber-300 shadow-md">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <span>Mutfak & İş Ortağı Başvuru Yönetimi</span>
              {istatistikler.bekleyen > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-purple-950 font-black text-[11px] animate-pulse">
                  {istatistikler.bekleyen} Yeni
                </span>
              )}
            </h1>
            <p className="text-xs text-purple-300">
              Başvuruları en yeni en üstte listeleyin, tek tıkla arayın veya WhatsApp mesajı başlatın, durumları ve patron notlarını canlı yönetin.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#180A1F] border border-[#3E1646]">
            <button
              type="button"
              onClick={() => setAltSekme('basvurular')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                altSekme === 'basvurular'
                  ? 'bg-amber-500 text-purple-950 font-black shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Gelen Başvurular</span>
            </button>
            <button
              type="button"
              onClick={() => setAltSekme('afis_ayarlari')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                altSekme === 'afis_ayarlari'
                  ? 'bg-amber-500 text-purple-950 font-black shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Başvuru Afişi & Ayarları</span>
            </button>
          </div>

          {altSekme === 'basvurular' && (
            <button
              type="button"
              onClick={() => void basvurulariYenile()}
              disabled={yukleniyor}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#200B29] hover:bg-[#2C0E38] border border-purple-800/50 text-gray-200 text-xs font-bold transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-amber-400 ${yukleniyor ? 'animate-spin' : ''}`}
              />
              <span>{yukleniyor ? 'Yenileniyor...' : 'Yenile'}</span>
            </button>
          )}
        </div>
      </div>

      {altSekme === 'afis_ayarlari' ? (
        <BasvuruAfisiAyarKarti />
      ) : (
        <>
          {/* Ana Vitrin Görünürlük Anahtarı (Açık / Kapalı) */}
          <BasvuruVitrinAnahtari onAyarlariAc={() => setAltSekme('afis_ayarlari')} />

      {/* İstatistik Özet Kartları */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-2xl bg-[#190A20] border border-[#3E1646] flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs">
            <span>Toplam Başvuru</span>
            <Users className="w-4 h-4 text-gray-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-white mt-2">
            {istatistikler.toplam}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#190A20] border border-amber-500/30 flex flex-col justify-between">
          <div className="flex items-center justify-between text-amber-300 text-xs font-bold">
            <span>Bekleyen</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-400 mt-2">
            {istatistikler.bekleyen}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#190A20] border border-sky-500/30 flex flex-col justify-between">
          <div className="flex items-center justify-between text-sky-300 text-xs font-bold">
            <span>İletişime Geçildi</span>
            <PhoneCall className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-sky-400 mt-2">
            {istatistikler.iletisimeGecildi}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#190A20] border border-emerald-500/30 flex flex-col justify-between">
          <div className="flex items-center justify-between text-emerald-300 text-xs font-bold">
            <span>Onaylandı</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-400 mt-2">
            {istatistikler.onaylandi}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#190A20] border border-rose-500/30 flex flex-col justify-between col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-rose-300 text-xs font-bold">
            <span>Reddedildi</span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-rose-400 mt-2">
            {istatistikler.reddedildi}
          </div>
        </div>
      </div>

      {/* Arama ve Filtre Çubuğu */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-2 rounded-2xl bg-[#15071B] border border-[#3E1646]">
        {/* Durum Filtre Hapları */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {filtreSecenekleri.map((f) => {
            const aktif = filtre === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltre(f.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  aktif
                    ? 'bg-amber-500 text-purple-950 font-black shadow-md'
                    : 'text-gray-400 hover:text-white hover:bg-purple-950/50'
                }`}
              >
                <span>{f.etiket}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                    aktif
                      ? 'bg-purple-950/25 text-purple-950'
                      : 'bg-purple-950 text-gray-400'
                  }`}
                >
                  {f.sayi}
                </span>
              </button>
            );
          })}
        </div>

        {/* Canlı Arama Kutusu */}
        <div className="relative min-w-[240px] md:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={aramaMetni}
            onChange={(e) => setAramaMetni(e.target.value)}
            placeholder="İsim, telefon, mutfak veya ilçe ara..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#1F0A27] border border-[#3E1646] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {/* Hata Uyarısı */}
      {hata && (
        <div className="p-3.5 rounded-2xl bg-rose-950/80 border border-rose-600/50 text-rose-200 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{hata}</span>
        </div>
      )}

      {/* Başvuru Kartları Listesi */}
      {yukleniyor && basvurular.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="p-5 rounded-2xl bg-[#190A20] border border-[#3E1646] animate-pulse space-y-4"
            >
              <div className="h-4 bg-purple-900/40 rounded w-1/3" />
              <div className="h-3 bg-purple-900/30 rounded w-1/2" />
              <div className="h-8 bg-purple-900/20 rounded w-full" />
            </div>
          ))}
        </div>
      ) : filtrelenmisBasvurular.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-[#15071B] border border-[#3E1646] flex flex-col items-center justify-center gap-3">
          <div className="p-4 rounded-full bg-purple-950/60 border border-purple-800/40 text-purple-400">
            <Inbox className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-white">
            {aramaMetni || filtre !== 'tum'
              ? 'Filtreye Uygun Başvuru Bulunamadı'
              : 'Henüz Kayıtlı İş Ortağı Başvurusu Yok'}
          </h3>
          <p className="text-xs text-purple-300 max-w-md">
            {aramaMetni || filtre !== 'tum'
              ? 'Filtre kriterlerinizi sıfırlayarak veya arama metnini temizleyerek tüm başvuruları görüntüleyebilirsiniz.'
              : 'Web sitemiz veya aşçı/kurye başvuru formları üzerinden yeni başvurular geldikçe anında bu ekrana düşecektir.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtrelenmisBasvurular.map((basvuru) => (
            <BasvuruKarti
              key={basvuru.id || basvuru.basvuru_kodu}
              basvuru={basvuru}
              onDetayAc={setSeciliBasvuru}
            />
          ))}
        </div>
      )}

          {/* Detay & Durum Değiştir Modali */}
          <BasvuruDetayModali
            basvuru={seciliBasvuru}
            onKapat={() => setSeciliBasvuru(null)}
            onDurumGuncelle={durumGuncelle}
            guncelleniyor={Boolean(
              guncelleniyorKodu && seciliBasvuru?.basvuru_kodu === guncelleniyorKodu
            )}
          />
        </>
      )}
    </div>
  );
};
