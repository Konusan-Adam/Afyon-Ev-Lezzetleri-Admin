import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Edit3, Plus, Search, Store, Trash2 } from 'lucide-react';
import { KomisyonAyarTipi, MutfakTipi } from '@/src/veritabani/VeriTipleri';
import {
  KomisyonTabloFiltresi,
  MutfakKomisyonSatiri,
  mutfakSatirlariniFiltrele,
  mutfakSatirlariniOlustur,
} from './MutfakKomisyonYardimcisi';

const SAYFA_BOYUTU = 20;

interface MutfakKomisyonTablosuProps {
  mutfaklar: MutfakTipi[];
  ayarlar: KomisyonAyarTipi[];
  genelAyar?: KomisyonAyarTipi;
  onMutfakDuzenle: (mutfak: MutfakTipi, mevcut?: KomisyonAyarTipi) => void;
  onKuralSil: (ayar: KomisyonAyarTipi) => void;
  onOdendiYap: (satir: MutfakKomisyonSatiri) => void;
  onYeniKuralAc: () => void;
}

export const MutfakKomisyonTablosu: React.FC<MutfakKomisyonTablosuProps> = ({
  mutfaklar, ayarlar, genelAyar, onMutfakDuzenle, onKuralSil, onOdendiYap, onYeniKuralAc,
}) => {
  const [arama, setArama] = useState('');
  const [filtre, setFiltre] = useState<KomisyonTabloFiltresi>('hepsi');
  const [sayfa, setSayfa] = useState(1);

  const tumSatirlar = useMemo(() => mutfakSatirlariniOlustur(mutfaklar, ayarlar, genelAyar), [mutfaklar, ayarlar, genelAyar]);
  const suzulmus = useMemo(() => mutfakSatirlariniFiltrele(tumSatirlar, arama, filtre), [tumSatirlar, arama, filtre]);

  const toplamSayfa = Math.max(1, Math.ceil(suzulmus.length / SAYFA_BOYUTU));
  const aktifSayfa = Math.min(sayfa, toplamSayfa);
  const gosterilenler = suzulmus.slice((aktifSayfa - 1) * SAYFA_BOYUTU, aktifSayfa * SAYFA_BOYUTU);

  const ozelSayisi = tumSatirlar.filter((s) => s.ozelKural).length;
  const bekleyenSayisi = tumSatirlar.filter((s) => s.girisUcreti > 0 && s.girisDurumu === 'hakedisten_kesilecek').length;

  return (
    <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-4 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-white font-bold text-sm">
          <Store className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Mutfak Komisyon & Giriş Ücretleri ({suzulmus.length})</span>
        </div>
        <button type="button" onClick={onYeniKuralAc}
          className="px-3.5 py-2 rounded-lg bg-purple-900/70 hover:bg-purple-800 text-amber-300 font-bold text-xs flex items-center gap-1.5 self-start lg:self-auto whitespace-nowrap cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Mutfak Özel Kural Ekle
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input type="text" value={arama} onChange={(e) => { setArama(e.target.value); setSayfa(1); }}
            placeholder="Mutfak adı, adres veya ID ara..."
            className="w-full bg-[#120415] border border-purple-800/70 rounded-lg pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-amber-400" />
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {([
            { id: 'hepsi', ad: `Tümü (${tumSatirlar.length})` },
            { id: 'ozel', ad: `Özel Kural (${ozelSayisi})` },
            { id: 'genel', ad: `Genel (${tumSatirlar.length - ozelSayisi})` },
            { id: 'giris_bekleyen', ad: `Giriş Ücreti Bekleyen (${bekleyenSayisi})` },
          ] as const).map((sekme) => (
            <button key={sekme.id} type="button" onClick={() => { setFiltre(sekme.id); setSayfa(1); }}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                filtre === sekme.id ? 'bg-amber-500 text-[#1C0722]' : 'bg-[#120415] text-gray-300 border border-purple-900/60 hover:text-white'
              }`}>
              {sekme.ad}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto border border-purple-900/50 rounded-xl bg-[#120415]">
        <table className="w-full text-left text-xs tabular-nums">
          <thead className="border-b border-purple-900/60 text-purple-300">
            <tr>
              <th className="py-2.5 px-3 font-semibold">Mutfak</th>
              <th className="py-2.5 px-3 font-semibold">Kapsam</th>
              <th className="py-2.5 px-3 font-semibold text-right">Komisyon</th>
              <th className="py-2.5 px-3 font-semibold text-right">Sabit Bedel</th>
              <th className="py-2.5 px-3 font-semibold">Giriş Ücreti</th>
              <th className="py-2.5 px-3 font-semibold text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-950/70">
            {gosterilenler.length === 0 ? (
              <tr><td colSpan={6} className="py-6 text-center text-gray-400">Kriterlere uygun mutfak bulunamadı.</td></tr>
            ) : gosterilenler.map((s) => (
              <tr key={s.mutfak.id} className="hover:bg-purple-950/25 transition-colors">
                <td className="py-2.5 px-3">
                  <div className="font-bold text-white">{s.ad}</div>
                  {s.mutfak.adres && <div className="text-[11px] text-gray-400 truncate max-w-[220px]">{s.mutfak.adres}</div>}
                </td>
                <td className="py-2.5 px-3 text-purple-200">{s.ozelKural ? 'Özel' : 'Genel'}</td>
                <td className="py-2.5 px-3 text-right font-bold text-amber-300">%{s.oran}</td>
                <td className="py-2.5 px-3 text-right text-gray-200">{s.sabitBedel.toLocaleString('tr-TR')} ₺</td>
                <td className="py-2.5 px-3">
                  {s.girisUcreti > 0 ? (
                    <span className="text-gray-200">
                      <strong className="text-white">{s.girisUcreti.toLocaleString('tr-TR')} ₺</strong>
                      <span className="text-purple-500 mx-1">·</span>
                      <span className={s.girisDurumu === 'odendi' ? 'text-emerald-400' : s.girisDurumu === 'muaf' ? 'text-gray-400' : 'text-rose-400'}>
                        {s.girisDurumu === 'odendi' ? 'Ödendi' : s.girisDurumu === 'muaf' ? 'Muaf' : 'Hakedişten Kesilecek'}
                      </span>
                    </span>
                  ) : <span className="text-gray-500">Yok</span>}
                </td>
                <td className="py-2.5 px-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    {s.girisUcreti > 0 && s.girisDurumu === 'hakedisten_kesilecek' && (
                      <button type="button" onClick={() => onOdendiYap(s)} title="Giriş Ücretini Ödendi İşaretle"
                        className="px-2 py-1 rounded bg-emerald-900/50 hover:bg-emerald-800 text-emerald-300 font-bold inline-flex items-center gap-1 cursor-pointer">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Ödendi
                      </button>
                    )}
                    <button type="button" onClick={() => onMutfakDuzenle(s.mutfak, s.ozelKural)}
                      className="px-2 py-1 rounded bg-purple-900/50 hover:bg-purple-800 text-amber-300 font-semibold inline-flex items-center gap-1 cursor-pointer">
                      <Edit3 className="w-3.5 h-3.5" /> Düzenle
                    </button>
                    {s.ozelKural && (
                      <button type="button" onClick={() => onKuralSil(s.ozelKural!)} title="Özel Kuralı Kaldır (Genel Kurala Dön)"
                        className="p-1 text-gray-400 hover:text-rose-400 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {toplamSayfa > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-300 pt-1 tabular-nums">
          <span>Sayfa {aktifSayfa} / {toplamSayfa} · Toplam {suzulmus.length} mutfak</span>
          <div className="flex items-center gap-1.5">
            <button type="button" disabled={aktifSayfa <= 1} onClick={() => setSayfa((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1.5 rounded-lg bg-[#120415] border border-purple-900/60 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer">
              <ChevronLeft className="w-3.5 h-3.5" /> Önceki
            </button>
            <button type="button" disabled={aktifSayfa >= toplamSayfa} onClick={() => setSayfa((p) => Math.min(toplamSayfa, p + 1))}
              className="px-2.5 py-1.5 rounded-lg bg-[#120415] border border-purple-900/60 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer">
              Sonraki <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
