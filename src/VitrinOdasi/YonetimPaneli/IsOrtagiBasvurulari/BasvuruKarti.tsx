import React from 'react';
import {
  Phone,
  MessageCircle,
  MapPin,
  ChefHat,
  FileEdit,
  Store,
  Sparkles,
} from 'lucide-react';
import {
  type IsOrtagiBasvurusu,
  whatsAppLinkiOlustur,
  aramaLinkiOlustur,
} from '@/src/MalzemeCekmeceleri/IsOrtagiBasvurulari/isOrtagiBasvuruTipleri';
import { BasvuruDurumRozeti } from './BasvuruDurumRozeti';
import { turkiyeTarihBicimlendir } from '@/src/MalzemeCekmeceleri/Yardimcilar/turkiyeTarihYardimcisi';

interface BasvuruKartiProps {
  basvuru: IsOrtagiBasvurusu;
  onDetayAc: (basvuru: IsOrtagiBasvurusu) => void;
}

export const BasvuruKarti: React.FC<BasvuruKartiProps> = ({ basvuru, onDetayAc }) => {
  const tarihMetni = basvuru.olusturma_tarihi
    ? turkiyeTarihBicimlendir(basvuru.olusturma_tarihi, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';

  const waLink = whatsAppLinkiOlustur(basvuru);
  const telLink = aramaLinkiOlustur(basvuru.telefon);

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#190A20] border border-[#3E1646] hover:border-purple-600/60 transition-all shadow-lg flex flex-col justify-between gap-4">
      {/* Üst Kısım: İsim, Durum, Kod ve Tarih */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                {basvuru.ad_soyad}
              </h3>
              <BasvuruDurumRozeti durum={basvuru.durum} />
            </div>

            <div className="flex items-center gap-2 text-[11px] text-amber-300/90 font-medium mt-0.5">
              <Store className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">
                {basvuru.isletme_adi || 'Bireysel Ev Mutfağı Başvurusu'}
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="font-mono text-[10px] text-purple-300 font-bold block bg-[#130617] px-2 py-0.5 rounded-lg border border-purple-900/50">
              #{basvuru.basvuru_kodu}
            </span>
            {tarihMetni && (
              <span className="text-[10px] text-gray-400 mt-1 block">
                {tarihMetni}
              </span>
            )}
          </div>
        </div>

        {/* Rozet Bilgileri */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#230C2C] text-gray-300 border border-purple-900/40">
            <ChefHat className="w-3 h-3 text-amber-400" />
            <span>{basvuru.mutfak_tipi || 'Ev Mutfağı'}</span>
          </span>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#230C2C] text-gray-300 border border-purple-900/40">
            <MapPin className="w-3 h-3 text-purple-400" />
            <span>
              {basvuru.ilce || 'Afyonkarahisar'}
              {basvuru.mahalle ? ` • ${basvuru.mahalle}` : ''}
            </span>
          </span>

          {basvuru.uzmanlik_alani && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#230C2C] text-amber-200/90 border border-amber-500/20">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span className="truncate max-w-[180px]">{basvuru.uzmanlik_alani}</span>
            </span>
          )}
        </div>

        {/* Açıklama / Başvuru Notları Özeti */}
        {basvuru.aciklama && (
          <p className="text-xs text-gray-300 line-clamp-2 italic bg-[#140618] p-2.5 rounded-xl border border-purple-950/60">
            "{basvuru.aciklama}"
          </p>
        )}

        {basvuru.notlar && basvuru.notlar !== basvuru.aciklama && (
          <div className="text-xs text-sky-200 bg-sky-950/25 p-2.5 rounded-xl border border-sky-800/40">
            <span className="text-[10px] font-bold text-sky-300 block mb-0.5">Notlar:</span>
            <p className="line-clamp-2">{basvuru.notlar}</p>
          </div>
        )}

        {/* Patron Notu Özeti */}
        {basvuru.admin_notu && (
          <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-700/40 text-[11px] text-purple-200">
            <span className="font-bold text-amber-300 block mb-0.5">👑 Patron Notu:</span>
            <p className="line-clamp-2">{basvuru.admin_notu}</p>
          </div>
        )}
      </div>

      {/* Alt Butonlar */}
      <div className="pt-3 border-t border-[#34113B] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {telLink ? (
            <a
              href={telLink}
              title={`${basvuru.telefon} numarasını ara`}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-600/40 text-xs font-bold transition-all active:scale-95 shadow-sm"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              <span>Ara</span>
            </a>
          ) : (
            <span className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-900/60 text-gray-500 border border-gray-700/40 text-xs font-bold cursor-not-allowed">
              <Phone className="w-3.5 h-3.5" />
              <span>Tel Yok</span>
            </span>
          )}

          {waLink ? (
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              title="WhatsApp üzerinden doğrudan mesaj başlat"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-950/80 hover:bg-green-900 text-green-300 border border-green-600/40 text-xs font-bold transition-all active:scale-95 shadow-sm"
            >
              <MessageCircle className="w-3.5 h-3.5 text-green-400" />
              <span>WhatsApp</span>
            </a>
          ) : (
            <span className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-900/60 text-gray-500 border border-gray-700/40 text-xs font-bold cursor-not-allowed">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WA Yok</span>
            </span>
          )}
        </div>

        {/* Detay & Durum Değiştir Butonu */}
        <button
          type="button"
          onClick={() => onDetayAc(basvuru)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-purple-950 font-black text-xs transition-all active:scale-95 shadow-md cursor-pointer ml-auto"
        >
          <FileEdit className="w-3.5 h-3.5" />
          <span>Detay & Durum Değiştir</span>
        </button>
      </div>
    </div>
  );
};
