import React from 'react';
import { Scale } from 'lucide-react';
import type {
  OlcuKuraliAyari,
  TopluOlcuBirimi,
  TopluSiparisAyarlari,
} from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisAyarTipleri';

interface TopluAyarlarOlcuKurallariKartiProps {
  olcuKurallari: TopluSiparisAyarlari['olcuKurallari'];
  onDegistir: (birim: TopluOlcuBirimi, yeniKural: OlcuKuraliAyari) => void;
}

const BIRIM_SIRASI: { id: TopluOlcuBirimi; baslik: string }[] = [
  { id: 'adet', baslik: 'Adet Kuralı' },
  { id: 'kg', baslik: 'Kilogram (kg) Kuralı' },
  { id: 'porsiyon', baslik: 'Porsiyon Kuralı' },
];

export const TopluAyarlarOlcuKurallariKarti: React.FC<TopluAyarlarOlcuKurallariKartiProps> = ({
  olcuKurallari,
  onDegistir,
}) => {
  const inputSinifi =
    'w-full bg-[#120415] border border-purple-900/70 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400';

  const guncelle = <K extends keyof OlcuKuraliAyari>(
    birim: TopluOlcuBirimi,
    alan: K,
    deger: OlcuKuraliAyari[K]
  ) => {
    onDegistir(birim, { ...olcuKurallari[birim], [alan]: deger });
  };

  return (
    <section className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b border-purple-950/70">
        <Scale className="w-4 h-4 text-amber-400" />
        <h3 className="text-sm font-extrabold text-white">3 Sabit Ölçü Birimi Kuralı (Adet / Kg / Porsiyon)</h3>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {BIRIM_SIRASI.map(({ id, baslik }) => {
          const kural = olcuKurallari[id];
          return (
            <div key={id} className="space-y-3 pt-1 xl:pt-0 xl:border-l xl:first:border-l-0 xl:first:pl-0 xl:pl-4 border-purple-950/70">
              <div className="text-xs font-extrabold text-amber-300">{baslik}</div>

              <label className="block space-y-1 text-xs">
                <span className="text-gray-400 font-semibold">Birim Etiketi</span>
                <input
                  type="text"
                  value={kural.birimEtiketi}
                  onChange={(e) => guncelle(id, 'birimEtiketi', e.target.value)}
                  className={inputSinifi}
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-gray-400 font-semibold">Minimum Gramaj</span>
                <input
                  type="text"
                  value={kural.minGramaj}
                  onChange={(e) => guncelle(id, 'minGramaj', e.target.value)}
                  className={inputSinifi}
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-gray-400 font-semibold">Standart Açıklama</span>
                <textarea
                  rows={2}
                  value={kural.standartAciklama}
                  onChange={(e) => guncelle(id, 'standartAciklama', e.target.value)}
                  className={inputSinifi}
                />
              </label>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-gray-400 font-semibold">Min.</span>
                  <input
                    type="number"
                    min={1}
                    value={kural.enAzMiktar}
                    onChange={(e) => guncelle(id, 'enAzMiktar', Math.max(1, Number(e.target.value) || 1))}
                    className={`${inputSinifi} tabular-nums`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-gray-400 font-semibold">Artış</span>
                  <input
                    type="number"
                    min={1}
                    value={kural.artisAdimi}
                    onChange={(e) => guncelle(id, 'artisAdimi', Math.max(1, Number(e.target.value) || 1))}
                    className={`${inputSinifi} tabular-nums`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-gray-400 font-semibold">Birim ₺</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={kural.tahminiBirimFiyat}
                    onChange={(e) =>
                      guncelle(id, 'tahminiBirimFiyat', Math.max(0, Number(e.target.value) || 0))
                    }
                    className={`${inputSinifi} tabular-nums`}
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-gray-400 font-semibold">Hızlı Miktarlar (virgülle ayırın)</span>
                <input
                  type="text"
                  value={kural.hizliMiktarlar.join(', ')}
                  onChange={(e) => {
                    const liste = e.target.value
                      .split(',')
                      .map((p) => Number(p.trim()))
                      .filter((n) => Number.isFinite(n) && n > 0);
                    guncelle(id, 'hizliMiktarlar', liste.length > 0 ? liste : [kural.enAzMiktar]);
                  }}
                  placeholder="50, 100, 150, 200"
                  className={`${inputSinifi} font-mono tabular-nums`}
                />
              </label>
            </div>
          );
        })}
      </div>
    </section>
  );
};
