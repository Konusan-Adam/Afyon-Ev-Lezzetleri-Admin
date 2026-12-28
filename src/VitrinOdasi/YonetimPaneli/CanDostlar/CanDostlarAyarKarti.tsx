import React, { useState, useEffect } from 'react';
import {
  Power,
  Save,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  PawPrint,
  ArrowRight,
  EyeOff,
} from 'lucide-react';
import { useCanDostlarAyari } from '@/src/MalzemeCekmeceleri/CanDostlar/useCanDostlarAyari';
import { type CanDostlarAyarlari } from '@/src/MalzemeCekmeceleri/CanDostlar/canDostlarTipleri';

export const CanDostlarAyarKarti: React.FC = () => {
  const {
    ayar,
    yukleniyor,
    kaydediliyor,
    hata,
    bildirim,
    ayariKaydet,
    varsayilanaSifirla,
    yenile,
  } = useCanDostlarAyari();

  const [yerel, setYerel] = useState<CanDostlarAyarlari>(ayar);

  useEffect(() => {
    setYerel(ayar);
  }, [ayar]);

  const alanGuncelle = <K extends keyof CanDostlarAyarlari>(
    alan: K,
    deger: CanDostlarAyarlari[K]
  ) => {
    setYerel((onceki) => ({ ...onceki, [alan]: deger }));
  };

  const degisiklikVar =
    yerel.aktif_mi !== ayar.aktif_mi ||
    yerel.footer_aktif_mi !== ayar.footer_aktif_mi ||
    yerel.komisyon_yuzdesi !== ayar.komisyon_yuzdesi ||
    yerel.baslangic_fon_destegi !== ayar.baslangic_fon_destegi ||
    yerel.footer_rozet !== ayar.footer_rozet ||
    yerel.footer_baslik !== ayar.footer_baslik ||
    yerel.footer_aciklama !== ayar.footer_aciklama ||
    yerel.footer_ana_buton !== ayar.footer_ana_buton ||
    yerel.footer_ikincil_buton !== ayar.footer_ikincil_buton ||
    yerel.sayfa_baslik !== ayar.sayfa_baslik ||
    yerel.sayfa_alt_baslik !== ayar.sayfa_alt_baslik ||
    yerel.neden_kurallar_baslik !== ayar.neden_kurallar_baslik ||
    yerel.neden_kurallar_ozet !== ayar.neden_kurallar_ozet;

  const hizliAnahtarDegistir = async (alan: 'aktif_mi' | 'footer_aktif_mi') => {
    if (kaydediliyor || yukleniyor) return;
    const guncel = { ...yerel, [alan]: !yerel[alan] };
    setYerel(guncel);
    const mesaj =
      alan === 'aktif_mi'
        ? guncel.aktif_mi
          ? 'Can Dostlar modülü vitrinde AÇILDI.'
          : 'Can Dostlar modülü vitrinde KAPATILDI.'
        : guncel.footer_aktif_mi
        ? 'Can Dostlar footer banner alanı AÇILDI.'
        : 'Can Dostlar footer banner alanı GİZLENDİ.';
    const sonuc = await ayariKaydet(guncel, mesaj);
    if (!sonuc.basarili) {
      setYerel(ayar);
    }
  };

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    await ayariKaydet(yerel);
  };

  return (
    <div className="bg-[#1C0722] border border-[#3E1646] rounded-3xl p-4 sm:p-6 space-y-5 shadow-2xl">
      {/* Üst Başlık ve Hızlı Aç/Kapat */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#34113B]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <PawPrint className="w-5 h-5 text-emerald-400 shrink-0" />
            <h3 className="text-base sm:text-lg font-black text-white">
              Canlı Aç/Kapat & Footer İlan Metinleri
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
              genel_ayarlar / can_dostlar_ayarlari
            </span>
            {ayar.guncellenme_tarihi &&
              ` • Son kayıt: ${new Date(ayar.guncellenme_tarihi).toLocaleString('tr-TR')}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void yenile()}
            disabled={yukleniyor || kaydediliyor}
            className="px-3 py-2 rounded-xl bg-[#14061A] hover:bg-[#240B2E] border border-purple-800/60 text-xs font-bold text-gray-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${yukleniyor ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
          <button
            type="button"
            onClick={() => void varsayilanaSifirla()}
            disabled={yukleniyor || kaydediliyor}
            className="px-3.5 py-2 rounded-xl bg-purple-950/70 hover:bg-purple-900/80 border border-purple-700/60 text-xs font-bold text-purple-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            <span>Varsayılana Sıfırla</span>
          </button>
        </div>
      </div>

      {/* İki Hızlı Anahtar Kartı */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
            yerel.aktif_mi
              ? 'bg-emerald-950/25 border-emerald-500/45'
              : 'bg-rose-950/30 border-rose-500/50'
          }`}
        >
          <div>
            <div className="text-xs font-black text-white">Modül Genel Durumu</div>
            <div className="text-[11px] text-gray-300">
              {yerel.aktif_mi
                ? 'Can Dostlar sayfası ve formları yayında.'
                : 'Can Dostlar sayfası vitrinde kapalı.'}
            </div>
          </div>
          <button
            type="button"
            disabled={kaydediliyor || yukleniyor}
            onClick={() => void hizliAnahtarDegistir('aktif_mi')}
            className={`px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50 ${
              yerel.aktif_mi
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-emerald-500 hover:bg-emerald-400 text-purple-950'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{yerel.aktif_mi ? 'Kapat' : 'Aç'}</span>
          </button>
        </div>

        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
            yerel.footer_aktif_mi
              ? 'bg-emerald-950/25 border-emerald-500/45'
              : 'bg-rose-950/30 border-rose-500/50'
          }`}
        >
          <div>
            <div className="text-xs font-black text-white">Footer Tanıtım Kartı</div>
            <div className="text-[11px] text-gray-300">
              {yerel.footer_aktif_mi
                ? 'Ana sayfa alt alanında görünür.'
                : 'Ana sayfa alt alanında gizli.'}
            </div>
          </div>
          <button
            type="button"
            disabled={kaydediliyor || yukleniyor}
            onClick={() => void hizliAnahtarDegistir('footer_aktif_mi')}
            className={`px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50 ${
              yerel.footer_aktif_mi
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-emerald-500 hover:bg-emerald-400 text-purple-950'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{yerel.footer_aktif_mi ? 'Gizle' : 'Göster'}</span>
          </button>
        </div>
      </div>

      {(bildirim || hata) && (
        <div
          className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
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

      <form onSubmit={kaydet} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-4 text-xs">
          {/* Fon Oranı & Başlangıç Desteği */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-purple-200 font-bold block mb-1">
                Sipariş Komisyon Yüzdesi (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={yerel.komisyon_yuzdesi}
                onChange={(e) => alanGuncelle('komisyon_yuzdesi', Number(e.target.value))}
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="text-purple-200 font-bold block mb-1">
                Başlangıç Fon Desteği (TL)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={yerel.baslangic_fon_destegi}
                onChange={(e) => alanGuncelle('baslangic_fon_destegi', Number(e.target.value))}
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Footer İlan Metinleri */}
          <div className="p-3.5 rounded-2xl bg-[#14061A] border border-purple-900/60 space-y-3">
            <div className="text-[11px] font-black text-emerald-300">Footer Kartı Metinleri</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-purple-200 font-bold block mb-1">Footer Rozet</label>
                <input
                  type="text"
                  value={yerel.footer_rozet}
                  onChange={(e) => alanGuncelle('footer_rozet', e.target.value)}
                  className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-purple-200 font-bold block mb-1">Footer Başlık</label>
                <input
                  type="text"
                  value={yerel.footer_baslik}
                  onChange={(e) => alanGuncelle('footer_baslik', e.target.value)}
                  className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="text-purple-200 font-bold block mb-1">Footer Açıklama</label>
              <textarea
                rows={2}
                value={yerel.footer_aciklama}
                onChange={(e) => alanGuncelle('footer_aciklama', e.target.value)}
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-purple-200 font-bold block mb-1">Ana Buton Metni</label>
                <input
                  type="text"
                  value={yerel.footer_ana_buton}
                  onChange={(e) => alanGuncelle('footer_ana_buton', e.target.value)}
                  placeholder="Yaralı Hayvan Bildir"
                  className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-purple-200 font-bold block mb-1">İkincil Buton Metni</label>
                <input
                  type="text"
                  value={yerel.footer_ikincil_buton}
                  onChange={(e) => alanGuncelle('footer_ikincil_buton', e.target.value)}
                  placeholder="Kayıp İlanlarını Gör"
                  className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
          </div>

          {/* Sayfa Başlıkları & Kurallar */}
          <div className="p-3.5 rounded-2xl bg-[#14061A] border border-purple-900/60 space-y-3">
            <div className="text-[11px] font-black text-amber-300">
              Can Dostlar Sayfası Başlıkları ve Kurallar
            </div>
            <div>
              <label className="text-purple-200 font-bold block mb-1">Sayfa Ana Başlığı</label>
              <input
                type="text"
                value={yerel.sayfa_baslik}
                onChange={(e) => alanGuncelle('sayfa_baslik', e.target.value)}
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="text-purple-200 font-bold block mb-1">Sayfa Alt Başlığı</label>
              <textarea
                rows={2}
                value={yerel.sayfa_alt_baslik}
                onChange={(e) => alanGuncelle('sayfa_alt_baslik', e.target.value)}
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="text-purple-200 font-bold block mb-1">
                Neden & Kurallar Başlığı
              </label>
              <input
                type="text"
                value={yerel.neden_kurallar_baslik}
                onChange={(e) => alanGuncelle('neden_kurallar_baslik', e.target.value)}
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="text-purple-200 font-bold block mb-1">
                Neden & Kurallar Özeti
              </label>
              <textarea
                rows={3}
                value={yerel.neden_kurallar_ozet}
                onChange={(e) => alanGuncelle('neden_kurallar_ozet', e.target.value)}
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={kaydediliyor || yukleniyor}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 text-purple-950 font-black text-xs sm:text-sm inline-flex items-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
            >
              {kaydediliyor ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Kaydediliyor...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Ayarları Kaydet</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sağ: Canlı Footer Kartı Önizlemesi */}
        <div className="xl:col-span-5 xl:sticky xl:top-24 space-y-3 p-4 rounded-2xl bg-[#130517] border border-[#3E1646]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-emerald-300 uppercase tracking-wider">
              Canlı Footer Kartı Önizlemesi
            </span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                yerel.footer_aktif_mi && yerel.aktif_mi
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              }`}
            >
              {yerel.footer_aktif_mi && yerel.aktif_mi ? 'Yayında' : 'Gizli'}
            </span>
          </div>

          <div
            className={`rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#072B23] via-[#0B4235] to-[#051B16] border border-emerald-400/40 space-y-2.5 ${
              !(yerel.footer_aktif_mi && yerel.aktif_mi) ? 'opacity-45' : ''
            }`}
          >
            {yerel.footer_rozet && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-400/20 text-emerald-200 border border-emerald-400/40">
                <PawPrint className="w-3 h-3" />
                <span>{yerel.footer_rozet}</span>
              </span>
            )}
            <h4 className="text-base font-black text-white leading-snug">
              {yerel.footer_baslik || 'Footer başlığı'}
            </h4>
            <p className="text-xs text-emerald-50/90 leading-relaxed">
              {yerel.footer_aciklama || 'Footer açıklama metni'}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-400 text-emerald-950 font-black text-xs">
                <span>{yerel.footer_ana_buton || 'Yaralı Hayvan Bildir'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 text-emerald-100 border border-emerald-300/30 font-bold text-xs">
                <span>{yerel.footer_ikincil_buton || 'Kayıp İlanlarını Gör'}</span>
              </span>
            </div>
          </div>

          {!(yerel.footer_aktif_mi && yerel.aktif_mi) && (
            <div className="px-3 py-2 rounded-xl bg-rose-950/75 border border-rose-500/40 text-[11px] font-bold text-rose-200 flex items-center gap-1.5">
              <EyeOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>
                {!yerel.aktif_mi
                  ? 'Modül kapalı olduğu için footer kartı da gizlenir.'
                  : 'Footer kartı kapalı; ana sayfada gizlenir.'}
              </span>
            </div>
          )}

          <div className="p-3.5 rounded-2xl bg-[#16081C] border border-[#3E1646] space-y-1.5">
            <div className="text-[11px] font-black text-amber-300">
              {yerel.neden_kurallar_baslik || 'Şeffaf Fon İlkeleri'}
            </div>
            <p className="text-[11px] text-gray-300 leading-relaxed">
              {yerel.neden_kurallar_ozet}
            </p>
          </div>
        </div>
      </form>
    </div>
  );
};
