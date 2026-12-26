import React, { useEffect, useState } from 'react';
import { Power, Save, RotateCcw, RefreshCw, CheckCircle2, AlertTriangle, Clock, Percent } from 'lucide-react';
import {
  VARSAYILAN_YEMEK_ABONELIGI_AYARLARI,
  type YemekAboneligiAyarlari,
} from '@/src/MalzemeCekmeceleri/YemekAboneligi/yemekAboneligiTipleri';

interface AbonelikAyarlarKartiProps {
  ayarlar: YemekAboneligiAyarlari;
  yukleniyor: boolean;
  kaydediliyor: boolean;
  kayitDurumu: 'yok' | 'var' | 'otomatik_olusturuldu';
  hata: string | null;
  onKaydet: (yeni: YemekAboneligiAyarlari) => Promise<boolean>;
  onYenile: () => void;
}

export const AbonelikAyarlarKarti: React.FC<AbonelikAyarlarKartiProps> = ({
  ayarlar,
  yukleniyor,
  kaydediliyor,
  kayitDurumu,
  hata,
  onKaydet,
  onYenile,
}) => {
  const [form, setForm] = useState<YemekAboneligiAyarlari>(ayarlar);
  const [bildirim, setBildirim] = useState<{ tur: 'basarili' | 'hata'; metin: string } | null>(null);

  useEffect(() => {
    setForm(ayarlar);
  }, [ayarlar]);

  const modulAnahtariDegistir = async () => {
    if (kaydediliyor || yukleniyor) return;
    setBildirim(null);
    const yeni = { ...form, aktif_mi: !form.aktif_mi };
    setForm(yeni);
    const ok = await onKaydet(yeni);
    setBildirim(
      ok
        ? {
            tur: 'basarili',
            metin: yeni.aktif_mi
              ? 'Yemek Aboneliği Modülü AÇILDI. Müşteri Vitrini, Müşteri Paneli ve API yeni abonelik kabul ediyor.'
              : 'Yemek Aboneliği Modülü KAPATILDI. Vitrin kartları, müşteri sekmesi ve yeni abonelik açılışı anında durduruldu.',
          }
        : { tur: 'hata', metin: 'Modül durumu veritabanına kaydedilemedi.' }
    );
  };

  const kurallariKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setBildirim(null);
    const ok = await onKaydet(form);
    setBildirim(
      ok
        ? { tur: 'basarili', metin: 'Abonelik kuralları ve vitrin metinleri kaydedildi.' }
        : { tur: 'hata', metin: 'Kurallar kaydedilirken hata oluştu.' }
    );
  };

  const varsayilanaDon = () => {
    setForm({ ...VARSAYILAN_YEMEK_ABONELIGI_AYARLARI, aktif_mi: form.aktif_mi });
    setBildirim({
      tur: 'basarili',
      metin: 'Varsayılan değerler forma yüklendi. Kalıcı olması için "Kuralları Kaydet"e basın.',
    });
  };

  return (
    <div className="space-y-4">
      {/* Üst Ana Modül Anahtarı (Açık / Kapalı) */}
      <div
        className={`rounded-2xl p-4 sm:p-5 border-2 transition-colors ${
          form.aktif_mi
            ? 'bg-emerald-950/25 border-emerald-500/45'
            : 'bg-rose-950/35 border-rose-500/55'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-white">
                Yemek Aboneliği Modülü (Açık / Kapalı)
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase ${
                  form.aktif_mi
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {form.aktif_mi ? 'AÇIK' : 'KAPALI'}
              </span>
            </div>
            <p className="text-xs text-purple-200/80">
              Kaynak: <span className="font-mono text-amber-300">genel_ayarlar / yemek_aboneligi_ayarlari</span>
              {kayitDurumu === 'otomatik_olusturuldu' && ' • Varsayılan kayıt otomatik oluşturuldu'}
              {form.guncellenme_tarihi &&
                ` • Son güncelleme: ${new Date(form.guncellenme_tarihi).toLocaleString('tr-TR')}`}
            </p>
            <p className="text-xs text-gray-300">
              Kapatıldığında Müşteri Vitrini kartları, Müşteri Paneli sekmesi ve <span className="font-mono text-amber-300">abonelik_programi_olustur</span> yeni abonelik açılışını anında kapatır.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onYenile}
              disabled={yukleniyor}
              className="px-3 py-2.5 rounded-xl bg-[#180A1F] hover:bg-[#270F32] border border-purple-800/70 text-xs font-bold text-gray-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${yukleniyor ? 'animate-spin' : ''}`} />
              <span>Yenile</span>
            </button>
            <button
              type="button"
              disabled={kaydediliyor || yukleniyor}
              onClick={modulAnahtariDegistir}
              className={`px-5 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50 ${
                form.aktif_mi
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-purple-950'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>{form.aktif_mi ? 'Modülü Kapat' : 'Modülü Aç'}</span>
            </button>
          </div>
        </div>
      </div>

      {(bildirim || hata) && (
        <div
          className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
            hata || bildirim?.tur === 'hata'
              ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
              : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
          }`}
        >
          {hata || bildirim?.tur === 'hata' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{hata || bildirim?.metin}</span>
        </div>
      )}

      {/* Kural ve Vitrin Ayarları Formu */}
      <form
        onSubmit={kurallariKaydet}
        className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-purple-200">Vitrin Kart Başlığı</span>
            <input
              type="text"
              value={form.kartBaslik}
              onChange={(e) => setForm((p) => ({ ...p, kartBaslik: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl bg-[#120415] border border-purple-800/70 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-purple-200 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              Gün Dondurma / Erteleme Saat Sınırı
            </span>
            <input
              type="number"
              min={0}
              max={168}
              value={form.dondurma_saat_siniri}
              onChange={(e) =>
                setForm((p) => ({ ...p, dondurma_saat_siniri: Number(e.target.value) || 0 }))
              }
              className="w-full px-3 py-2.5 rounded-xl bg-[#120415] border border-purple-800/70 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-bold text-purple-200">Vitrin Kart Alt Başlığı</span>
          <textarea
            rows={2}
            value={form.kartAltBaslik}
            onChange={(e) => setForm((p) => ({ ...p, kartAltBaslik: e.target.value }))}
            className="w-full px-3 py-2.5 rounded-xl bg-[#120415] border border-purple-800/70 text-sm text-white focus:outline-none focus:border-amber-400 resize-none"
          />
        </label>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-purple-200">Min. Öğün Sayısı</span>
            <input
              type="number"
              min={1}
              max={60}
              value={form.min_ogun}
              onChange={(e) => setForm((p) => ({ ...p, min_ogun: Number(e.target.value) || 1 }))}
              className="w-full px-3 py-2.5 rounded-xl bg-[#120415] border border-purple-800/70 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-purple-200">Maks. Öğün Sayısı</span>
            <input
              type="number"
              min={1}
              max={90}
              value={form.maks_ogun}
              onChange={(e) => setForm((p) => ({ ...p, maks_ogun: Number(e.target.value) || 30 }))}
              className="w-full px-3 py-2.5 rounded-xl bg-[#120415] border border-purple-800/70 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-purple-200 flex items-center gap-1">
              <Percent className="w-3.5 h-3.5 text-emerald-400" />
              5+ Öğün İndirim (%)
            </span>
            <input
              type="number"
              min={0}
              max={75}
              value={form.indirim_5_oran}
              onChange={(e) =>
                setForm((p) => ({ ...p, indirim_5_oran: Number(e.target.value) || 0 }))
              }
              className="w-full px-3 py-2.5 rounded-xl bg-[#120415] border border-purple-800/70 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-purple-200 flex items-center gap-1">
              <Percent className="w-3.5 h-3.5 text-amber-400" />
              10+ Öğün İndirim (%)
            </span>
            <input
              type="number"
              min={0}
              max={75}
              value={form.indirim_10_oran}
              onChange={(e) =>
                setForm((p) => ({ ...p, indirim_10_oran: Number(e.target.value) || 0 }))
              }
              className="w-full px-3 py-2.5 rounded-xl bg-[#120415] border border-purple-800/70 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-purple-900/50">
          <button
            type="button"
            onClick={varsayilanaDon}
            className="px-3.5 py-2.5 rounded-xl bg-[#120415] hover:bg-[#270F32] border border-purple-800/70 text-gray-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Varsayılana Dön</span>
          </button>
          <button
            type="submit"
            disabled={kaydediliyor}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-purple-950 font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{kaydediliyor ? 'Kaydediliyor...' : 'Kuralları Kaydet'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
