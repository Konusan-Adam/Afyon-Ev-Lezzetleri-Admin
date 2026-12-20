import React, { useEffect, useState } from 'react';
import { RefreshCw, RotateCcw, Save } from 'lucide-react';
import {
  VARSAYILAN_TOPLU_SIPARIS_AYARLARI,
  type OlcuKuraliAyari,
  type TopluOlcuBirimi,
  type TopluSiparisAyarlari,
} from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisAyarTipleri';
import { TopluAyarlarMetinKarti } from './TopluAyarlarMetinKarti';
import { TopluAyarlarOperasyonKarti } from './TopluAyarlarOperasyonKarti';
import { TopluAyarlarOlcuKurallariKarti } from './TopluAyarlarOlcuKurallariKarti';
import { TopluAyarlarHazirUrunKarti } from './TopluAyarlarHazirUrunKarti';

interface TopluSiparisAyarlarEkraniProps {
  ayarlar: TopluSiparisAyarlari;
  yukleniyor: boolean;
  kaydediliyor: boolean;
  hata: string | null;
  kayitVarMi: boolean | null;
  onKaydet: (yeni: TopluSiparisAyarlari) => Promise<boolean>;
  onYenile: () => void;
}

export const TopluSiparisAyarlarEkrani: React.FC<TopluSiparisAyarlarEkraniProps> = ({
  ayarlar,
  yukleniyor,
  kaydediliyor,
  hata,
  kayitVarMi,
  onKaydet,
  onYenile,
}) => {
  const [form, setForm] = useState<TopluSiparisAyarlari>(ayarlar);
  const [mesaj, setMesaj] = useState<{ tur: 'basarili' | 'hata'; metin: string } | null>(null);

  useEffect(() => {
    setForm(ayarlar);
  }, [ayarlar]);

  const alanDegistir = <K extends keyof TopluSiparisAyarlari>(
    alan: K,
    deger: TopluSiparisAyarlari[K]
  ) => {
    setForm((onceki) => ({ ...onceki, [alan]: deger }));
  };

  const olcuDegistir = (birim: TopluOlcuBirimi, yeniKural: OlcuKuraliAyari) => {
    setForm((onceki) => ({
      ...onceki,
      olcuKurallari: { ...onceki.olcuKurallari, [birim]: yeniKural },
    }));
  };

  const kaydet = async () => {
    setMesaj(null);
    const ok = await onKaydet(form);
    setMesaj(
      ok
        ? {
            tur: 'basarili',
            metin: 'Ayarlar kaydedildi ve müşteri vitrini ile mutfak kilitlerine anında yansıtıldı.',
          }
        : { tur: 'hata', metin: 'Ayarlar kaydedilirken bir hata oluştu.' }
    );
  };

  const varsayilanaDon = () => {
    setForm(structuredClone(VARSAYILAN_TOPLU_SIPARIS_AYARLARI));
    setMesaj({
      tur: 'basarili',
      metin: 'Varsayılan Afyon ayarları forma yüklendi. Uygulamak için "Ayarları Kaydet"e basın.',
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sticky top-16 z-20">
        <div className="space-y-0.5 text-xs">
          <div className="font-extrabold text-white">
            Canlı Ayar Kaynağı: <span className="font-mono text-amber-300">genel_ayarlar / toplu_siparis_ayarlari</span>
          </div>
          <div className="text-gray-400">
            {kayitVarMi === false
              ? 'Veritabanında henüz kayıt yoktu; varsayılan şablon otomatik hazırlanır.'
              : form.guncellenme_tarihi
              ? `Son güncelleme: ${new Date(form.guncellenme_tarihi).toLocaleString('tr-TR')}`
              : 'Müşteri vitrini ve api.php bu belgeyi canlı okur.'}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onYenile}
            className="px-3 py-2 rounded-xl bg-[#120415] hover:bg-[#270F32] border border-purple-900/70 text-gray-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${yukleniyor ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
          <button
            type="button"
            onClick={varsayilanaDon}
            className="px-3 py-2 rounded-xl bg-[#120415] hover:bg-[#270F32] border border-purple-900/70 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Varsayılan</span>
          </button>
          <button
            type="button"
            disabled={kaydediliyor}
            onClick={() => void kaydet()}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-purple-950 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{kaydediliyor ? 'Kaydediliyor...' : 'Ayarları Kaydet'}</span>
          </button>
        </div>
      </div>

      {(hata || mesaj) && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold border ${
            hata || mesaj?.tur === 'hata'
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
              : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
          }`}
        >
          {hata || mesaj?.metin}
        </div>
      )}

      <TopluAyarlarMetinKarti ayarlar={form} onDegistir={alanDegistir} />
      <TopluAyarlarOperasyonKarti ayarlar={form} onDegistir={alanDegistir} />
      <TopluAyarlarOlcuKurallariKarti olcuKurallari={form.olcuKurallari} onDegistir={olcuDegistir} />
      <TopluAyarlarHazirUrunKarti
        urunler={form.hazirUrunler}
        onDegistir={(liste) => alanDegistir('hazirUrunler', liste)}
      />
    </div>
  );
};
