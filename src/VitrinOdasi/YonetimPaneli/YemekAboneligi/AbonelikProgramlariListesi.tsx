import React, { useMemo, useState } from 'react';
import { RefreshCw, Search, AlertTriangle } from 'lucide-react';
import type {
  AbonelikDurumu,
  AbonelikProgrami,
  PatronMudahaleDurumu,
} from '@/src/MalzemeCekmeceleri/YemekAboneligi/yemekAboneligiTipleri';
import { AbonelikProgramKarti } from './AbonelikProgramKarti';

interface AbonelikProgramlariListesiProps {
  programlar: AbonelikProgrami[];
  yukleniyor: boolean;
  hata: string | null;
  guncellenenProgramId: string | null;
  onYenile: () => void;
  onDurumGuncelle: (
    programId: string,
    durum: PatronMudahaleDurumu,
    mutfakNotu: string
  ) => Promise<{ basarili: boolean; mesaj: string }>;
}

const DURUM_FILTRELERI: { kimlik: 'tumu' | AbonelikDurumu; etiket: string }[] = [
  { kimlik: 'tumu', etiket: 'Tümü' },
  { kimlik: 'mutfak_onayi_bekliyor', etiket: 'Mutfak Onayı Bekliyor' },
  { kimlik: 'odeme_bekliyor', etiket: 'Ödeme Bekliyor' },
  { kimlik: 'aktif', etiket: 'Aktif' },
  { kimlik: 'tamamlandi', etiket: 'Tamamlandı' },
  { kimlik: 'reddedildi', etiket: 'Reddedildi' },
  { kimlik: 'iptal', etiket: 'İptal' },
];

export const AbonelikProgramlariListesi: React.FC<AbonelikProgramlariListesiProps> = ({
  programlar,
  yukleniyor,
  hata,
  guncellenenProgramId,
  onYenile,
  onDurumGuncelle,
}) => {
  const [seciliDurum, setSeciliDurum] = useState<'tumu' | AbonelikDurumu>('tumu');
  const [arama, setArama] = useState('');

  const sayilar = useMemo(() => {
    const harita: Record<string, number> = { tumu: programlar.length };
    for (const p of programlar) {
      harita[p.durum] = (harita[p.durum] || 0) + 1;
    }
    return harita;
  }, [programlar]);

  const suzulmusListe = useMemo(() => {
    const aranan = arama.trim().toLocaleLowerCase('tr-TR');
    return programlar.filter((p) => {
      if (seciliDurum !== 'tumu' && p.durum !== seciliDurum) return false;
      if (!aranan) return true;
      const birlesik = `${p.id} ${p.program_kodu || ''} ${p.musteri_adi} ${p.mutfak_adi} ${p.musteri_telefon || ''}`.toLocaleLowerCase('tr-TR');
      return birlesik.includes(aranan);
    });
  }, [programlar, seciliDurum, arama]);

  return (
    <div className="space-y-4">
      <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="Müşteri, mutfak veya program kodu ile ara..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#120415] border border-purple-900/70 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
            />
          </div>
          <button
            type="button"
            onClick={onYenile}
            disabled={yukleniyor}
            className="px-3.5 py-2 rounded-xl bg-[#120415] hover:bg-[#270F32] border border-purple-800/70 text-xs font-bold text-gray-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${yukleniyor ? 'animate-spin' : ''}`} />
            <span>Programları Yenile</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {DURUM_FILTRELERI.map((f) => {
            const aktif = seciliDurum === f.kimlik;
            return (
              <button
                key={f.kimlik}
                type="button"
                onClick={() => setSeciliDurum(f.kimlik)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-colors ${
                  aktif
                    ? 'bg-amber-500 text-purple-950 font-black'
                    : 'bg-[#120415] text-gray-300 hover:text-white border border-purple-900/60'
                }`}
              >
                {f.etiket} ({sayilar[f.kimlik] || 0})
              </button>
            );
          })}
        </div>
      </div>

      {hata && (
        <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{hata}</span>
        </div>
      )}

      {yukleniyor && programlar.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#180A1F] border border-[#3E1646] text-center text-xs text-purple-200">
          Abonelik programları yükleniyor...
        </div>
      ) : suzulmusListe.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#180A1F] border border-[#3E1646] text-center text-sm text-gray-400">
          Seçili filtreye uygun kişisel yemek aboneliği programı bulunamadı.
        </div>
      ) : (
        <div className="space-y-3">
          {suzulmusListe.map((program) => (
            <AbonelikProgramKarti
              key={program.id}
              program={program}
              islemde={guncellenenProgramId === program.id}
              onDurumGuncelle={onDurumGuncelle}
            />
          ))}
        </div>
      )}
    </div>
  );
};
