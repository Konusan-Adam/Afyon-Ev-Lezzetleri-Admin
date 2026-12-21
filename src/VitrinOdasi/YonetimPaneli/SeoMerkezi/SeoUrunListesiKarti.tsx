import React, { useMemo } from 'react';
import {
  Search,
  Sparkles,
  Radio,
  CheckCircle2,
  Lock,
  Clock,
  UtensilsCrossed,
} from 'lucide-react';
import type { SeoDurumu, SeoUrunBirlesimi } from '@/src/MalzemeCekmeceleri/Seo/seoTipleri';
import { seoDurumEtiketi } from '@/src/MalzemeCekmeceleri/Seo/seoYardimcisi';

export type SeoListeFiltresi = 'tumu' | 'otopilot_sirasi' | SeoDurumu;

interface SeoUrunListesiKartiProps {
  ogeler: SeoUrunBirlesimi[];
  seciliUrunId: string | null;
  arama: string;
  filtre: SeoListeFiltresi;
  otopilotCalisiyorMu: boolean;
  onAramaDegistir: (deger: string) => void;
  onFiltreDegistir: (deger: SeoListeFiltresi) => void;
  onUrunSec: (urunId: string) => void;
  onOtopilotSimdiCalistir: () => void;
  onTopluBotBildir: () => void;
}

const FILTRE_SECENEKLERI: { id: SeoListeFiltresi; etiket: string }[] = [
  { id: 'tumu', etiket: 'Tümü' },
  { id: 'otopilot_sirasi', etiket: 'Sıra Bekliyor' },
  { id: 'hazir', etiket: 'Hazır' },
  { id: 'bildirildi', etiket: 'Bildirildi' },
  { id: 'kilitli', etiket: 'Kilitli' },
];

export const SeoUrunListesiKarti: React.FC<SeoUrunListesiKartiProps> = ({
  ogeler,
  seciliUrunId,
  arama,
  filtre,
  otopilotCalisiyorMu,
  onAramaDegistir,
  onFiltreDegistir,
  onUrunSec,
  onOtopilotSimdiCalistir,
  onTopluBotBildir,
}) => {
  const filtrelenmis = useMemo(() => {
    const kucukArama = arama.trim().toLocaleLowerCase('tr-TR');
    return ogeler.filter((oge) => {
      if (filtre === 'otopilot_sirasi') {
        if (!oge.otomatikGuncellemeGerekliMi) return false;
      } else if (filtre !== 'tumu' && oge.puanSonucu.durum !== filtre) {
        return false;
      }
      if (!kucukArama) return true;
      const mutfakAdi = oge.mutfak?.mutfak_adi || oge.mutfak?.ad || '';
      const birlesik = `${oge.urun.baslik} ${oge.urun.kategori || ''} ${mutfakAdi}`.toLocaleLowerCase('tr-TR');
      return birlesik.includes(kucukArama);
    });
  }, [ogeler, arama, filtre]);

  const siraBekleyenSayisi = useMemo(
    () => ogeler.filter((o) => o.otomatikGuncellemeGerekliMi).length,
    [ogeler]
  );

  return (
    <section className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4 flex flex-col gap-3 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-white whitespace-nowrap">
          Ürünler &amp; Otopilot Durumu
        </h2>
        <span className="text-xs text-gray-400 tabular-nums whitespace-nowrap">
          {filtrelenmis.length} / {ogeler.length}
        </span>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={arama}
          onChange={(e) => onAramaDegistir(e.target.value)}
          placeholder="Ürün, kategori veya mutfak ara..."
          aria-label="Ürün ara"
          className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#130713] border border-[#3E1646] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/70"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTRE_SECENEKLERI.map((sec) => {
          const aktif = filtre === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onFiltreDegistir(sec.id)}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                aktif
                  ? 'bg-amber-500 text-purple-950'
                  : 'bg-[#130713] text-gray-300 border border-[#3E1646] hover:text-white'
              }`}
            >
              {sec.etiket}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onOtopilotSimdiCalistir}
          disabled={otopilotCalisiyorMu || siraBekleyenSayisi === 0}
          className="h-9 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-purple-950 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>
            {otopilotCalisiyorMu
              ? 'Otopilot Çalışıyor...'
              : `Sıradakileri İşle (${siraBekleyenSayisi})`}
          </span>
        </button>
        <button
          type="button"
          onClick={onTopluBotBildir}
          disabled={otopilotCalisiyorMu || ogeler.length === 0}
          className="h-9 px-3 rounded-xl bg-[#27102B] hover:bg-[#34153A] disabled:opacity-50 text-amber-300 border border-[#3E1646] text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
        >
          <Radio className="w-3.5 h-3.5 shrink-0" />
          <span>Tümünü Botlara Bildir</span>
        </button>
      </div>

      <div className="divide-y divide-[#3E1646]/70 max-h-[540px] overflow-y-auto -mx-1 px-1">
        {filtrelenmis.length === 0 ? (
          <p className="py-8 text-center text-xs text-gray-400">
            Filtreye uygun ürün bulunamadı.
          </p>
        ) : (
          filtrelenmis.map(({ urun, mutfak, puanSonucu, otomatikGuncellemeGerekliMi }) => {
            const secili = urun.id === seciliUrunId;
            const durum = seoDurumEtiketi(puanSonucu.durum);
            const mutfakAdi = mutfak?.mutfak_adi || mutfak?.ad || 'Genel Mutfak';

            const DurumIkon =
              puanSonucu.durum === 'kilitli'
                ? Lock
                : otomatikGuncellemeGerekliMi
                  ? Clock
                  : CheckCircle2;

            const gosterilenDurumMetni =
              puanSonucu.durum === 'kilitli'
                ? 'Kilitli'
                : otomatikGuncellemeGerekliMi
                  ? 'Otopilot Sırasında'
                  : durum.metin;

            const durumRenk =
              puanSonucu.durum === 'kilitli'
                ? 'text-sky-300'
                : otomatikGuncellemeGerekliMi
                  ? 'text-amber-300'
                  : durum.renkSinifi;

            return (
              <button
                key={urun.id}
                type="button"
                onClick={() => onUrunSec(urun.id)}
                className={`w-full text-left py-2.5 px-2.5 rounded-xl transition-colors cursor-pointer flex items-center gap-3 ${
                  secili
                    ? 'bg-[#2C1131] text-white'
                    : 'hover:bg-[#130713]/80 text-gray-200'
                }`}
              >
                <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#130713] border border-[#3E1646] shrink-0 flex items-center justify-center">
                  {urun.gorsel_url ? (
                    <img
                      src={urun.gorsel_url}
                      alt={urun.baslik}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UtensilsCrossed className="w-4 h-4 text-gray-500" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white truncate">
                    {urun.baslik}
                  </div>
                  <div className="text-[11px] text-gray-400 truncate mt-0.5 tabular-nums">
                    {mutfakAdi} · {Number(urun.fiyat || 0).toFixed(0)} TL
                  </div>
                  <div className={`text-[11px] font-medium flex items-center gap-1 mt-0.5 ${durumRenk}`}>
                    <DurumIkon className="w-3 h-3 shrink-0" />
                    <span>{gosterilenDurumMetni}</span>
                    <span className="text-gray-500">·</span>
                    <span className="tabular-nums text-gray-300">{puanSonucu.puan}/100</span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
};
