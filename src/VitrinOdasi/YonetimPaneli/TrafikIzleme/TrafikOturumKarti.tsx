import React, { useState } from 'react';
import { Bot, UserCheck, Clock, ChevronDown, ChevronUp, MousePointerClick } from 'lucide-react';
import type { CanliZiyaretciOturumu } from './TrafikTipleri';
import { TrafikDetayZamanCizelgesi } from './TrafikDetayZamanCizelgesi';

interface TrafikOturumKartiProps {
  oturum: CanliZiyaretciOturumu;
  saatBicimle: (ms?: number) => string;
  sureBicimle: (saniye: number) => string;
}

export const TrafikOturumKarti: React.FC<TrafikOturumKartiProps> = ({
  oturum: o,
  saatBicimle,
  sureBicimle,
}) => {
  const [detayAcik, setDetayAcik] = useState(false);
  const botMu = o.tur !== 'musteri';

  return (
    <div className="bg-[#110516] border border-purple-900/50 hover:border-purple-700/70 rounded-xl p-3 transition">
      <button
        type="button"
        onClick={() => setDetayAcik((d) => !d)}
        className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 cursor-pointer"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              botMu
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                : o.kaynak === 'yonetim'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
            }`}
          >
            {botMu ? <Bot className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`text-[10px] px-2 py-0.5 rounded-md font-black ${
                  o.durum === 'aktif'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-gray-800 text-gray-300 border border-gray-700'
                }`}
              >
                {o.durum === 'aktif' ? '🟢 SİTEDE' : '⚪ ÇIKTI'}
              </span>

              <span
                className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                  o.kaynak === 'vitrin'
                    ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-700/50'
                    : 'bg-indigo-950/90 text-indigo-300 border border-indigo-700/50'
                }`}
              >
                {o.kaynak === 'vitrin' ? 'Vitrin' : 'Yönetim (Admin)'}
              </span>

              <span
                className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                  o.tur === 'supheli_bot'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : botMu
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-purple-800/50 text-purple-200'
                }`}
              >
                {botMu
                  ? o.botAdi || 'Bot'
                  : `${o.cihaz} • ${o.tarayici}${o.isletimSistemi !== 'Diğer' ? ` (${o.isletimSistemi})` : ''}`}
              </span>

              {o.kullaniciEtiketi && (
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                  {o.kullaniciEtiketi}
                </span>
              )}
            </div>

            <p className="text-xs text-white font-semibold truncate">
              Sayfa: <span className="text-amber-300 font-mono">{o.sonSayfa}</span>
            </p>

            {o.sonEtkilesim && (
              <p className="text-[11px] text-emerald-300/95 font-medium truncate flex items-center gap-1">
                <MousePointerClick className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">Son işlem: {o.sonEtkilesim}</span>
              </p>
            )}

            <p className="text-[11px] text-gray-400 truncate">
              IP: <span className="font-mono text-gray-300">{o.ip}</span>
              {' • '}
              {o.sayfaSayisi} sayfa • {o.tiklamaSayisi || 0} tıklama
              {o.ekran ? ` • ${o.ekran}` : ''}
              {' • '}
              Kaynak: {o.geldigiYer}
            </p>
          </div>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between text-[11px] text-gray-400 shrink-0 gap-1">
          <span className="flex items-center gap-1.5 text-purple-200 font-mono">
            <Clock className="w-3 h-3 text-amber-400" />
            {sureBicimle(o.kalinanSureSn)}
            {detayAcik ? <ChevronUp className="w-3.5 h-3.5 text-purple-300" /> : <ChevronDown className="w-3.5 h-3.5 text-purple-400" />}
          </span>
          <span className="font-mono text-[10px]">
            Giriş: {saatBicimle(o.ilkGirisMs)}
            {o.cikisMs ? ` • Çıkış: ${saatBicimle(o.cikisMs)}` : ` • Son: ${saatBicimle(o.sonGorulmeMs)}`}
          </span>
        </div>
      </button>

      {detayAcik && (
        <div className="mt-3 pt-3 border-t border-purple-900/50 space-y-3 text-[11px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-gray-300">
            <div>
              <span className="text-gray-500">Oturum Kimliği:</span>{' '}
              <span className="font-mono text-purple-200">{o.oturumId}</span>
            </div>
            <div>
              <span className="text-gray-500">Kayıt Kanalı:</span>{' '}
              <span className="text-emerald-300 font-semibold">
                {o.kayitKaynagi === 'hibrit'
                  ? 'Paylaşımlı + Sunucu (Hibrit)'
                  : o.kayitKaynagi === 'paylasimli'
                  ? 'Paylaşımlı Canlı Depo (Mobil/Vitrin)'
                  : 'Sunucu HTTP Belleği'}
              </span>
            </div>
            <div>
              <span className="text-gray-500">Ekran / Dil:</span>{' '}
              <span className="text-gray-200">{o.ekran || '-'} / {o.dil || '-'}</span>
            </div>
            <div>
              <span className="text-gray-500">Giriş / Son Görülme:</span>{' '}
              <span className="font-mono text-gray-200">
                {saatBicimle(o.ilkGirisMs)} → {saatBicimle(o.sonGorulmeMs)}
              </span>
            </div>
          </div>

          {o.sonEtkilesimler && o.sonEtkilesimler.length > 0 && (
            <TrafikDetayZamanCizelgesi
              etkilesimler={o.sonEtkilesimler}
              saatBicimle={saatBicimle}
            />
          )}

          {o.gezilenSayfalar && o.gezilenSayfalar.length > 0 && (
            <div>
              <p className="text-gray-400 font-bold mb-1">Gezilen Sayfalar Zinciri:</p>
              <div className="flex flex-wrap gap-1">
                {o.gezilenSayfalar.map((sf, idx) => (
                  <span
                    key={`${sf}_${idx}`}
                    className="px-2 py-0.5 rounded bg-[#180A1F] border border-purple-800/50 text-amber-200 font-mono text-[10px]"
                  >
                    {idx + 1}. {sf}
                  </span>
                ))}
              </div>
            </div>
          )}

          {o.userAgent && (
            <p className="text-[10px] text-gray-500 font-mono break-all">
              UA: {o.userAgent}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
