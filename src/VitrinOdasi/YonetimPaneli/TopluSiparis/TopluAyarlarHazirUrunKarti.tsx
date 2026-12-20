import React, { useState } from 'react';
import { Package, Plus, Trash2 } from 'lucide-react';
import type {
  HazirTopluUrun,
  TopluOlcuBirimi,
} from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisAyarTipleri';

interface TopluAyarlarHazirUrunKartiProps {
  urunler: HazirTopluUrun[];
  onDegistir: (yeniListe: HazirTopluUrun[]) => void;
}

const BOS_URUN: Omit<HazirTopluUrun, 'id'> = {
  urunAdi: '',
  kategori: 'Hamur İşleri',
  birim: 'porsiyon',
  standartAciklama: '',
  minGramaj: '',
  varsayilanBirimFiyat: 0,
  enAzMiktar: 20,
  aktif_mi: true,
};

export const TopluAyarlarHazirUrunKarti: React.FC<TopluAyarlarHazirUrunKartiProps> = ({
  urunler,
  onDegistir,
}) => {
  const [yeniUrun, setYeniUrun] = useState(BOS_URUN);
  const inputSinifi =
    'w-full bg-[#120415] border border-purple-900/70 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400';

  const urunEkle = () => {
    if (!yeniUrun.urunAdi.trim()) return;
    const eklenecek: HazirTopluUrun = {
      ...yeniUrun,
      id: `hazir_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      urunAdi: yeniUrun.urunAdi.trim(),
      kategori: yeniUrun.kategori.trim() || 'Genel',
    };
    onDegistir([...urunler, eklenecek]);
    setYeniUrun(BOS_URUN);
  };

  const urunGuncelle = <K extends keyof HazirTopluUrun>(
    id: string,
    alan: K,
    deger: HazirTopluUrun[K]
  ) => {
    onDegistir(urunler.map((u) => (u.id === id ? { ...u, [alan]: deger } : u)));
  };

  const urunSil = (id: string) => {
    onDegistir(urunler.filter((u) => u.id !== id));
  };

  return (
    <section className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b border-purple-950/70">
        <Package className="w-4 h-4 text-amber-400" />
        <h3 className="text-sm font-extrabold text-white">
          Hazır Toplu Ürün Kataloğu ({urunler.length})
        </h3>
      </div>

      {urunler.length === 0 ? (
        <p className="text-xs text-gray-400">Henüz hazır toplu ürün tanımlanmamış.</p>
      ) : (
        <div className="divide-y divide-purple-950/70">
          {urunler.map((u) => (
            <div key={u.id} className="py-3 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 text-xs">
                <input
                  type="text"
                  value={u.urunAdi}
                  onChange={(e) => urunGuncelle(u.id, 'urunAdi', e.target.value)}
                  placeholder="Ürün adı"
                  className={`${inputSinifi} lg:col-span-2 font-bold`}
                />
                <input
                  type="text"
                  value={u.kategori}
                  onChange={(e) => urunGuncelle(u.id, 'kategori', e.target.value)}
                  placeholder="Kategori"
                  className={inputSinifi}
                />
                <select
                  value={u.birim}
                  onChange={(e) => urunGuncelle(u.id, 'birim', e.target.value as TopluOlcuBirimi)}
                  className={inputSinifi}
                >
                  <option value="adet">Adet</option>
                  <option value="kg">Kilogram (kg)</option>
                  <option value="porsiyon">Porsiyon</option>
                </select>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={u.varsayilanBirimFiyat}
                  onChange={(e) =>
                    urunGuncelle(u.id, 'varsayilanBirimFiyat', Math.max(0, Number(e.target.value) || 0))
                  }
                  placeholder="Birim ₺"
                  className={`${inputSinifi} tabular-nums`}
                />
                <input
                  type="number"
                  min={1}
                  value={u.enAzMiktar}
                  onChange={(e) =>
                    urunGuncelle(u.id, 'enAzMiktar', Math.max(1, Number(e.target.value) || 1))
                  }
                  placeholder="Min. Miktar"
                  className={`${inputSinifi} tabular-nums`}
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                <input
                  type="text"
                  value={u.minGramaj}
                  onChange={(e) => urunGuncelle(u.id, 'minGramaj', e.target.value)}
                  placeholder="Min. gramaj (ör. 1000 gr net)"
                  className={`${inputSinifi} sm:w-64`}
                />
                <input
                  type="text"
                  value={u.standartAciklama}
                  onChange={(e) => urunGuncelle(u.id, 'standartAciklama', e.target.value)}
                  placeholder="Standart ölçü açıklaması"
                  className={`${inputSinifi} flex-1`}
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => urunGuncelle(u.id, 'aktif_mi', !u.aktif_mi)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                      u.aktif_mi
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-gray-800 text-gray-400 border border-gray-600/40'
                    }`}
                  >
                    {u.aktif_mi ? 'Aktif' : 'Pasif'}
                  </button>
                  <button
                    type="button"
                    onClick={() => urunSil(u.id)}
                    className="p-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 cursor-pointer"
                    title="Ürünü sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="pt-3 border-t border-purple-950/70 space-y-2">
        <div className="text-xs font-bold text-amber-300">Yeni Hazır Toplu Ürün Ekle</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 text-xs">
          <input
            type="text"
            value={yeniUrun.urunAdi}
            onChange={(e) => setYeniUrun({ ...yeniUrun, urunAdi: e.target.value })}
            placeholder="Ürün adı (ör. Afyon Lokumu)"
            className={`${inputSinifi} lg:col-span-2`}
          />
          <input
            type="text"
            value={yeniUrun.kategori}
            onChange={(e) => setYeniUrun({ ...yeniUrun, kategori: e.target.value })}
            placeholder="Kategori"
            className={inputSinifi}
          />
          <select
            value={yeniUrun.birim}
            onChange={(e) =>
              setYeniUrun({ ...yeniUrun, birim: e.target.value as TopluOlcuBirimi })
            }
            className={inputSinifi}
          >
            <option value="adet">Adet</option>
            <option value="kg">Kilogram (kg)</option>
            <option value="porsiyon">Porsiyon</option>
          </select>
          <input
            type="number"
            min={0}
            step="0.5"
            value={yeniUrun.varsayilanBirimFiyat}
            onChange={(e) =>
              setYeniUrun({
                ...yeniUrun,
                varsayilanBirimFiyat: Math.max(0, Number(e.target.value) || 0),
              })
            }
            placeholder="Birim ₺"
            className={`${inputSinifi} tabular-nums`}
          />
          <input
            type="number"
            min={1}
            value={yeniUrun.enAzMiktar}
            onChange={(e) =>
              setYeniUrun({ ...yeniUrun, enAzMiktar: Math.max(1, Number(e.target.value) || 1) })
            }
            placeholder="Min. Miktar"
            className={`${inputSinifi} tabular-nums`}
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2 text-xs">
          <input
            type="text"
            value={yeniUrun.minGramaj}
            onChange={(e) => setYeniUrun({ ...yeniUrun, minGramaj: e.target.value })}
            placeholder="Min. gramaj"
            className={`${inputSinifi} sm:w-64`}
          />
          <input
            type="text"
            value={yeniUrun.standartAciklama}
            onChange={(e) => setYeniUrun({ ...yeniUrun, standartAciklama: e.target.value })}
            placeholder="Standart ölçü açıklaması"
            className={`${inputSinifi} flex-1`}
          />
          <button
            type="button"
            onClick={urunEkle}
            className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-purple-950 text-xs font-black flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ürün Ekle</span>
          </button>
        </div>
      </div>
    </section>
  );
};
