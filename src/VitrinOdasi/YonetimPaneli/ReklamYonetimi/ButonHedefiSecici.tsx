import React from 'react';
import { ExternalLink, Link2 } from 'lucide-react';
import {
  BASVURU_SAYFA_URL,
  CAN_DOSTLAR_SAYFA_URL,
  TOPTAN_SAYFA_URL,
  VITRIN_BUTON_HEDEF_GRUPLARI,
  VITRIN_BUTON_HEDEF_SECENEKLERI,
  butonHedefiCoz,
  butonHedefiSecenekGetir,
  type ButonHedefAnahtari,
} from './butonHedefleriYapisi';

export interface ButonHedefiDegisiklik {
  butonHedefi: ButonHedefAnahtari;
  butonUrl: string;
  yeniSekme: boolean;
}

interface ButonHedefiSeciciProps {
  butonHedefi?: string;
  butonUrl?: string;
  yeniSekme?: boolean;
  etiket?: string;
  mutfakDetayDahil?: boolean;
  onDegis: (deger: ButonHedefiDegisiklik) => void;
}

export const ButonHedefiSecici: React.FC<ButonHedefiSeciciProps> = ({
  butonHedefi,
  butonUrl,
  yeniSekme = false,
  etiket = 'Buton Hedefi / Aksiyonu',
  mutfakDetayDahil = false,
  onDegis,
}) => {
  const cozulmus = butonHedefiCoz(butonHedefi, butonUrl);
  const seciliSecenek = butonHedefiSecenekGetir(cozulmus.hedef);
  const urlGoster =
    cozulmus.hedef === 'ozel_url' ||
    cozulmus.hedef === 'mutfak_basvurusu' ||
    cozulmus.hedef === 'can_dostlar' ||
    cozulmus.hedef === 'toptan';

  const hedefDegisti = (yeniHedef: ButonHedefAnahtari) => {
    const tanim = butonHedefiSecenekGetir(yeniHedef);
    onDegis({
      butonHedefi: yeniHedef,
      butonUrl: tanim?.varsayilanUrl || (yeniHedef === 'ozel_url' ? cozulmus.url : ''),
      yeniSekme: yeniHedef === 'ozel_url' ? yeniSekme : false,
    });
  };

  return (
    <div className="space-y-2">
      <label className="text-xs font-bold text-gray-300 block">{etiket}</label>
      <select
        value={cozulmus.hedef}
        onChange={(e) => hedefDegisti(e.target.value as ButonHedefAnahtari)}
        className="w-full bg-[#130713] border border-purple-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
      >
        {VITRIN_BUTON_HEDEF_GRUPLARI.map((grup) => {
          const secenekler = VITRIN_BUTON_HEDEF_SECENEKLERI.filter(
            (s) => s.grup === grup.id && (mutfakDetayDahil || s.deger !== 'mutfak_detay')
          );
          if (secenekler.length === 0) return null;
          return (
            <optgroup key={grup.id} label={grup.etiket} className="bg-[#180A1F] text-amber-300">
              {secenekler.map((s) => (
                <option key={s.deger} value={s.deger} className="bg-[#130713] text-white">
                  {s.etiket}
                </option>
              ))}
            </optgroup>
          );
        })}
      </select>

      {cozulmus.hedef === 'ozel_url' ? (
        <div className="space-y-2 pt-0.5">
          <div className="relative">
            <Link2 className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={cozulmus.url}
              onChange={(e) =>
                onDegis({
                  butonHedefi: 'ozel_url',
                  butonUrl: e.target.value,
                  yeniSekme,
                })
              }
              placeholder="Örn: https://afyonevlezzetleri.com.tr/basvur"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#130713] border border-amber-500/40 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-gray-400">Hızlı seç:</span>
              <button
                type="button"
                onClick={() =>
                  onDegis({
                    butonHedefi: 'mutfak_basvurusu',
                    butonUrl: BASVURU_SAYFA_URL,
                    yeniSekme: false,
                  })
                }
                className="px-2 py-0.5 rounded-lg bg-purple-950/70 hover:bg-purple-900 border border-purple-700/60 text-amber-300 font-bold cursor-pointer"
              >
                /basvur
              </button>
              <button
                type="button"
                onClick={() =>
                  onDegis({
                    butonHedefi: 'can_dostlar',
                    butonUrl: CAN_DOSTLAR_SAYFA_URL,
                    yeniSekme: false,
                  })
                }
                className="px-2 py-0.5 rounded-lg bg-purple-950/70 hover:bg-purple-900 border border-purple-700/60 text-emerald-300 font-bold cursor-pointer"
              >
                /can-dostlar
              </button>
              <button
                type="button"
                onClick={() =>
                  onDegis({
                    butonHedefi: 'toptan',
                    butonUrl: TOPTAN_SAYFA_URL,
                    yeniSekme: false,
                  })
                }
                className="px-2 py-0.5 rounded-lg bg-purple-950/70 hover:bg-purple-900 border border-purple-700/60 text-sky-300 font-bold cursor-pointer"
              >
                /toptan
              </button>
            </div>

            <label className="inline-flex items-center gap-1.5 text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={yeniSekme}
                onChange={(e) =>
                  onDegis({
                    butonHedefi: 'ozel_url',
                    butonUrl: cozulmus.url,
                    yeniSekme: e.target.checked,
                  })
                }
                className="accent-amber-400 cursor-pointer"
              />
              <span>Yeni sekmede aç</span>
            </label>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-purple-300/90">
          <span>{seciliSecenek?.aciklama}</span>
          {urlGoster && cozulmus.url && (
            <a
              href={cozulmus.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#130713] border border-amber-500/35 text-amber-300 font-mono text-[10px] hover:border-amber-400"
            >
              <span className="truncate max-w-[230px]">{cozulmus.url}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          )}
        </div>
      )}
    </div>
  );
};
