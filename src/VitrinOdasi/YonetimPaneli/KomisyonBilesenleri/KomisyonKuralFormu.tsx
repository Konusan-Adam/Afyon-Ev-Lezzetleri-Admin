import React, { useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { GirisUcretiDurumu, KomisyonAyarTipi, MutfakTipi } from '@/src/veritabani/VeriTipleri';

interface KomisyonKuralFormuProps {
  ayar: Partial<KomisyonAyarTipi>;
  mutfaklar: MutfakTipi[];
  onDegistir: (guncel: Partial<KomisyonAyarTipi>) => void;
  onKaydet: () => void;
  onIptal: () => void;
}

export const KomisyonKuralFormu: React.FC<KomisyonKuralFormuProps> = ({
  ayar, mutfaklar, onDegistir, onKaydet, onIptal,
}) => {
  const [mutfakArama, setMutfakArama] = useState('');
  const mutfakSeciliMi = ayar.tip === 'mutfak';
  const seciliMutfak = mutfaklar.find((m) => m.id === ayar.hedefId);

  const eslesenMutfaklar = useMemo(() => {
    const q = mutfakArama.trim().toLocaleLowerCase('tr-TR');
    const liste = q
      ? mutfaklar.filter((m) => `${m.ad || m.mutfak_adi || ''} ${m.adres || ''} ${m.id}`.toLocaleLowerCase('tr-TR').includes(q))
      : mutfaklar;
    return liste.slice(0, 25);
  }, [mutfaklar, mutfakArama]);

  const mutfakSec = (m: MutfakTipi) => {
    onDegistir({ ...ayar, tip: 'mutfak', hedefId: m.id, hedefAdi: m.ad || m.mutfak_adi || m.id });
    setMutfakArama('');
  };

  return (
    <div className="bg-[#24092B] p-4 rounded-2xl border border-amber-500/40 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-amber-300 text-sm">
          {ayar.tip === 'genel' ? 'Genel Platform Kuralı' : seciliMutfak ? `Özel Kural: ${seciliMutfak.ad || seciliMutfak.mutfak_adi}` : 'Mutfak Özel Kuralı'}
        </span>
        <select value={ayar.tip || 'mutfak'} onChange={(e) => onDegistir({ ...ayar, tip: e.target.value as 'genel' | 'mutfak', hedefId: e.target.value === 'genel' ? '' : ayar.hedefId, hedefAdi: e.target.value === 'genel' ? '' : ayar.hedefAdi })}
          className="bg-[#120415] border border-purple-700 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-amber-400">
          <option value="mutfak">Mutfak Özel Kuralı</option>
          <option value="genel">Genel Platform Kuralı</option>
        </select>
      </div>

      {mutfakSeciliMi && !ayar.id && (
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
            <input type="text" value={mutfakArama} onChange={(e) => setMutfakArama(e.target.value)}
              placeholder={seciliMutfak ? `Seçili: ${seciliMutfak.ad || seciliMutfak.mutfak_adi} (değiştirmek için yazın)` : 'Mutfak adı veya ID ile arayın...'}
              className="w-full bg-[#120415] border border-purple-700 rounded-lg pl-8 pr-3 py-2 text-white outline-none focus:border-amber-400" />
          </div>
          {(mutfakArama.trim() || !seciliMutfak) && (
            <div className="max-h-36 overflow-y-auto bg-[#120415] border border-purple-800/70 rounded-lg divide-y divide-purple-950/70">
              {eslesenMutfaklar.length === 0 ? (
                <div className="p-2.5 text-gray-400">Eşleşen mutfak bulunamadı.</div>
              ) : eslesenMutfaklar.map((m) => (
                <button key={m.id} type="button" onClick={() => mutfakSec(m)}
                  className={`w-full text-left px-3 py-2 hover:bg-purple-900/50 flex items-center justify-between cursor-pointer ${ayar.hedefId === m.id ? 'bg-amber-500/15 text-amber-300 font-bold' : 'text-gray-200'}`}>
                  <span className="truncate">{m.ad || m.mutfak_adi}</span>
                  <span className="text-[11px] text-gray-400 shrink-0 ml-2">{m.adres || ''}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
        <div>
          <label className="text-purple-200 block mb-1 font-semibold">Komisyon Oranı (%)</label>
          <input type="number" min={0} max={100} step="0.5" placeholder="Örn: 12" value={ayar.oran ?? ''}
            onChange={(e) => onDegistir({ ...ayar, oran: e.target.value === '' ? 0 : parseFloat(e.target.value) })}
            className="w-full bg-[#120415] border border-purple-700 rounded-lg p-2.5 text-white outline-none focus:border-amber-400" />
        </div>
        <div>
          <label className="text-purple-200 block mb-1 font-semibold">Sabit İşlem Bedeli (₺)</label>
          <input type="number" min={0} step="1" placeholder="Örn: 0" value={ayar.platformSabitUcret ?? ''}
            onChange={(e) => onDegistir({ ...ayar, platformSabitUcret: e.target.value === '' ? 0 : parseFloat(e.target.value) })}
            className="w-full bg-[#120415] border border-purple-700 rounded-lg p-2.5 text-white outline-none focus:border-amber-400" />
        </div>
        <div>
          <label className="text-amber-300 block mb-1 font-semibold">Giriş Ücreti (₺)</label>
          <input type="number" min={0} step="50" placeholder="Örn: 5000" value={ayar.girisUcreti ?? ''}
            onChange={(e) => onDegistir({ ...ayar, girisUcreti: e.target.value === '' ? 0 : parseFloat(e.target.value) })}
            className="w-full bg-[#120415] border border-amber-500/60 rounded-lg p-2.5 text-amber-200 font-bold outline-none focus:border-amber-400" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-3">
          <select value={ayar.girisUcretiDurumu || 'hakedisten_kesilecek'}
            onChange={(e) => onDegistir({ ...ayar, girisUcretiDurumu: e.target.value as GirisUcretiDurumu })}
            className="bg-[#120415] border border-purple-700 rounded-lg px-2.5 py-2 text-white outline-none">
            <option value="hakedisten_kesilecek">Giriş Ücreti: Hakedişten Kesilecek</option>
            <option value="odendi">Giriş Ücreti: Tahsil Edildi (Ödendi)</option>
            <option value="muaf">Giriş Ücreti: Muaf</option>
          </select>
          <label className="inline-flex items-center gap-1.5 text-gray-200 cursor-pointer">
            <input type="checkbox" checked={ayar.aktif_mi !== false}
              onChange={(e) => onDegistir({ ...ayar, aktif_mi: e.target.checked })} className="accent-amber-500" />
            <span>Kural Aktif</span>
          </label>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={onIptal} className="px-3 py-2 rounded-lg bg-purple-950 text-gray-300 hover:text-white flex items-center gap-1 cursor-pointer">
            <X className="w-4 h-4" /> Vazgeç
          </button>
          <button type="button" onClick={onKaydet} disabled={mutfakSeciliMi && !ayar.hedefId}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-purple-950 font-black flex items-center gap-1 cursor-pointer">
            <Check className="w-4 h-4" /> Kaydet
          </button>
        </div>
      </div>
    </div>
  );
};
