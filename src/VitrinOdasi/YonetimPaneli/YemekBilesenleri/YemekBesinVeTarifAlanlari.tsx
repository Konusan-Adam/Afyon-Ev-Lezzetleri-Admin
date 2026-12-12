import React, { useState } from 'react';
import { AlertTriangle, Flame, ListChecks, BookOpen, Plus } from 'lucide-react';

export const STANDART_ALERJENLER = [
  'Gluten',
  'Süt Ürünü',
  'Yumurta',
  'Ceviz / Fındık',
  'Susam',
  'Haşhaş',
  'Soya',
  'Hardal',
];

export function alerjenListesineCevir(ham: string[] | string | undefined): string[] {
  if (Array.isArray(ham)) {
    return Array.from(new Set(ham.map((x) => String(x || '').trim()).filter(Boolean)));
  }
  if (typeof ham === 'string' && ham.trim()) {
    return Array.from(new Set(ham.split(',').map((x) => x.trim()).filter(Boolean)));
  }
  return [];
}

export function malzemeMetnineCevir(ham: string[] | string | undefined): string {
  if (Array.isArray(ham)) {
    return ham.map((x) => String(x || '').trim()).filter(Boolean).join(', ');
  }
  return typeof ham === 'string' ? ham : '';
}

export function malzemeListesineCevir(metin: string): string[] {
  return Array.from(
    new Set(
      String(metin || '')
        .split(/[\n,]/)
        .map((x) => x.trim())
        .filter(Boolean)
    )
  );
}

interface YemekBesinVeTarifAlanlariProps {
  alerjenler: string[];
  kaloriBilgisi: string;
  malzemelerMetni: string;
  tarif: string;
  onAlerjenlerDegistir: (yeni: string[]) => void;
  onKaloriBilgisiDegistir: (deger: string) => void;
  onMalzemelerMetniDegistir: (deger: string) => void;
  onTarifDegistir: (deger: string) => void;
}

export const YemekBesinVeTarifAlanlari: React.FC<YemekBesinVeTarifAlanlariProps> = ({
  alerjenler,
  kaloriBilgisi,
  malzemelerMetni,
  tarif,
  onAlerjenlerDegistir,
  onKaloriBilgisiDegistir,
  onMalzemelerMetniDegistir,
  onTarifDegistir,
}) => {
  const [ozelAlerjen, setOzelAlerjen] = useState('');

  const alerjenAcKapat = (ad: string) => {
    if (alerjenler.includes(ad)) {
      onAlerjenlerDegistir(alerjenler.filter((a) => a !== ad));
    } else {
      onAlerjenlerDegistir([...alerjenler, ad]);
    }
  };

  const ozelAlerjenEkle = () => {
    const temiz = ozelAlerjen.trim();
    if (!temiz) return;
    if (!alerjenler.includes(temiz)) {
      onAlerjenlerDegistir([...alerjenler, temiz]);
    }
    setOzelAlerjen('');
  };

  const ozelEklenenler = alerjenler.filter((a) => !STANDART_ALERJENLER.includes(a));

  return (
    <div className="bg-[#18081A] border border-purple-900/50 rounded-2xl p-3 space-y-3 text-xs">
      <div className="font-bold text-amber-300 flex items-center gap-1.5">
        <BookOpen className="w-3.5 h-3.5" />
        <span>Besin Değerleri, Alerjen, Malzeme & Tarif Bilgileri (Vitrin Detayı)</span>
      </div>

      {/* Kalori Bilgisi */}
      <div>
        <label className="block text-gray-300 font-semibold mb-1 flex items-center gap-1">
          <Flame className="w-3.5 h-3.5 text-orange-400" />
          <span>Kalori Bilgisi</span>
        </label>
        <input
          type="text"
          value={kaloriBilgisi}
          onChange={(e) => onKaloriBilgisiDegistir(e.target.value)}
          placeholder="Örn: ~380 kcal / 100g veya 450 kcal / porsiyon"
          className="w-full bg-[#130713] border border-purple-900/60 rounded-xl px-3 py-2 text-white placeholder-gray-500 focus:border-amber-400 outline-none"
        />
      </div>

      {/* Alerjenler */}
      <div className="space-y-1.5">
        <label className="block text-gray-300 font-semibold flex items-center gap-1">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          <span>Alerjen Uyarıları</span>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {[...STANDART_ALERJENLER, ...ozelEklenenler].map((ad) => {
            const secili = alerjenler.includes(ad);
            return (
              <button
                key={ad}
                type="button"
                onClick={() => alerjenAcKapat(ad)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  secili
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                    : 'bg-[#130713] text-gray-400 border-purple-900/60 hover:text-gray-200'
                }`}
              >
                {secili ? `✓ ${ad}` : ad}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1.5 pt-1">
          <input
            type="text"
            value={ozelAlerjen}
            onChange={(e) => setOzelAlerjen(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                ozelAlerjenEkle();
              }
            }}
            placeholder="Diğer alerjen ekle (ör. Kereviz, Yer Fıstığı)"
            className="flex-1 bg-[#130713] border border-purple-900/60 rounded-xl px-2.5 py-1.5 text-white placeholder-gray-500 focus:border-amber-400 outline-none text-[11px]"
          />
          <button
            type="button"
            onClick={ozelAlerjenEkle}
            className="px-2.5 py-1.5 rounded-xl bg-purple-900/70 hover:bg-purple-800 text-amber-300 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Ekle</span>
          </button>
        </div>
      </div>

      {/* Malzemeler */}
      <div>
        <label className="block text-gray-300 font-semibold mb-1 flex items-center gap-1">
          <ListChecks className="w-3.5 h-3.5 text-emerald-400" />
          <span>Malzemeler (virgülle ayırın)</span>
        </label>
        <input
          type="text"
          value={malzemelerMetni}
          onChange={(e) => onMalzemelerMetniDegistir(e.target.value)}
          placeholder="Örn: Buğday unu, hakiki manda kaymağı, Afyon haşhaşı, köy tereyağı"
          className="w-full bg-[#130713] border border-purple-900/60 rounded-xl px-3 py-2 text-white placeholder-gray-500 focus:border-amber-400 outline-none"
        />
      </div>

      {/* Hazırlanış / Tarif */}
      <div>
        <label className="block text-gray-300 font-semibold mb-1">Yemek Tarifi / Hazırlanış Hikayesi</label>
        <textarea
          rows={2}
          value={tarif}
          onChange={(e) => onTarifDegistir(e.target.value)}
          placeholder="Örn: El açması hamur taş fırında ağır ateşte pişirilir, sıcakken tereyağı ve haşhaş ezmesiyle harmanlanır."
          className="w-full bg-[#130713] border border-purple-900/60 rounded-xl px-3 py-2 text-white placeholder-gray-500 focus:border-amber-400 outline-none resize-none"
        />
      </div>
    </div>
  );
};
