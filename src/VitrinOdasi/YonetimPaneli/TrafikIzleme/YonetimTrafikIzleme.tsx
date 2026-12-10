import React, { useState, useMemo } from 'react';
import { RefreshCw, Trash2, Radio, Globe, Search, Smartphone } from 'lucide-react';
import { useCanliTrafikRaporu } from '@/src/MalzemeCekmeceleri/useCanliTrafikRaporu';
import { TrafikOzetKartlari } from './TrafikOzetKartlari';
import { TrafikVitrinKurulumKutusu } from './TrafikVitrinKurulumKutusu';
import { TrafikOturumKarti } from './TrafikOturumKarti';

type FiltreSecenegi = 'tumu' | 'aktif' | 'vitrin' | 'yonetim' | 'bot';

function saatBicimle(ms?: number): string {
  if (!ms) return '-';
  return new Date(ms).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function sureBicimle(saniye: number): string {
  if (saniye < 60) return `${saniye} sn`;
  const dk = Math.floor(saniye / 60);
  const kalanSn = saniye % 60;
  return `${dk} dk ${kalanSn} sn`;
}

export const YonetimTrafikIzleme: React.FC = () => {
  const {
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
  } = useCanliTrafikRaporu();
  const [filtre, setFiltre] = useState<FiltreSecenegi>('tumu');
  const [aramaMetni, setAramaMetni] = useState<string>('');

  const filtreSayilari = useMemo(() => {
    const liste = rapor.oturumlar || [];
    return {
      tumu: liste.length,
      aktif: liste.filter((o) => o.durum === 'aktif').length,
      vitrin: liste.filter((o) => o.kaynak === 'vitrin' && o.tur === 'musteri').length,
      yonetim: liste.filter((o) => o.kaynak === 'yonetim' && o.tur === 'musteri').length,
      bot: liste.filter((o) => o.tur !== 'musteri').length,
    };
  }, [rapor]);

  const suzulenOturumlar = useMemo(() => {
    let liste = rapor.oturumlar || [];
    if (filtre === 'aktif') liste = liste.filter((o) => o.durum === 'aktif');
    else if (filtre === 'vitrin') liste = liste.filter((o) => o.kaynak === 'vitrin' && o.tur === 'musteri');
    else if (filtre === 'yonetim') liste = liste.filter((o) => o.kaynak === 'yonetim' && o.tur === 'musteri');
    else if (filtre === 'bot') liste = liste.filter((o) => o.tur !== 'musteri');

    const aranan = aramaMetni.trim().toLowerCase();
    if (!aranan) return liste;

    return liste.filter((o) =>
      [
        o.ip,
        o.sonSayfa,
        o.cihaz,
        o.tarayici,
        o.isletimSistemi,
        o.botAdi,
        o.kullaniciEtiketi,
        o.geldigiYer,
        o.oturumId,
      ]
        .filter(Boolean)
        .some((alan) => String(alan).toLowerCase().includes(aranan))
    );
  }, [rapor, filtre, aramaMetni]);

  return (
    <div className="space-y-5">
      {/* Üst Kontrol Çubuğu */}
      <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Radio className={`w-5 h-5 ${otomatikYenile ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <h2 className="text-white font-black text-sm sm:text-base">
              Canlı Ziyaretçi, Müşteri & Bot Analiz Masası
            </h2>
            <p className="text-xs text-purple-300/80">
              Hibrit canlı izleme (Paylaşımlı telefon/vitrin + sunucu HTTP botları) • Son güncelleme:{' '}
              <span className="text-emerald-300 font-mono font-bold">{saatBicimle(sonYenilemeMs)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOtomatikYenile((o) => !o)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition ${
              otomatikYenile
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-purple-950/60 text-gray-300 border-purple-800/60'
            }`}
          >
            {otomatikYenile ? 'Canlı Akış: Açık' : 'Canlı Akış: Duraklatıldı'}
          </button>

          <button
            type="button"
            onClick={simdiYenile}
            disabled={yenileniyor}
            className="px-3 py-2 rounded-xl bg-purple-900/70 hover:bg-purple-800 disabled:opacity-60 text-purple-100 text-xs font-bold border border-purple-600/60 flex items-center gap-1.5 cursor-pointer transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${yenileniyor ? 'animate-spin text-amber-300' : ''}`} />
            <span>{yenileniyor ? 'Yenileniyor...' : 'Yenile'}</span>
          </button>

          <button
            type="button"
            onClick={kayitlariTemizle}
            disabled={temizleniyor}
            className="px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 disabled:opacity-60 text-rose-300 text-xs font-bold border border-rose-800/50 flex items-center gap-1.5 cursor-pointer transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{temizleniyor ? 'Siliniyor...' : 'Listeyi Sıfırla'}</span>
          </button>
        </div>
      </div>

      {hata && (
        <div className="p-3.5 rounded-xl bg-amber-950/50 border border-amber-500/40 text-xs text-amber-200 font-semibold">
          {hata}
        </div>
      )}

      <TrafikOzetKartlari ozet={rapor.ozet} cihazDagilimi={rapor.cihazDagilimi} />

      <TrafikVitrinKurulumKutusu />

      {/* Ana İçerik Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Sol 2 Sütun: Gerçek Zamanlı Ziyaretçi & Bot Oturumları */}
        <div className="xl:col-span-2 bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col gap-3 pb-3 border-b border-purple-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-amber-400" />
                <span>Giren / Çıkan Gerçek Ziyaretçiler & Botlar</span>
              </h3>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-purple-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={aramaMetni}
                  onChange={(e) => setAramaMetni(e.target.value)}
                  placeholder="IP, sayfa, cihaz veya kullanıcı ara..."
                  className="w-full bg-[#110516] border border-purple-900/60 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/60"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              {(
                [
                  { id: 'tumu', ad: `Tümü (${filtreSayilari.tumu})` },
                  { id: 'aktif', ad: `Şu An Sitede (${filtreSayilari.aktif})` },
                  { id: 'vitrin', ad: `Vitrin Müşteri (${filtreSayilari.vitrin})` },
                  { id: 'yonetim', ad: `Yönetim Admin (${filtreSayilari.yonetim})` },
                  { id: 'bot', ad: `Botlar (${filtreSayilari.bot})` },
                ] as const
              ).map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setFiltre(sec.id)}
                  className={`px-3 py-1.5 rounded-xl cursor-pointer transition ${
                    filtre === sec.id
                      ? 'bg-amber-500 text-purple-950 font-black'
                      : 'bg-[#110516] text-gray-300 border border-purple-900/60 hover:text-white'
                  }`}
                >
                  {sec.ad}
                </button>
              ))}
            </div>
          </div>

          {yukleniyor && rapor.oturumlar.length === 0 ? (
            <div className="py-10 text-center text-xs text-purple-300">Canlı trafik verileri yükleniyor...</div>
          ) : suzulenOturumlar.length === 0 ? (
            <div className="py-10 text-center text-xs text-gray-400">
              Seçili filtreye uygun kayıtlı ziyaretçi veya bot oturumu bulunamadı.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
              {suzulenOturumlar.map((o) => (
                <TrafikOturumKarti
                  key={o.oturumId}
                  oturum={o}
                  saatBicimle={saatBicimle}
                  sureBicimle={sureBicimle}
                />
              ))}
            </div>
          )}
        </div>

        {/* Sağ 1 Sütun: Cihaz Dağılımı, Popüler Sayfalar, Botlar & Canlı Akış */}
        <div className="space-y-5">
          <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
              Cihaz & Platform Dağılımı
            </h3>
            {rapor.cihazDagilimi.length ? (
              <div className="space-y-2">
                {rapor.cihazDagilimi.map((c) => (
                  <div
                    key={c.cihaz}
                    className="flex items-center justify-between bg-[#110516] px-3 py-2 rounded-xl border border-purple-900/40 text-xs"
                  >
                    <span className="text-gray-200 font-semibold">{c.cihaz}</span>
                    <span className="text-cyan-300 font-black tabular-nums">{c.sayi}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400">Henüz cihaz verisi yok.</p>
            )}
          </div>

          <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider">En Çok Gezilen Sayfalar</h3>
            {rapor.enCokGezilenSayfalar.length ? (
              <div className="space-y-2">
                {rapor.enCokGezilenSayfalar.map((s) => (
                  <div
                    key={s.sayfa}
                    className="flex items-center justify-between bg-[#110516] px-3 py-2 rounded-xl border border-purple-900/40 text-xs"
                  >
                    <span className="text-gray-200 font-mono truncate mr-2">{s.sayfa}</span>
                    <span className="text-amber-300 font-black tabular-nums">{s.goruntulenme}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400">Henüz sayfa verisi yok.</p>
            )}
          </div>

          <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider">Tespit Edilen Botlar</h3>
            {rapor.botDagilimi.length ? (
              <div className="space-y-2">
                {rapor.botDagilimi.map((b) => (
                  <div
                    key={b.botAdi}
                    className="flex items-center justify-between bg-[#110516] px-3 py-2 rounded-xl border border-amber-500/20 text-xs"
                  >
                    <span className="text-amber-200 font-semibold truncate mr-2">{b.botAdi}</span>
                    <span className="text-amber-400 font-black tabular-nums">{b.sayi}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400">Henüz bot tespiti yok.</p>
            )}
          </div>

          <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider">Son Hareket & Tıklama Akışı</h3>
            {rapor.sonOlaylar.length ? (
              <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                {rapor.sonOlaylar.slice(0, 30).map((olay) => {
                  const etiket =
                    olay.olay === 'cikis'
                      ? { metin: '← Çıkış', renk: 'text-rose-400' }
                      : olay.olay === 'tiklama'
                      ? { metin: '• Tıklama', renk: 'text-amber-300' }
                      : olay.olay === 'arama'
                      ? { metin: '• Arama', renk: 'text-cyan-300' }
                      : olay.olay === 'sepet'
                      ? { metin: '• Sepet', renk: 'text-pink-300' }
                      : olay.olay === 'sayfa'
                      ? { metin: '• Sayfa', renk: 'text-sky-300' }
                      : { metin: '→ Giriş', renk: 'text-emerald-400' };
                  return (
                    <div key={olay.id} className="text-[11px] flex items-center justify-between gap-2 text-gray-300 py-1 border-b border-purple-950/60 last:border-0">
                      <span className="truncate">
                        <span className={`${etiket.renk} font-bold`}>{etiket.metin}</span>{' '}
                        <span className="text-purple-200 font-semibold">
                          [{olay.kaynak === 'vitrin' ? 'Vitrin' : 'Admin'}]
                        </span>{' '}
                        <span className="text-white">{olay.hedef || olay.sayfa}</span>
                      </span>
                      <span className="text-[10px] text-gray-500 font-mono shrink-0">{saatBicimle(olay.zamanMs)}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-gray-400">Akış bekleniyor.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
