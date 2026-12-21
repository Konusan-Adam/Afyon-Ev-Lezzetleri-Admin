import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import {
  TOPLU_DURUM_SECENEKLERI,
  type TopluSiparisDurumu,
  type TopluSiparisTalebi,
  type TopluTalepGuncellemeVerisi,
} from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisTipleri';

interface TopluTalepDuzenlemeSatiriProps {
  talep: TopluSiparisTalebi;
  odemeOnayliMi: boolean;
  onGuncelle: (talepId: string, bilgi: TopluTalepGuncellemeVerisi) => Promise<boolean>;
}

export const TopluTalepDuzenlemeSatiri: React.FC<TopluTalepDuzenlemeSatiriProps> = ({
  talep,
  odemeOnayliMi,
  onGuncelle,
}) => {
  const [durum, setDurum] = useState<TopluSiparisDurumu>(talep.durum);
  const [birimFiyat, setBirimFiyat] = useState<number>(talep.birim_fiyat);
  const [toplamTutar, setToplamTutar] = useState<number>(talep.toplam_tutar);
  const [teslimTarihi, setTeslimTarihi] = useState<string>(talep.teslim_tarihi);
  const [teslimSaati, setTeslimSaati] = useState<string>(talep.teslim_saati);
  const [komisyonOrani, setKomisyonOrani] = useState<number>(talep.komisyon_orani);
  const [notlar, setNotlar] = useState<string>(talep.notlar || '');
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [bildirim, setBildirim] = useState<{ tur: 'basarili' | 'hata'; metin: string } | null>(null);

  useEffect(() => {
    setDurum(talep.durum);
    setBirimFiyat(talep.birim_fiyat);
    setToplamTutar(talep.toplam_tutar);
    setTeslimTarihi(talep.teslim_tarihi);
    setTeslimSaati(talep.teslim_saati);
    setKomisyonOrani(talep.komisyon_orani);
    setNotlar(talep.notlar || '');
  }, [
    talep.durum,
    talep.birim_fiyat,
    talep.toplam_tutar,
    talep.teslim_tarihi,
    talep.teslim_saati,
    talep.komisyon_orani,
    talep.notlar,
  ]);

  const inputSinifi =
    'w-full bg-[#120415] border border-purple-800/70 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400';

  const kaydet = async () => {
    setBildirim(null);
    if (!odemeOnayliMi && (durum === 'uretimde' || durum === 'teslim_edildi')) {
      setBildirim({
        tur: 'hata',
        metin: 'Ödeme onayı verilmeden talep Üretimde veya Teslim Edildi durumuna alınamaz.',
      });
      return;
    }
    setKaydediliyor(true);
    const ok = await onGuncelle(talep.id, {
      durum,
      birim_fiyat: Math.max(0, Number(birimFiyat || 0)),
      toplam_tutar: Math.max(0, Number(toplamTutar || 0)),
      teslim_tarihi: teslimTarihi.trim(),
      teslim_saati: teslimSaati.trim(),
      komisyon_orani: Math.min(100, Math.max(0, Number(komisyonOrani || 0))),
      notlar: notlar.trim(),
    });
    setKaydediliyor(false);
    setBildirim(
      ok
        ? { tur: 'basarili', metin: 'Talep alanları kaydedildi.' }
        : { tur: 'hata', metin: 'Güncelleme kaydedilemedi.' }
    );
  };

  return (
    <div className="pt-3 border-t border-purple-950/70 space-y-2.5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
        <label className="space-y-1">
          <span className="text-[10px] text-gray-400 font-semibold">Durum</span>
          <select
            value={durum}
            onChange={(e) => setDurum(e.target.value as TopluSiparisDurumu)}
            className={inputSinifi}
          >
            {TOPLU_DURUM_SECENEKLERI.map((d) => {
              const kilitli =
                !odemeOnayliMi && (d.id === 'uretimde' || d.id === 'teslim_edildi');
              return (
                <option key={d.id} value={d.id} disabled={kilitli}>
                  {d.etiket}{kilitli ? ' (Ödeme Gerekli)' : ''}
                </option>
              );
            })}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[10px] text-gray-400 font-semibold">Birim Fiyat (₺)</span>
          <input
            type="number"
            min={0}
            step="0.5"
            value={birimFiyat}
            onChange={(e) => {
              const yeni = Math.max(0, Number(e.target.value) || 0);
              setBirimFiyat(yeni);
              setToplamTutar(Number((yeni * talep.toplam_miktar + talep.teslimat_ucreti).toFixed(2)));
            }}
            className={`${inputSinifi} tabular-nums`}
          />
        </label>

        <label className="space-y-1">
          <span className="text-[10px] text-gray-400 font-semibold">Toplam Tutar (₺)</span>
          <input
            type="number"
            min={0}
            step="0.5"
            value={toplamTutar}
            onChange={(e) => setToplamTutar(Math.max(0, Number(e.target.value) || 0))}
            className={`${inputSinifi} tabular-nums`}
          />
        </label>

        <label className="space-y-1">
          <span className="text-[10px] text-gray-400 font-semibold">Komisyon (%)</span>
          <input
            type="number"
            min={0}
            max={100}
            step="0.5"
            value={komisyonOrani}
            onChange={(e) =>
              setKomisyonOrani(Math.min(100, Math.max(0, Number(e.target.value) || 0)))
            }
            className={`${inputSinifi} tabular-nums`}
          />
        </label>

        <label className="space-y-1">
          <span className="text-[10px] text-gray-400 font-semibold">Teslim Tarihi</span>
          <input
            type="text"
            value={teslimTarihi}
            onChange={(e) => setTeslimTarihi(e.target.value)}
            placeholder="24.12.2026"
            className={inputSinifi}
          />
        </label>

        <label className="space-y-1">
          <span className="text-[10px] text-gray-400 font-semibold">Teslim Saati</span>
          <input
            type="text"
            value={teslimSaati}
            onChange={(e) => setTeslimSaati(e.target.value)}
            placeholder="13:00 - 15:00"
            className={inputSinifi}
          />
        </label>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end gap-2 text-xs">
        <label className="flex-1 space-y-1">
          <span className="text-[10px] text-gray-400 font-semibold">Patron / Talep Notları</span>
          <input
            type="text"
            value={notlar}
            onChange={(e) => setNotlar(e.target.value)}
            placeholder="Özel paketleme, teslimat veya mutfak yönlendirme notu..."
            className={inputSinifi}
          />
        </label>

        <button
          type="button"
          disabled={kaydediliyor}
          onClick={() => void kaydet()}
          className="px-4 py-1.5 rounded-xl bg-purple-900 hover:bg-purple-800 border border-purple-600/60 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5 text-amber-300" />
          <span>{kaydediliyor ? 'Kaydediliyor...' : 'Talebi Güncelle'}</span>
        </button>
      </div>

      {bildirim && (
        <p className={`text-[11px] font-semibold ${bildirim.tur === 'basarili' ? 'text-emerald-400' : 'text-rose-400'}`}>
          {bildirim.metin}
        </p>
      )}
    </div>
  );
};
