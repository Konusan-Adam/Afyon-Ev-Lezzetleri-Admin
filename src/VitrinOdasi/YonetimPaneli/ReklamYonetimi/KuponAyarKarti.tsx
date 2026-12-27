import React, { useState, useEffect } from 'react';
import {
  Tag,
  ShieldCheck,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Power,
} from 'lucide-react';
import { useAdminKuponu, type AdminKuponAyarTipi } from '@/src/MalzemeCekmeceleri/useAdminKuponu';

export const KuponAyarKarti: React.FC = () => {
  const { kupon, kuponGuncelle, kaydediliyor, kayitMesaji, kayitHatasi } = useAdminKuponu();
  const [yerelKupon, setYerelKupon] = useState<AdminKuponAyarTipi>(kupon);

  useEffect(() => {
    setYerelKupon(kupon);
  }, [kupon]);

  const degisiklikVarMi =
    yerelKupon.aktif !== kupon.aktif ||
    yerelKupon.kod !== kupon.kod ||
    yerelKupon.baslik !== kupon.baslik ||
    yerelKupon.indirimTipi !== kupon.indirimTipi ||
    yerelKupon.indirimOrani !== kupon.indirimOrani ||
    yerelKupon.minSepetTutari !== kupon.minSepetTutari ||
    yerelKupon.maksimumIndirim !== kupon.maksimumIndirim ||
    yerelKupon.tekKullanimlikMi !== kupon.tekKullanimlikMi;

  const alanGuncelle = <K extends keyof AdminKuponAyarTipi>(
    alan: K,
    deger: AdminKuponAyarTipi[K]
  ) => {
    setYerelKupon((onceki) => ({ ...onceki, [alan]: deger }));
  };

  const kaydet = async () => {
    await kuponGuncelle(yerelKupon);
  };

  const vitrinDurumunuDegistir = async () => {
    if (kaydediliyor) return;
    const guncel = { ...yerelKupon, aktif: !yerelKupon.aktif };
    setYerelKupon(guncel);
    const sonuc = await kuponGuncelle(guncel);
    if (!sonuc.basarili) {
      setYerelKupon(kupon);
    }
  };

  return (
    <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-purple-900/40 pb-3">
        <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
          <Tag className="w-4 h-4 shrink-0" />
          <span>Vitrin Kupon ve Hoş Geldin Kampanyası</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {degisiklikVarMi && (
            <span className="text-[11px] text-amber-300/90 font-semibold">
              Kaydedilmemiş değişiklik var
            </span>
          )}
          <button
            type="button"
            disabled={kaydediliyor}
            onClick={() => void vitrinDurumunuDegistir()}
            className={`px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 active:scale-95 ${
              yerelKupon.aktif
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-emerald-500 hover:bg-emerald-400 text-purple-950'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{yerelKupon.aktif ? 'Vitrinde Kapat (Gizle)' : 'Vitrinde Aç (Yayınla)'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
        <div>
          <label className="text-purple-300 font-medium block mb-1">
            Kupon Başlığı (Vitrin Şeridi Metni)
          </label>
          <input
            type="text"
            value={yerelKupon.baslik}
            onChange={(e) => alanGuncelle('baslik', e.target.value)}
            placeholder="Örn: İlk Siparişe Özel %20 İndirim"
            className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-amber-400"
          />
        </div>

        <div>
          <label className="text-purple-300 font-medium block mb-1">
            Kupon Kodu (Büyük Harf)
          </label>
          <div className="relative">
            <input
              type="text"
              value={yerelKupon.kod}
              onChange={(e) => alanGuncelle('kod', e.target.value.toUpperCase())}
              placeholder="Örn: AFYONLEZZET"
              className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-amber-300 font-mono uppercase font-black tracking-wider focus:outline-none focus:border-amber-400"
            />
            <Sparkles className="w-3.5 h-3.5 text-amber-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div>
          <label className="text-purple-300 font-medium block mb-1">İndirim Türü</label>
          <select
            value={yerelKupon.indirimTipi}
            onChange={(e) =>
              alanGuncelle('indirimTipi', e.target.value === 'tutar' ? 'tutar' : 'yuzde')
            }
            className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-amber-300 font-bold focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            <option value="yuzde">Yüzdelik İndirim (%)</option>
            <option value="tutar">Sabit Tutar İndirimi (₺)</option>
          </select>
        </div>

        <div>
          <label className="text-purple-300 font-medium block mb-1">
            {yerelKupon.indirimTipi === 'tutar' ? 'İndirim Tutarı (₺)' : 'İndirim Oranı (%)'}
          </label>
          <input
            type="number"
            min="0"
            max={yerelKupon.indirimTipi === 'yuzde' ? 100 : undefined}
            step="any"
            value={yerelKupon.indirimOrani}
            onChange={(e) => alanGuncelle('indirimOrani', Math.max(0, parseFloat(e.target.value) || 0))}
            className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-amber-400"
          />
        </div>

        <div>
          <label className="text-purple-300 font-medium block mb-1">
            Minimum Sepet Tutarı (₺)
          </label>
          <input
            type="number"
            min="0"
            step="any"
            value={yerelKupon.minSepetTutari}
            onChange={(e) =>
              alanGuncelle('minSepetTutari', Math.max(0, parseFloat(e.target.value) || 0))
            }
            className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-amber-400"
          />
        </div>

        <div>
          <label className="text-purple-300 font-medium block mb-1">
            Maksimum İndirim Limiti (₺)
          </label>
          <input
            type="number"
            min="0"
            step="any"
            value={yerelKupon.maksimumIndirim}
            onChange={(e) =>
              alanGuncelle('maksimumIndirim', Math.max(0, parseFloat(e.target.value) || 0))
            }
            placeholder="Sınırsız için 0 bırakın"
            className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {kayitHatasi && (
        <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{kayitHatasi}</span>
        </div>
      )}

      <div className="pt-3 border-t border-purple-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label className="text-xs text-purple-300 flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={yerelKupon.tekKullanimlikMi}
            onChange={(e) => alanGuncelle('tekKullanimlikMi', e.target.checked)}
            className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
          />
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Kişi / Telefon Başına 1 Kez Kullanım Limiti</span>
          </div>
        </label>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {kayitMesaji && (
            <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{kayitMesaji}</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => void kaydet()}
            disabled={kaydediliyor}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-purple-950 font-black text-xs transition-all shadow-md cursor-pointer disabled:opacity-50 active:scale-95"
          >
            {kaydediliyor ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Kaydediliyor...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Kupon Ayarını Canlıya Kaydet</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="p-2.5 rounded-xl bg-[#120416] border border-purple-950/60 text-[11px] text-purple-300/80">
        Bu kart yukarıdaki reklam ve afiş formundan bağımsız olarak doğrudan{' '}
        <code className="text-amber-200">api.php?islem=kupon_ayari_kaydet</code> üzerinden{' '}
        <code className="text-amber-200">genel_ayarlar / kupon_ayari</code> kaydına kaydedilir.
      </div>
    </div>
  );
};
