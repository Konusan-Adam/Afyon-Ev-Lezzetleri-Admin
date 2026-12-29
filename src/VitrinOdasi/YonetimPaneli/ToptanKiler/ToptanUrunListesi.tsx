import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Package,
  Eye,
  EyeOff,
  Loader2,
  Check,
  X,
} from 'lucide-react';
import {
  TOPTAN_STOK_SECENEKLERI,
  type ToptanStokDurumu,
  type ToptanUrunFormVerisi,
  type ToptanUrunKaydi,
} from '@/src/MalzemeCekmeceleri/ToptanKiler/toptanTipleri';
import { gorselUrlGuvenliYap } from '@/src/MalzemeCekmeceleri/sunucuGorselYukleyici';
import { ToptanUrunFormModali } from './ToptanUrunFormModali';

interface ToptanUrunListesiProps {
  urunler: ToptanUrunKaydi[];
  yukleniyor: boolean;
  islemdekiId: string | null;
  onKaydet: (form: ToptanUrunFormVerisi) => Promise<boolean>;
  onSil: (id: string) => Promise<boolean>;
  onAktiflikDegistir: (urun: ToptanUrunKaydi) => Promise<boolean>;
  onStokDegistir: (urun: ToptanUrunKaydi, yeniStok: ToptanStokDurumu) => Promise<boolean>;
}

