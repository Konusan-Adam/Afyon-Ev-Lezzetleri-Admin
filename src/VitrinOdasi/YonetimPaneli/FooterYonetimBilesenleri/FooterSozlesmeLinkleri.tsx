import React, { useState, useEffect, useMemo } from 'react';
import { FooterAyar, FooterAltSozlesme } from '../../MasaustuAltBilgi/footerVeritabani';
import { FileText, Plus, Trash2, Eye, ShieldCheck, AlertCircle, X } from 'lucide-react';
import {
  hukukiSozlesmeleriGetir,
  hukukiSozlesmeleriCanliSenkronizeEt,
} from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/hukukDeposu';
import { HukukiSozlesme } from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/tipler';

interface Props {
  ayar: FooterAyar;
  guncelle: (yeniAyar: FooterAyar) => void;
}

export const FooterSozlesmeLinkleri: React.FC<Props> = ({ ayar, guncelle }) => {
  const [sozlesmelerHaritasi, setSozlesmelerHaritasi] = useState<Record<string, HukukiSozlesme>>(
    () => hukukiSozlesmeleriGetir()
  );
  const [seciliOnizleme, setSeciliOnizleme] = useState<HukukiSozlesme | null>(null);

  // Canlı Firestore senkronizasyonu
  useEffect(() => {
    hukukiSozlesmeleriCanliSenkronizeEt().then((guncel) => {
      setSozlesmelerHaritasi(guncel);
    });
  }, []);

  const sozlesmeListesi = useMemo(() => {
    return Object.values(sozlesmelerHaritasi);
  }, [sozlesmelerHaritasi]);

  const varsayilanTur = sozlesmeListesi[0]?.tur || 'kullanici_sozlesmesi';
  const [yeniTur, setYeniTur] = useState<string>(varsayilanTur);
  const [yeniBaslik, setYeniBaslik] = useState('');

  // Tür değiştiğinde önerilen başlığı otomatik doldur
  const handleTurDegisim = (tur: string) => {
    setYeniTur(tur);
    const hedef = sozlesmelerHaritasi[tur];
    if (hedef) {
      setYeniBaslik(hedef.kisaBaslik || hedef.baslik);
    }
  };

  const sil = (id: string) => {
    const kopyalar = ayar.altSozlesmeLinkleri.filter((s) => s.id !== id);
    guncelle({ ...ayar, altSozlesmeLinkleri: kopyalar });
  };

  const ekle = () => {
    const hedef = sozlesmelerHaritasi[yeniTur];
    const baslik = yeniBaslik.trim() || hedef?.kisaBaslik || hedef?.baslik || yeniTur;
    const yeni: FooterAltSozlesme = {
      id: 'soz-' + Date.now(),
      baslik,
      tur: yeniTur
    };
    guncelle({ ...ayar, altSozlesmeLinkleri: [...ayar.altSozlesmeLinkleri, yeni] });
    setYeniBaslik('');
  };

  const guncelleSozlesme = (index: number, alan: Partial<FooterAltSozlesme>) => {
    const kopyalar = [...ayar.altSozlesmeLinkleri];
    kopyalar[index] = { ...kopyalar[index], ...alan };
    guncelle({ ...ayar, altSozlesmeLinkleri: kopyalar });
  };

  return (
    <div className="p-5 rounded-2xl bg-[#180A1F] border border-[#3E1646] space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-purple-950 pb-2">
        <div>
          <h4 className="font-bold text-white text-sm flex items-center gap-2">
            <FileText className="w-4 h-4 text-purple-400" />
            <span>En Alt Yasal Sözleşme & KVKK Linkleri</span>
          </h4>
          <p className="text-[11px] text-purple-300 mt-0.5">
            Hukuki Sözleşmeler Masası (<span className="text-amber-400 font-mono">sozlesmeler</span>) ile tam entegre çalışır.
          </p>
        </div>
        <span className="text-[11px] text-purple-300 font-bold bg-purple-950/80 px-2.5 py-1 rounded-lg">
          Toplam {ayar.altSozlesmeLinkleri.length} Sözleşme Linki
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {ayar.altSozlesmeLinkleri.map((sozlesme, index) => {
          const tanimliSozlesme = sozlesmelerHaritasi[sozlesme.tur];

          return (
            <div key={sozlesme.id || index} className="p-3.5 rounded-xl bg-[#120614] border border-purple-900/60 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400">#{index + 1}</span>
                <div className="flex items-center gap-1.5">
                  {tanimliSozlesme ? (
                    <button
                      type="button"
                      onClick={() => setSeciliOnizleme(tanimliSozlesme)}
                      className="text-amber-400 hover:text-amber-300 p-1 cursor-pointer"
                      title="Metni Önizle"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="text-rose-400 flex items-center gap-0.5 text-[10px]" title="Hukuk deposunda bulunamadı">
                      <AlertCircle className="w-3 h-3" />
                      <span>Eşleşmedi</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => sil(sozlesme.id)}
                    className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                    title="Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-400 mb-0.5">Menü Görünen Başlığı</label>
                <input
                  type="text"
                  value={sozlesme.baslik}
                  onChange={(e) => guncelleSozlesme(index, { baslik: e.target.value })}
                  className="w-full bg-[#1E0E22] border border-purple-900 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-0.5">
                  <label className="block text-[10px] text-gray-400">Bağlı Hukuki Metin</label>
                  {tanimliSozlesme && (
                    <span className="text-[9px] text-emerald-400 font-bold bg-emerald-950/60 px-1.5 py-0.2 rounded">
                      v{tanimliSozlesme.versiyon || '1.0.0'}
                    </span>
                  )}
                </div>
                <select
                  value={sozlesme.tur}
                  onChange={(e) => guncelleSozlesme(index, { tur: e.target.value })}
                  className="w-full bg-[#1E0E22] border border-purple-900 rounded-lg px-2 py-1.5 text-[11px] text-purple-200"
                >
                  {sozlesmeListesi.map((st) => (
                    <option key={st.tur} value={st.tur}>
                      {st.kisaBaslik || st.baslik} ({st.tur})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>

      {/* Yeni Sözleşme Linki Ekle */}
      <div className="p-3.5 rounded-xl bg-[#120614] border border-purple-900/40 flex flex-col md:flex-row items-center gap-3">
        <select
          value={yeniTur}
          onChange={(e) => handleTurDegisim(e.target.value)}
          className="w-full md:w-64 bg-[#1E0E22] border border-purple-900 rounded-xl px-3 py-2 text-xs text-purple-200"
        >
          {sozlesmeListesi.map((st) => (
            <option key={st.tur} value={st.tur}>
              {st.kisaBaslik || st.baslik}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={yeniBaslik}
          onChange={(e) => setYeniBaslik(e.target.value)}
          placeholder="Görünen Menü Başlığı (Örn: Çerez Politikası)"
          className="flex-1 w-full bg-[#1E0E22] border border-purple-900 rounded-xl px-3 py-2 text-xs text-white"
        />
        <button
          type="button"
          onClick={ekle}
          className="w-full md:w-auto px-4 py-2 rounded-xl bg-purple-900 hover:bg-purple-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Sözleşme Linki Ekle</span>
        </button>
      </div>

      {/* Sözleşme Metni Önizleme Modalı */}
      {seciliOnizleme && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#180A1F] border border-purple-800 rounded-2xl max-w-xl w-full p-5 shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between border-b border-purple-900/60 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-bold text-white text-sm">{seciliOnizleme.baslik}</h3>
                  <span className="text-[10px] text-purple-300 font-mono">
                    Tür: {seciliOnizleme.tur} • Versiyon: v{seciliOnizleme.versiyon || '1.0.0'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSeciliOnizleme(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto text-xs text-gray-300 whitespace-pre-wrap font-sans bg-[#120614] p-3.5 rounded-xl border border-purple-950 leading-relaxed">
              {seciliOnizleme.icerik}
            </div>

            <div className="pt-3 border-t border-purple-900/60 flex justify-end">
              <button
                type="button"
                onClick={() => setSeciliOnizleme(null)}
                className="px-4 py-1.5 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-xs font-bold cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
