import React, { useState, useEffect, useRef } from 'react';
import {
  Power,
  Save,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Package,
  Truck,
  Phone,
  Megaphone,
  ArrowRight,
  EyeOff,
} from 'lucide-react';
import { useToptanAyarlari } from '@/src/MalzemeCekmeceleri/ToptanKiler/useToptanAyarlari';
import { type ToptanAyarlari } from '@/src/MalzemeCekmeceleri/ToptanKiler/toptanTipleri';

export const ToptanAyarKarti: React.FC = () => {
  const {
    ayar,
    yukleniyor,
    kaydediliyor,
    hata,
    bildirim,
    ayariKaydet,
    varsayilanaSifirla,
    yenile,
  } = useToptanAyarlari();

  const [yerel, setYerel] = useState<ToptanAyarlari>(ayar);
  const duzenlendiRef = useRef<boolean>(false);

  useEffect(() => {
    if (!duzenlendiRef.current) {
      setYerel(ayar);
    }
  }, [ayar]);

  const alanGuncelle = <K extends keyof ToptanAyarlari>(
    alan: K,
    deger: ToptanAyarlari[K]
  ) => {
    duzenlendiRef.current = true;
    setYerel((onceki) => ({ ...onceki, [alan]: deger }));
  };

  const degisiklikVar =
    yerel.aktif_mi !== ayar.aktif_mi ||
    yerel.header_serit_aktif !== ayar.header_serit_aktif ||
    yerel.header_serit_baslik !== ayar.header_serit_baslik ||
    yerel.header_serit_alt_metin !== ayar.header_serit_alt_metin ||
    yerel.header_buton_metni !== ayar.header_buton_metni ||
    yerel.sayfa_baslik !== ayar.sayfa_baslik ||
    yerel.sayfa_alt_baslik !== ayar.sayfa_alt_baslik ||
    yerel.teslimat_gunu_etiketi !== ayar.teslimat_gunu_etiketi ||
    yerel.son_talep_etiketi !== ayar.son_talep_etiketi ||
    yerel.teslimat_notu !== ayar.teslimat_notu ||
    yerel.whatsapp_numarasi !== ayar.whatsapp_numarasi ||
    yerel.min_siparis_notu !== ayar.min_siparis_notu;

  const hizliAnahtarDegistir = async (alan: 'aktif_mi' | 'header_serit_aktif') => {
    if (kaydediliyor || yukleniyor) return;
    const guncel = { ...yerel, [alan]: !yerel[alan] };
    setYerel(guncel);
    const mesaj =
      alan === 'aktif_mi'
        ? guncel.aktif_mi
          ? 'Toptan Kiler (/toptan) modülü vitrinde AÇILDI.'
          : 'Toptan Kiler (/toptan) modülü vitrinde KAPATILDI.'
        : guncel.header_serit_aktif
        ? 'Header Toptan Kiler üst şeridi AÇILDI.'
        : 'Header Toptan Kiler üst şeridi GİZLENDİ.';

    const sonuc = await ayariKaydet(guncel, mesaj);
    if (sonuc.basarili) {
      duzenlendiRef.current = false;
    } else {
      setYerel(ayar);
    }
  };

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    const sonuc = await ayariKaydet(yerel);
    if (sonuc.basarili) {
      duzenlendiRef.current = false;
    }
  };

  const sifirla = async () => {
    const sonuc = await varsayilanaSifirla();
    if (sonuc.basarili) {
      duzenlendiRef.current = false;
    }
  };

  const elleYenile = async () => {
    duzenlendiRef.current = false;
    await yenile();
  };

  return (
    <div className="bg-[#1C0722] border border-[#3E1646] rounded-3xl p-4 sm:p-6 space-y-5 shadow-2xl">
      {/* Üst Başlık ve Hızlı İşlemler */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#34113B]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Package className="w-5 h-5 text-amber-400 shrink-0" />
            <h3 className="text-base sm:text-lg font-black text-white">
              Toptan Kiler Genel Ayarları & Modül Şalteri
            </h3>
            {degisiklikVar && (
              <span className="text-[11px] text-amber-300 font-bold">
                • Kaydedilmemiş değişiklik var
              </span>
            )}
          </div>
          <p className="text-xs text-purple-200/80">
            Belge:{' '}
            <span className="font-mono text-amber-300">
              genel_ayarlar / toptan_ayarlari
            </span>
            {ayar.guncellenme_tarihi &&
              ` • Son kayıt: ${new Date(ayar.guncellenme_tarihi).toLocaleString('tr-TR')}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void elleYenile()}
            disabled={yukleniyor || kaydediliyor}
            className="px-3 py-2 rounded-xl bg-[#14061A] hover:bg-[#240B2E] border border-purple-800/60 text-xs font-bold text-gray-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${yukleniyor ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
          <button
            type="button"
            onClick={() => void sifirla()}
            disabled={yukleniyor || kaydediliyor}
            className="px-3.5 py-2 rounded-xl bg-purple-950/70 hover:bg-purple-900/80 border border-purple-700/60 text-xs font-bold text-purple-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Varsayılana Sıfırla</span>
          </button>
        </div>
      </div>

      {hata && (
        <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{hata}</span>
        </div>
      )}

      {bildirim && (
        <div
          className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
            bildirim.tur === 'hata'
              ? 'bg-rose-950/70 border-rose-500/60 text-rose-200'
              : 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
          }`}
        >
          {bildirim.tur === 'hata' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{bildirim.metin}</span>
        </div>
      )}

      {/* Tek Tuş Şalterler */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => void hizliAnahtarDegistir('aktif_mi')}
          disabled={yukleniyor || kaydediliyor}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 disabled:opacity-50 ${
            yerel.aktif_mi
              ? 'bg-emerald-950/35 border-emerald-500/50'
              : 'bg-rose-950/35 border-rose-500/50'
          }`}
        >
          <div>
            <p className="text-xs font-black text-white flex items-center gap-2">
              <Power
                className={`w-4 h-4 ${yerel.aktif_mi ? 'text-emerald-400' : 'text-rose-400'}`}
              />
              <span>Toptan Kiler Modülü (/toptan)</span>
            </p>
            <p className="text-[11px] text-gray-300 mt-1">
              {yerel.aktif_mi
                ? 'Vitrinde /toptan sayfası ve ürün listesi şu an AÇIK.'
                : 'Modül KAPALI — /toptan sayfası geçici olarak devre dışı.'}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-xl text-[11px] font-black shrink-0 ${
              yerel.aktif_mi
                ? 'bg-emerald-500 text-emerald-950'
                : 'bg-rose-500 text-white'
            }`}
          >
            {yerel.aktif_mi ? 'AÇIK' : 'KAPALI'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => void hizliAnahtarDegistir('header_serit_aktif')}
          disabled={yukleniyor || kaydediliyor}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 disabled:opacity-50 ${
            yerel.header_serit_aktif
              ? 'bg-amber-950/35 border-amber-500/50'
              : 'bg-[#14061A] border-purple-900/60'
          }`}
        >
          <div>
            <p className="text-xs font-black text-white flex items-center gap-2">
              {yerel.header_serit_aktif ? (
                <Megaphone className="w-4 h-4 text-amber-400" />
              ) : (
                <EyeOff className="w-4 h-4 text-gray-400" />
              )}
              <span>Header Üst Şerit Bandı</span>
            </p>
            <p className="text-[11px] text-gray-300 mt-1">
              {yerel.header_serit_aktif
                ? 'Masaüstü ve mobil header üst şeridi GÖRÜNÜR.'
                : 'Header üst şeridi şu an GİZLİ.'}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-xl text-[11px] font-black shrink-0 ${
              yerel.header_serit_aktif
                ? 'bg-amber-500 text-purple-950'
                : 'bg-purple-950 text-gray-300 border border-purple-800/60'
            }`}
          >
            {yerel.header_serit_aktif ? 'GÖRÜNÜR' : 'GİZLİ'}
          </span>
        </button>
      </div>

      {/* Canlı Header Şeridi Önizlemesi */}
      <div className="rounded-2xl bg-[#130618] border border-amber-500/30 p-3.5 space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
          Header Üst Şerit Önizleme {!yerel.header_serit_aktif && '(Şu An Gizli)'}
        </span>
        <div
          className={`rounded-xl bg-gradient-to-r from-[#2D0E36] via-[#22092B] to-[#3A190B] border border-amber-500/35 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            !yerel.header_serit_aktif ? 'opacity-45' : ''
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-black text-amber-300 truncate">
              {yerel.header_serit_baslik || 'Toptan Kiler · Un, Yağ, Şeker'}
            </div>
            <div className="text-[11px] text-purple-100/85 line-clamp-1">
              {yerel.header_serit_alt_metin || 'Haftalık toptan kiler avantajları'}
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 text-purple-950 font-black text-[11px] shrink-0 w-fit">
            <span>{yerel.header_buton_metni || 'Listeyi Gör'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Ayar Formu */}
      <form onSubmit={kaydet} className="space-y-5 text-xs">
        {/* Header Şerit Metinleri */}
        <div className="p-4 rounded-2xl bg-[#14061A] border border-purple-900/60 space-y-3">
          <h4 className="font-black text-amber-300 text-xs flex items-center gap-1.5">
            <Megaphone className="w-4 h-4" />
            <span>Header Üst Şerit Metinleri</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-gray-300 font-semibold block mb-1">
                Header Şerit Başlığı
              </label>
              <input
                type="text"
                value={yerel.header_serit_baslik}
                onChange={(e) => alanGuncelle('header_serit_baslik', e.target.value)}
                placeholder="Örn: Toptan Kiler · Un, Yağ, Şeker"
                className="w-full bg-[#1C0722] border border-purple-900/70 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="text-gray-300 font-semibold block mb-1">
                Header Buton Metni
              </label>
              <input
                type="text"
                value={yerel.header_buton_metni}
                onChange={(e) => alanGuncelle('header_buton_metni', e.target.value)}
                placeholder="Örn: Listeyi Gör"
                className="w-full bg-[#1C0722] border border-purple-900/70 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-gray-300 font-semibold block mb-1">
                Header Şerit Alt Metni
              </label>
              <input
                type="text"
                value={yerel.header_serit_alt_metin}
                onChange={(e) => alanGuncelle('header_serit_alt_metin', e.target.value)}
                placeholder="Örn: Çuval un, teneke yağ ve temel kilerde haftalık toptan fiyatlar"
                className="w-full bg-[#1C0722] border border-purple-900/70 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
              />
            </div>
          </div>
        </div>

        {/* Sayfa Başlığı & Teslimat / WhatsApp Bilgileri */}
        <div className="p-4 rounded-2xl bg-[#14061A] border border-purple-900/60 space-y-3">
          <h4 className="font-black text-emerald-300 text-xs flex items-center gap-1.5">
            <Truck className="w-4 h-4" />
            <span>Sayfa Başlıkları, Teslimat Takvimi & WhatsApp Talebi</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-gray-300 font-semibold block mb-1">
                Sayfa Başlığı
              </label>
              <input
                type="text"
                value={yerel.sayfa_baslik}
                onChange={(e) => alanGuncelle('sayfa_baslik', e.target.value)}
                className="w-full bg-[#1C0722] border border-purple-900/70 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="text-gray-300 font-semibold block mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <span>Direkt WhatsApp Numarası</span>
              </label>
              <input
                type="text"
                value={yerel.whatsapp_numarasi}
                onChange={(e) => alanGuncelle('whatsapp_numarasi', e.target.value)}
                placeholder="Örn: 905XXXXXXXXX"
                className="w-full bg-[#1C0722] border border-emerald-700/60 rounded-xl px-3 py-2 text-emerald-300 font-mono outline-none focus:border-emerald-400"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-gray-300 font-semibold block mb-1">
                Sayfa Alt Başlığı
              </label>
              <textarea
                rows={2}
                value={yerel.sayfa_alt_baslik}
                onChange={(e) => alanGuncelle('sayfa_alt_baslik', e.target.value)}
                className="w-full bg-[#1C0722] border border-purple-900/70 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400 resize-none"
              />
            </div>

            <div>
              <label className="text-gray-300 font-semibold block mb-1">
                Teslimat Günü Etiketi
              </label>
              <input
                type="text"
                value={yerel.teslimat_gunu_etiketi}
                onChange={(e) => alanGuncelle('teslimat_gunu_etiketi', e.target.value)}
                placeholder="Örn: Her Cumartesi Teslimat"
                className="w-full bg-[#1C0722] border border-purple-900/70 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="text-gray-300 font-semibold block mb-1">
                Son Talep Etiketi
              </label>
              <input
                type="text"
                value={yerel.son_talep_etiketi}
                onChange={(e) => alanGuncelle('son_talep_etiketi', e.target.value)}
                placeholder="Örn: Son Talep: Cuma 18:00"
                className="w-full bg-[#1C0722] border border-purple-900/70 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="text-gray-300 font-semibold block mb-1">
                Teslimat Notu
              </label>
              <textarea
                rows={2}
                value={yerel.teslimat_notu}
                onChange={(e) => alanGuncelle('teslimat_notu', e.target.value)}
                className="w-full bg-[#1C0722] border border-purple-900/70 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400 resize-none"
              />
            </div>

            <div>
              <label className="text-gray-300 font-semibold block mb-1">
                Minimum Sipariş Notu
              </label>
              <textarea
                rows={2}
                value={yerel.min_siparis_notu}
                onChange={(e) => alanGuncelle('min_siparis_notu', e.target.value)}
                className="w-full bg-[#1C0722] border border-purple-900/70 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400 resize-none"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={kaydediliyor || yukleniyor}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-purple-950 font-black text-xs inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20 disabled:opacity-50"
          >
            {kaydediliyor ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{kaydediliyor ? 'Kaydediliyor...' : 'Toptan Kiler Ayarlarını Kaydet'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