const STOK_ROZET_STILI: Record<ToptanStokDurumu, string> = {
  acik: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  sinirli: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  tukendi: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

export const ToptanUrunListesi: React.FC<ToptanUrunListesiProps> = ({
  urunler,
  yukleniyor,
  islemdekiId,
  onKaydet,
  onSil,
  onAktiflikDegistir,
  onStokDegistir,
}) => {
  const [arama, setArama] = useState('');
  const [seciliKategori, setSeciliKategori] = useState<string>('Tümü');
  const [durumFiltresi, setDurumFiltresi] = useState<'hepsi' | 'aktif' | 'pasif'>('hepsi');
  const [modalAcik, setModalAcik] = useState(false);
  const [duzenlenecek, setDuzenlenecek] = useState<ToptanUrunKaydi | null>(null);
  const [silinecekId, setSilinecekId] = useState<string | null>(null);

  const kategoriler = useMemo(() => {
    const benzersiz = Array.from(new Set(urunler.map((u) => u.kategori).filter(Boolean)));
    return ['Tümü', ...benzersiz];
  }, [urunler]);

  const filtrelenmis = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase('tr-TR');
    return urunler.filter((u) => {
      if (seciliKategori !== 'Tümü' && u.kategori !== seciliKategori) return false;
      if (durumFiltresi === 'aktif' && !u.aktif_mi) return false;
      if (durumFiltresi === 'pasif' && u.aktif_mi) return false;
      if (!q) return true;
      return (
        u.ad.toLocaleLowerCase('tr-TR').includes(q) ||
        u.marka.toLocaleLowerCase('tr-TR').includes(q) ||
        u.kategori.toLocaleLowerCase('tr-TR').includes(q) ||
        u.ambalaj_birim.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [urunler, seciliKategori, durumFiltresi, arama]);

  const yeniUrunAc = () => {
    setDuzenlenecek(null);
    setModalAcik(true);
  };

  const duzenleAc = (urun: ToptanUrunKaydi) => {
    setDuzenlenecek(urun);
    setModalAcik(true);
  };

  const silOnayla = async (id: string) => {
    const basarili = await onSil(id);
    if (basarili) {
      setSilinecekId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Üst Arama, Filtre & Ekleme Barı */}
      <div className="bg-[#1C0722] border border-[#3E1646] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-xs">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="Ürün, marka veya ambalaj ara..."
              className="w-full bg-[#120614] border border-purple-900/60 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-amber-400"
            />
          </div>

          <select
            value={seciliKategori}
            onChange={(e) => setSeciliKategori(e.target.value)}
            className="flex-1 sm:flex-initial min-w-0 bg-[#120614] border border-purple-900/60 rounded-xl px-3 py-2 text-xs text-purple-200 outline-none focus:border-amber-400"
          >
            {kategoriler.map((k) => (
              <option key={k} value={k}>
                {k === 'Tümü' ? 'Tüm Kategoriler' : k}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-[#120614] p-1 rounded-xl border border-purple-900/60 text-[11px] font-bold">
            {(['hepsi', 'aktif', 'pasif'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDurumFiltresi(d)}
                className={`px-2.5 py-1 rounded-lg cursor-pointer capitalize ${
                  durumFiltresi === d
                    ? 'bg-purple-800 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {d === 'hepsi' ? 'Tümü' : d === 'aktif' ? 'Aktif' : 'Pasif'}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={yeniUrunAc}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-purple-950 font-black text-xs inline-flex items-center justify-center gap-1.5 shadow-lg cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Yeni Toptan Ürün Ekle</span>
        </button>
      </div>

      {/* Liste */}
      {yukleniyor ? (
        <div className="p-10 rounded-2xl bg-[#180A1F] border border-[#3E1646] text-center text-amber-300 text-xs flex flex-col items-center gap-2">
          <Loader2 className="w-7 h-7 animate-spin" />
          <span>Toptan Kiler ürünleri yükleniyor...</span>
        </div>
      ) : filtrelenmis.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#180A1F] border border-[#3E1646] text-center space-y-3">
          <Package className="w-10 h-10 text-amber-400/60 mx-auto" />
          <div>
            <p className="text-sm font-bold text-white">
              {urunler.length === 0
                ? 'Henüz eklenmiş toptan ürün bulunmuyor.'
                : 'Seçili filtrelere uygun toptan ürün bulunamadı.'}
            </p>
            <p className="text-xs text-purple-300/80 mt-1">
              Un, sıvı yağ, şeker ve bakliyat ürünlerini ekleyerek `/toptan` kataloğunu oluşturabilirsiniz.
            </p>
          </div>
          <button
            type="button"
            onClick={yeniUrunAc}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-purple-950 font-black text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>İlk Toptan Ürünü Ekle</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
          {filtrelenmis.map((urun) => {
            const islemde = islemdekiId === urun.id;
            const silOnayiAcik = silinecekId === urun.id;

            return (
              <div
                key={urun.id}
                className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row gap-3.5 ${
                  urun.aktif_mi
                    ? 'bg-[#1C0722] border-[#3E1646]'
                    : 'bg-[#140618] border-purple-950/70 opacity-75'
                }`}
              >
                {/* Görsel */}
                <div className="w-20 h-20 rounded-xl bg-[#110415] border border-purple-800/50 overflow-hidden flex items-center justify-center shrink-0">
                  {urun.gorsel_url ? (
                    <img
                      src={gorselUrlGuvenliYap(urun.gorsel_url)}
                      alt={urun.ad}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="w-7 h-7 text-purple-600/60" />
                  )}
                </div>

                {/* Detaylar */}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800/60">
                          #{urun.sira}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-900/60 text-amber-300">
                          {urun.kategori}
                        </span>
                        {urun.marka && (
                          <span className="text-[10px] font-semibold text-gray-300">
                            {urun.marka}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-black text-white truncate">{urun.ad}</h4>
                    </div>

                    <button
                      type="button"
                      disabled={islemde}
                      onClick={() => void onAktiflikDegistir(urun)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black inline-flex items-center gap-1 border cursor-pointer shrink-0 disabled:opacity-50 ${
                        urun.aktif_mi
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-gray-800 text-gray-400 border-gray-700'
                      }`}
                      title="Vitrinde Göster / Gizle"
                    >
                      {urun.aktif_mi ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{urun.aktif_mi ? 'Aktif' : 'Gizli'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-purple-200/90">
                    {urun.ambalaj_birim && <span>📦 {urun.ambalaj_birim}</span>}
                    {urun.birim_agirlik && <span>⚖️ {urun.birim_agirlik}</span>}
                    <span>🔢 En az {urun.min_adet} adet</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-purple-950/80">
                    <div className="flex items-baseline gap-2">
                      <span className="text-base font-black text-amber-400 tabular-nums">
                        {urun.fiyat.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ₺
                      </span>
                      {urun.piyasa_fiyati && urun.piyasa_fiyati > urun.fiyat && (
                        <span className="text-[11px] text-gray-400 line-through tabular-nums">
                          {urun.piyasa_fiyati.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ₺
                        </span>
                      )}
                      {urun.birim_fiyat_notu && (
                        <span className="text-[10px] text-emerald-300 font-semibold">
                          ({urun.birim_fiyat_notu})
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        disabled={islemde}
                        value={urun.stok_durumu}
                        onChange={(e) =>
                          void onStokDegistir(urun, e.target.value as ToptanStokDurumu)
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border outline-none cursor-pointer ${
                          STOK_ROZET_STILI[urun.stok_durumu]
                        }`}
                      >
                        {TOPTAN_STOK_SECENEKLERI.map((s) => (
                          <option key={s.deger} value={s.deger} className="bg-[#180A1F] text-white">
                            {s.etiket}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={islemde}
                        onClick={() => duzenleAc(urun)}
                        className="p-1.5 rounded-lg bg-purple-950/80 hover:bg-purple-900 text-amber-300 border border-purple-700/50 cursor-pointer disabled:opacity-50"
                        title="Düzenle"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {silOnayiAcik ? (
                        <div className="inline-flex items-center gap-1 bg-rose-950 border border-rose-500/60 rounded-lg px-1.5 py-0.5">
                          <button
                            type="button"
                            disabled={islemde}
                            onClick={() => void silOnayla(urun.id)}
                            className="p-1 text-emerald-300 hover:text-emerald-200 cursor-pointer"
                            title="Silmeyi Onayla"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSilinecekId(null)}
                            className="p-1 text-gray-300 hover:text-white cursor-pointer"
                            title="İptal"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={islemde}
                          onClick={() => setSilinecekId(urun.id)}
                          className="p-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/70 text-rose-300 border border-rose-800/50 cursor-pointer disabled:opacity-50"
                          title="Ürünü Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ToptanUrunFormModali
        acikMi={modalAcik}
        duzenlenecekUrun={duzenlenecek}
        varsayilanSira={urunler.length + 1}
        mevcutKategoriler={kategoriler.filter((k) => k !== 'Tümü')}
        onKapat={() => {
          setModalAcik(false);
          setDuzenlenecek(null);
        }}
        onKaydet={onKaydet}
      />
    </div>
  );
};
