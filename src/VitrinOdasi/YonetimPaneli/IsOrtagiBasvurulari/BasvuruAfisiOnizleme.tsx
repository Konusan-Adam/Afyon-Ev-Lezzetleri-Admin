import React from 'react';
import {
  Sparkles,
  ArrowRight,
  Share2,
  EyeOff,
  FileText,
  AlertTriangle,
  MessageSquareShare,
} from 'lucide-react';
import {
  type IsOrtagiBasvuruAyarlari,
  type IsOrtagiAfisTemasi,
} from '@/src/MalzemeCekmeceleri/IsOrtagiBasvurulari/isOrtagiBasvuruAyarServisi';

interface BasvuruAfisiOnizlemeProps {
  ayar: IsOrtagiBasvuruAyarlari;
}

const TEMA_STILLERI: Record<
  IsOrtagiAfisTemasi,
  {
    kapsayici: string;
    rozet: string;
    altEtiket: string;
    buton: string;
    paylasButon: string;
  }
> = {
  mor_altin: {
    kapsayici: 'bg-gradient-to-br from-[#2B0B36] via-[#4A1259] to-[#1A0622] border-amber-500/40',
    rozet: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    altEtiket: 'text-amber-200/90',
    buton: 'bg-gradient-to-r from-amber-400 to-amber-500 text-purple-950',
    paylasButon: 'bg-white/10 text-amber-200 border-amber-400/30',
  },
  koyu_zumrut: {
    kapsayici: 'bg-gradient-to-br from-[#062820] via-[#0B4235] to-[#041A15] border-emerald-400/40',
    rozet: 'bg-emerald-400/20 text-emerald-200 border-emerald-400/40',
    altEtiket: 'text-emerald-200/90',
    buton: 'bg-gradient-to-r from-emerald-400 to-teal-400 text-emerald-950',
    paylasButon: 'bg-white/10 text-emerald-200 border-emerald-400/30',
  },
  gece_kehribar: {
    kapsayici: 'bg-gradient-to-br from-[#241207] via-[#42210B] to-[#140A04] border-orange-400/45',
    rozet: 'bg-orange-400/20 text-amber-200 border-orange-400/40',
    altEtiket: 'text-orange-200/90',
    buton: 'bg-gradient-to-r from-amber-400 to-orange-500 text-stone-950',
    paylasButon: 'bg-white/10 text-orange-200 border-orange-400/30',
  },
};

export const BasvuruAfisiOnizleme: React.FC<BasvuruAfisiOnizlemeProps> = ({ ayar }) => {
  const stil = TEMA_STILLERI[ayar.tema] || TEMA_STILLERI.mor_altin;
  const rozetGorunur = Boolean(ayar.rozet_metni && ayar.rozet_metni.trim().length > 0);
  const altEtiketGorunur = Boolean(ayar.alt_etiket && ayar.alt_etiket.trim().length > 0);

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black text-amber-300 uppercase tracking-wider">
          Canlı Küçük Önizleme
        </span>
        <span
          className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
            ayar.aktif_mi
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
          }`}
        >
          {ayar.aktif_mi ? 'Vitrinde Yayında' : 'Vitrinde Gizli'}
        </span>
      </div>

      {/* Ana Vitrin Afişi Kartı Önizlemesi */}
      <div className="relative">
        <div
          className={`rounded-2xl p-4 sm:p-5 border shadow-xl transition-all duration-300 ${
            stil.kapsayici
          } ${!ayar.aktif_mi ? 'opacity-45 grayscale-[30%]' : ''}`}
        >
          <div className="space-y-2.5">
            {rozetGorunur && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black border ${stil.rozet}`}
              >
                <Sparkles className="w-3 h-3" />
                <span>{ayar.rozet_metni}</span>
              </span>
            )}

            {altEtiketGorunur && (
              <p className={`text-[11px] font-bold ${stil.altEtiket}`}>{ayar.alt_etiket}</p>
            )}

            <h4 className="text-base sm:text-lg font-black text-white leading-snug">
              {ayar.baslik || 'Afiş ana başlığı buraya gelecek'}
            </h4>

            <p className="text-xs text-gray-200/90 leading-relaxed">
              {ayar.aciklama || 'Afiş açıklama metni buraya gelecek'}
            </p>

            <div className="pt-1.5 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black shadow-md ${stil.buton}`}
              >
                <span>{ayar.buton_metni || 'Hemen Başvur'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${stil.paylasButon}`}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{ayar.paylas_buton_metni || 'Paylaş'}</span>
              </span>
            </div>
          </div>
        </div>

        {!ayar.aktif_mi && (
          <div className="mt-2 px-3 py-1.5 rounded-xl bg-rose-950/80 border border-rose-500/40 text-[11px] font-bold text-rose-200 flex items-center gap-1.5">
            <EyeOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>Afiş kapalı durumda olduğu için ana vitrinde gizlenir.</span>
          </div>
        )}
      </div>

      {/* Form Açıklaması Küçük Önizleme */}
      <div className="p-3.5 rounded-2xl bg-[#16081C] border border-[#3E1646] space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-purple-300">
          <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Başvuru Penceresi Üst Açıklaması</span>
        </div>
        <p className="text-xs text-gray-200 leading-relaxed">
          {ayar.form_aciklama || 'Başvuru formu açıldığında üstte gösterilen kısa açıklama.'}
        </p>
      </div>

      {/* Sosyal Medya Paylaşım Önizlemesi */}
      <div className="p-3.5 rounded-2xl bg-[#16081C] border border-[#3E1646] space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
          <MessageSquareShare className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>WhatsApp / Sosyal Medya Paylaşım Kartı</span>
        </div>
        <div className="text-xs font-extrabold text-white">
          {ayar.paylas_baslik || 'Paylaşım başlığı'}
        </div>
        <p className="text-[11px] text-gray-300 leading-relaxed whitespace-pre-wrap">
          {ayar.paylas_metni || 'Paylaşım mesajı'}
        </p>
      </div>

      {/* /basvur Kapalı Uyarı Önizlemesi */}
      <div
        className={`p-3.5 rounded-2xl border space-y-1.5 transition-opacity ${
          ayar.aktif_mi
            ? 'bg-[#16081C]/70 border-purple-900/40 opacity-75'
            : 'bg-rose-950/35 border-rose-500/50'
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-300">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span>Başvurular Kapalıyken (/basvur) Gösterilecek Uyarı</span>
        </div>
        <p className="text-xs text-rose-100/90 leading-relaxed">
          {ayar.kapali_mesaji || 'Kapalı uyarı mesajı'}
        </p>
      </div>
    </div>
  );
};
