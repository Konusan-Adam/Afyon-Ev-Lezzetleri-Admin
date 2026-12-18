import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Info,
  Flame,
  Save,
  CheckCircle2,
  RotateCcw,
  Radio,
  Eye
} from 'lucide-react';
import {
  useCanliSistemUyariBandi,
  VurguTipi,
  VARSAYILAN_UYARI_BANDI
} from '@/src/MalzemeCekmeceleri/useCanliSistemUyariBandi';

export const SistemUyariBandiAyarKarti: React.FC = () => {
  const { ayar, yukleniyor, ayariKaydet } = useCanliSistemUyariBandi();

  const [aktifMi, setAktifMi] = useState<boolean>(ayar.aktif_mi);
  const [metin, setMetin] = useState<string>(ayar.metin);
  const [vurguTipi, setVurguTipi] = useState<VurguTipi>(ayar.vurgu_tipi);
  const [kaydediliyor, setKaydediliyor] = useState<boolean>(false);
  const [kaydedildi, setKaydedildi] = useState<boolean>(false);
  const [hataMesaji, setHataMesaji] = useState<string>('');

  useEffect(() => {
    setAktifMi(ayar.aktif_mi);
    setMetin(ayar.metin);
    setVurguTipi(ayar.vurgu_tipi);
  }, [ayar]);

  const kaydetIslemi = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setKaydediliyor(true);
    setHataMesaji('');

    const basarili = await ayariKaydet({
      aktif_mi: aktifMi,
      metin: metin.trim() || VARSAYILAN_UYARI_BANDI.metin,
      vurgu_tipi: vurguTipi,
    });

    setKaydediliyor(false);
    if (basarili) {
      setKaydedildi(true);
      setTimeout(() => setKaydedildi(false), 3500);
    } else {
      setHataMesaji('Veritabanına kaydedilemedi. Bağlantınızı kontrol edip tekrar deneyin.');
    }
  };

  const durumDegistir = async (yeniDurum: boolean) => {
    if (kaydediliyor) return;
    setKaydediliyor(true);
    setHataMesaji('');

    const basarili = await ayariKaydet({
      aktif_mi: yeniDurum,
      metin: metin.trim() || VARSAYILAN_UYARI_BANDI.metin,
      vurgu_tipi: vurguTipi,
    });

    setKaydediliyor(false);
    if (basarili) {
      setAktifMi(yeniDurum);
      setKaydedildi(true);
      setTimeout(() => setKaydedildi(false), 3500);
    } else {
      setAktifMi(ayar.aktif_mi);
      setHataMesaji('Durum veritabanına kaydedilemedi. Lütfen tekrar deneyin.');
    }
  };

  const varsayilanaDon = () => {
    setMetin(VARSAYILAN_UYARI_BANDI.metin);
    setVurguTipi(VARSAYILAN_UYARI_BANDI.vurgu_tipi);
  };

  const vurguRengiGetir = (tip: VurguTipi) => {
    switch (tip) {
      case 'acil':
        return 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white border-red-500';
      case 'bilgi':
        return 'bg-gradient-to-r from-blue-600 via-sky-600 to-blue-700 text-white border-blue-400';
      case 'uyari':
      default:
        return 'bg-gradient-to-r from-amber-600 via-orange-500 to-amber-700 text-white border-amber-400';
    }
  };

  return (
    <div className="bg-[#200A25] border-2 border-amber-500/40 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl relative overflow-hidden">
      {/* Kart Başlığı */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between pb-3 border-b border-purple-950 gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <span className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0 mt-0.5">
            <Radio className="w-4 h-4 animate-pulse" />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="text-sm font-black text-white leading-snug">
                Müşteri Vitrini Kayan Yazı Uyarı / Test Şeridi
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-purple-950 text-purple-300 border border-purple-800 whitespace-nowrap w-fit">
                genel_ayarlar/sistem_uyari_bandi
              </span>
            </div>
            <p className="text-xs text-purple-300 leading-relaxed">
              Açık olduğunda müşteri vitrininin en tepesinde kayan şerit görünür ve ödeme ekranı Test Modu kilidine geçer (gerçek sipariş yerine uyarı modalı açılır).
            </p>
          </div>
        </div>

        {/* Canlı Durum Rozeti */}
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
          {yukleniyor ? (
            <span className="text-[11px] text-purple-400 animate-pulse">Yükleniyor...</span>
          ) : (
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 whitespace-nowrap ${
                ayar.aktif_mi
                  ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300'
                  : 'bg-stone-900 border-stone-700 text-stone-400'
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${ayar.aktif_mi ? 'bg-emerald-400 animate-ping' : 'bg-stone-500'}`} />
              <span>{ayar.aktif_mi ? 'VİTRİNDE YAYINDA' : 'GİZLİ / PASİF'}</span>
            </span>
          )}
        </div>
      </div>

      {/* Canlı Önizleme Kutusu */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-gray-400 font-bold">
          <span className="flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Müşteriye Görünecek Canlı Önizleme:</span>
          </span>
          {!aktifMi && (
            <span className="text-[11px] text-amber-400/80 font-normal">
              (Şu an yayında değil, kaydedildiğinde gizli kalacak)
            </span>
          )}
        </div>

        <div
          className={`w-full py-2 px-3 sm:px-4 rounded-xl border text-xs font-bold shadow-sm transition-all overflow-hidden flex items-center gap-2 ${vurguRengiGetir(
            vurguTipi
          )} ${!aktifMi ? 'opacity-60 saturate-75' : ''}`}
        >
          <span className="p-1 rounded-full bg-white/20 shrink-0">
            {vurguTipi === 'acil' && <Flame className="w-3.5 h-3.5" />}
            {vurguTipi === 'bilgi' && <Info className="w-3.5 h-3.5" />}
            {vurguTipi === 'uyari' && <AlertTriangle className="w-3.5 h-3.5" />}
          </span>
          <div className="flex-1 overflow-hidden whitespace-nowrap">
            <span className="inline-block tracking-wide font-extrabold">{metin || VARSAYILAN_UYARI_BANDI.metin}</span>
          </div>
          <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded bg-black/20 shrink-0">
            {vurguTipi}
          </span>
        </div>
      </div>

      {/* Kontrol Alanı (Toggle & Form) */}
      <form onSubmit={kaydetIslemi} className="space-y-4 pt-1">
        {/* 1. Toggle Switch: aktif_mi */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#14061A] p-3.5 rounded-xl border border-purple-900/60">
          <div className="min-w-0 flex-1 space-y-0.5">
            <span className="text-xs font-bold text-white block leading-snug">
              Uyarı Bandı & Test Modu Kilidini Yayına Al (aktif_mi)
            </span>
            <span className="text-[11px] text-purple-300 leading-relaxed block">
              Açıkken vitrin üstünde bant gösterilir ve ödeme ekranında gerçek sipariş alınmaz; kapatıldığında bant gizlenir ve gerçek sipariş açılır.
            </span>
          </div>

          <label className={`inline-flex items-center gap-2.5 shrink-0 select-none self-start sm:self-center ${kaydediliyor ? 'opacity-60 cursor-wait' : 'cursor-pointer'}`}>
            <span className="relative inline-flex w-12 h-6 shrink-0">
              <input
                type="checkbox"
                checked={aktifMi}
                disabled={kaydediliyor}
                onChange={(e) => {
                  void durumDegistir(e.target.checked);
                }}
                className="sr-only peer"
              />
              <span className="block w-12 h-6 rounded-full bg-purple-950 border border-purple-800 transition-colors peer-checked:bg-emerald-500 peer-checked:border-emerald-400" />
              <span className="pointer-events-none absolute top-[3px] left-[3px] w-[18px] h-[18px] rounded-full bg-white shadow transition-transform peer-checked:translate-x-[24px]" />
            </span>
            <span className="text-xs font-black text-amber-300 whitespace-nowrap">
              {kaydediliyor ? 'KAYDEDİLİYOR...' : aktifMi ? 'AÇIK (YAYINDA)' : 'KAPALI (GİZLİ)'}
            </span>
          </label>
        </div>

        {/* 2. Kayan Yazı Metni (metin) */}
        <div className="space-y-1.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <label className="text-xs font-bold text-gray-200">
              Kayan Yazıda Gösterilecek Metin:
            </label>
            <button
              type="button"
              onClick={varsayilanaDon}
              className="text-[11px] text-amber-400 hover:text-amber-300 font-bold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>Varsayılan Test Metnini Geri Getir</span>
            </button>
          </div>
          <input
            type="text"
            value={metin}
            onChange={(e) => setMetin(e.target.value)}
            placeholder="Kayan yazıda gösterilecek duyuru veya test metnini giriniz..."
            className="w-full bg-[#14061A] border border-purple-900/80 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400 transition-colors"
          />
        </div>

        {/* 3. Vurgu Tipi Seçimi (vurgu_tipi) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-200 block">
            Vurgu & Renk Tipi (vurgu_tipi):
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => setVurguTipi('uyari')}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                vurguTipi === 'uyari'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-md ring-1 ring-amber-400/50'
                  : 'bg-[#14061A] border-purple-900/60 text-gray-400 hover:text-white'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="text-left">
                <div className="text-white font-extrabold text-[11px]">Uyarı (Turuncu/Amber)</div>
                <div className="text-[10px] text-gray-400">CANLI TEST YAYINI</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setVurguTipi('bilgi')}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                vurguTipi === 'bilgi'
                  ? 'bg-blue-500/20 border-blue-400 text-blue-300 shadow-md ring-1 ring-blue-400/50'
                  : 'bg-[#14061A] border-purple-900/60 text-gray-400 hover:text-white'
              }`}
            >
              <Info className="w-4 h-4 text-blue-400 shrink-0" />
              <div className="text-left">
                <div className="text-white font-extrabold text-[11px]">Bilgi (Mavi)</div>
                <div className="text-[10px] text-gray-400">SİSTEM BİLGİLENDİRMESİ</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setVurguTipi('acil')}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                vurguTipi === 'acil'
                  ? 'bg-red-500/20 border-red-400 text-red-300 shadow-md ring-1 ring-red-400/50'
                  : 'bg-[#14061A] border-purple-900/60 text-gray-400 hover:text-white'
              }`}
            >
              <Flame className="w-4 h-4 text-red-400 shrink-0" />
              <div className="text-left">
                <div className="text-white font-extrabold text-[11px]">Acil (Kırmızı)</div>
                <div className="text-[10px] text-gray-400">ACİL SİSTEM BİLDİRİMİ</div>
              </div>
            </button>
          </div>
        </div>

        {/* Kaydetme Butonu & Başarı Bildirimi */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="text-[11px] text-purple-400">
            {ayar.guncellenme_tarihi && (
              <span>
                Son Kayıt: {new Date(ayar.guncellenme_tarihi).toLocaleString('tr-TR')}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hataMesaji && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400">
                <AlertTriangle className="w-4 h-4" />
                <span>{hataMesaji}</span>
              </span>
            )}
            {kaydedildi && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4" />
                <span>Veritabanına Kaydedildi!</span>
              </span>
            )}

            <button
              type="submit"
              disabled={kaydediliyor}
              className="w-full sm:w-auto justify-center px-5 py-2.5 sm:py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-purple-950 font-black text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>{kaydediliyor ? 'Kaydediliyor...' : 'Uyarı Şeridini Kaydet'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
