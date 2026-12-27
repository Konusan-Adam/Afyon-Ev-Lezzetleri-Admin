import React, { useState, useEffect } from 'react';
import {
  Palette,
  Power,
  Save,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useIsOrtagiBasvuruAyari } from '@/src/MalzemeCekmeceleri/IsOrtagiBasvurulari/useIsOrtagiBasvuruAyari';
import {
  IS_ORTAGI_TEMA_SECENEKLERI,
  type IsOrtagiBasvuruAyarlari,
} from '@/src/MalzemeCekmeceleri/IsOrtagiBasvurulari/isOrtagiBasvuruAyarServisi';
import { BasvuruAfisiOnizleme } from './BasvuruAfisiOnizleme';

export const BasvuruAfisiAyarKarti: React.FC = () => {
  const {
    ayar,
    yukleniyor,
    kaydediliyor,
    hata,
    bildirim,
    tumAyarlariKaydet,
    varsayilanaSifirla,
    yenile,
  } = useIsOrtagiBasvuruAyari();

  const [yerelAyar, setYerelAyar] = useState<IsOrtagiBasvuruAyarlari>(ayar);

  useEffect(() => {
    setYerelAyar(ayar);
  }, [ayar]);

  const alanGuncelle = <K extends keyof IsOrtagiBasvuruAyarlari>(
    alan: K,
    deger: IsOrtagiBasvuruAyarlari[K]
  ) => {
    setYerelAyar((onceki) => ({ ...onceki, [alan]: deger }));
  };

  const degisiklikVarMi =
    yerelAyar.aktif_mi !== ayar.aktif_mi ||
    yerelAyar.tema !== ayar.tema ||
    yerelAyar.rozet_metni !== ayar.rozet_metni ||
    yerelAyar.alt_etiket !== ayar.alt_etiket ||
    yerelAyar.baslik !== ayar.baslik ||
    yerelAyar.aciklama !== ayar.aciklama ||
    yerelAyar.buton_metni !== ayar.buton_metni ||
    yerelAyar.paylas_buton_metni !== ayar.paylas_buton_metni ||
    yerelAyar.paylas_baslik !== ayar.paylas_baslik ||
    yerelAyar.paylas_metni !== ayar.paylas_metni ||
    yerelAyar.form_aciklama !== ayar.form_aciklama ||
    yerelAyar.kapali_mesaji !== ayar.kapali_mesaji;

  const hizliDurumDegistir = async () => {
    if (kaydediliyor || yukleniyor) return;
    const guncel = { ...yerelAyar, aktif_mi: !yerelAyar.aktif_mi };
    setYerelAyar(guncel);
    const sonuc = await tumAyarlariKaydet(
      guncel,
      guncel.aktif_mi
        ? 'Başvuru afişi ve formu vitrinde AÇILDI.'
        : 'Başvuru afişi ve formu vitrinde KAPATILDI.'
    );
    if (!sonuc.basarili) {
      setYerelAyar(ayar);
    }
  };

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    await tumAyarlariKaydet(yerelAyar);
  };

  const varsayilanaDon = async () => {
    if (kaydediliyor || yukleniyor) return;
    const sonuc = await varsayilanaSifirla();
    if (sonuc.basarili) {
      setYerelAyar(sonuc.ayar);
    }
  };

  return (
    <div className="bg-[#1C0722] border border-[#3E1646] rounded-3xl p-4 sm:p-6 space-y-5 shadow-2xl">
      {/* Üst Başlık ve Açık / Kapalı Anahtarı */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#34113B]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-black text-white">
              Başvuru Afişi ve Başvuru Ayarları
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                yerelAyar.aktif_mi
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-rose-500 text-white'
              }`}
            >
              {yukleniyor ? 'Yükleniyor...' : yerelAyar.aktif_mi ? 'AÇIK' : 'KAPALI'}
            </span>
            {degisiklikVarMi && (
              <span className="text-[11px] text-amber-300 font-bold">
                • Kaydedilmemiş değişiklik var
              </span>
            )}
          </div>
          <p className="text-xs text-purple-200/80">
            Belge:{' '}
            <span className="font-mono text-amber-300">
              genel_ayarlar / is_ortagi_basvuru_ayarlari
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
            className="px-3 py-2 rounded-xl bg-[#14061A] hover:bg-[#240B2E] border border-purple-800/60 text-xs font-bold text-gray-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${yukleniyor ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>

          <button
            type="button"
            onClick={() => void varsayilanaDon()}
            disabled={yukleniyor || kaydediliyor}
            className="px-3.5 py-2 rounded-xl bg-purple-950/70 hover:bg-purple-900/80 border border-purple-700/60 text-xs font-bold text-purple-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            <span>Varsayılana Sıfırla</span>
          </button>

          <button
            type="button"
            onClick={() => void hizliDurumDegistir()}
            disabled={yukleniyor || kaydediliyor}
            className={`px-4 py-2 rounded-xl font-black text-xs flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 active:scale-95 ${
              yerelAyar.aktif_mi
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-emerald-500 hover:bg-emerald-400 text-purple-950'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{yerelAyar.aktif_mi ? 'Başvuruları Kapat' : 'Başvuruları Aç'}</span>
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

      {/* Sol Form + Sağ Canlı Küçük Önizleme */}
      <form onSubmit={kaydet} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-4 text-xs">
          {/* Afiş Renk Teması Seçici */}
          <div className="space-y-2">
            <label className="text-purple-200 font-bold flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-amber-400" />
              <span>Afiş Renk Teması</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {IS_ORTAGI_TEMA_SECENEKLERI.map((t) => {
                const secili = yerelAyar.tema === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => alanGuncelle('tema', t.id)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      secili
                        ? 'border-amber-400 bg-amber-500/10 ring-1 ring-amber-400/50'
                        : 'border-[#3E1646] bg-[#14061A] hover:border-purple-600/60'
                    }`}
                  >
                    <div
                      className={`h-6 w-full rounded-lg bg-gradient-to-r ${t.onizlemeGradient} border border-white/15 mb-2`}
                    />
                    <div className="font-black text-white text-xs">{t.etiket}</div>
                    <div className="text-[10px] text-gray-400 mt-0.5 line-clamp-2">
                      {t.aciklama}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rozet & Alt Etiket */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-purple-200 font-bold block mb-1">
                Rozet Metni <span className="text-[10px] text-gray-400">(boşsa gizlenir)</span>
              </label>
              <input
                type="text"
                value={yerelAyar.rozet_metni}
                onChange={(e) => alanGuncelle('rozet_metni', e.target.value)}
                placeholder="Örn: Aramıza Katılın"
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="text-purple-200 font-bold block mb-1">Alt Etiket</label>
              <input
                type="text"
                value={yerelAyar.alt_etiket}
                onChange={(e) => alanGuncelle('alt_etiket', e.target.value)}
                placeholder="Örn: Ev Mutfağı, Kadın Girişimciler ve İşletmeler"
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Afiş Ana Başlık & Açıklama */}
          <div>
            <label className="text-purple-200 font-bold block mb-1">Afiş Ana Başlığı</label>
            <input
              type="text"
              value={yerelAyar.baslik}
              onChange={(e) => alanGuncelle('baslik', e.target.value)}
              placeholder="Afiş ana başlığı..."
              className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white font-semibold focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="text-purple-200 font-bold block mb-1">Afiş Açıklama Metni</label>
            <textarea
              rows={2}
              value={yerelAyar.aciklama}
              onChange={(e) => alanGuncelle('aciklama', e.target.value)}
              placeholder="Afiş açıklama metni..."
              className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* Buton Metinleri */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-purple-200 font-bold block mb-1">Başvuru Buton Metni</label>
              <input
                type="text"
                value={yerelAyar.buton_metni}
                onChange={(e) => alanGuncelle('buton_metni', e.target.value)}
                placeholder="Örn: Hemen Başvur"
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="text-purple-200 font-bold block mb-1">Paylaş Buton Metni</label>
              <input
                type="text"
                value={yerelAyar.paylas_buton_metni}
                onChange={(e) => alanGuncelle('paylas_buton_metni', e.target.value)}
                placeholder="Örn: Paylaş"
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Sosyal Medya Paylaşım Başlığı ve Metni */}
          <div className="p-3.5 rounded-2xl bg-[#14061A] border border-purple-900/60 space-y-3">
            <div className="text-[11px] font-black text-sky-300">
              Sosyal Medya Paylaşım İçerikleri (WhatsApp / Facebook / X)
            </div>
            <div>
              <label className="text-purple-200 font-bold block mb-1">Paylaşım Başlığı</label>
              <input
                type="text"
                value={yerelAyar.paylas_baslik}
                onChange={(e) => alanGuncelle('paylas_baslik', e.target.value)}
                placeholder="Sosyal medya paylaşım başlığı..."
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="text-purple-200 font-bold block mb-1">Paylaşım Mesajı</label>
              <textarea
                rows={2}
                value={yerelAyar.paylas_metni}
                onChange={(e) => alanGuncelle('paylas_metni', e.target.value)}
                placeholder="WhatsApp / Facebook / X paylaşım mesajı..."
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Form Açıklaması & Kapalı Mesajı */}
          <div>
            <label className="text-purple-200 font-bold block mb-1">
              Form Üst Açıklaması
            </label>
            <textarea
              rows={2}
              value={yerelAyar.form_aciklama}
              onChange={(e) => alanGuncelle('form_aciklama', e.target.value)}
              placeholder="Başvuru penceresi üstündeki kısa bilgi metni..."
              className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="text-purple-200 font-bold block mb-1">
              Başvuru Kapalı Mesajı
            </label>
            <textarea
              rows={2}
              value={yerelAyar.kapali_mesaji}
              onChange={(e) => alanGuncelle('kapali_mesaji', e.target.value)}
              placeholder="Başvurular kapatıldığında /basvur linkine girenlere gösterilecek uyarı..."
              className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
            <button
              type="submit"
              disabled={kaydediliyor || yukleniyor}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 text-purple-950 font-black text-xs sm:text-sm flex items-center gap-2 shadow-lg cursor-pointer disabled:opacity-50 active:scale-95"
            >
              {kaydediliyor ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Kaydediliyor...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Afiş ve Ayarları Kaydet</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sağ Taraf: Canlı Küçük Önizleme */}
        <div className="xl:col-span-5 xl:sticky xl:top-24 p-4 rounded-2xl bg-[#130517] border border-[#3E1646]">
          <BasvuruAfisiOnizleme ayar={yerelAyar} />
        </div>
      </form>
    </div>
  );
};
