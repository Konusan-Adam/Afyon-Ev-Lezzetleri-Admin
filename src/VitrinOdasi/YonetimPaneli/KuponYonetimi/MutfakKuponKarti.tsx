import React, { useState, useEffect } from 'react';
import {
  Store,
  Ticket,
  CheckCircle2,
  XCircle,
  PauseCircle,
  PlayCircle,
  Save,
  Loader2,
  Calendar,
  ShoppingBag,
  Users,
} from 'lucide-react';
import {
  type MutfakKuponOnayDurumu,
  type MutfakKuponu,
} from '@/src/MalzemeCekmeceleri/MutfakKuponlari/mutfakKuponTipleri';
import { MutfakKuponDurumRozeti } from './MutfakKuponDurumRozeti';

interface MutfakKuponKartiProps {
  kupon: MutfakKuponu;
  guncelleniyor: boolean;
  onDurumGuncelle: (param: {
    id: string;
    onay_durumu: MutfakKuponOnayDurumu;
    aktif: boolean;
    admin_notu: string;
  }) => Promise<{ basarili: boolean; mesaj: string }>;
}

export const MutfakKuponKarti: React.FC<MutfakKuponKartiProps> = ({
  kupon,
  guncelleniyor,
  onDurumGuncelle,
}) => {
  const [adminNotu, setAdminNotu] = useState<string>(kupon.admin_notu || '');
  const [bildirim, setBildirim] = useState<{ tip: 'basarili' | 'hata'; metin: string } | null>(
    null
  );

  useEffect(() => {
    setAdminNotu(kupon.admin_notu || '');
  }, [kupon.id, kupon.admin_notu]);

  const islemYap = async (onayDurumu: MutfakKuponOnayDurumu, aktif: boolean) => {
    if (guncelleniyor) return;
    setBildirim(null);
    const sonuc = await onDurumGuncelle({
      id: kupon.id,
      onay_durumu: onayDurumu,
      aktif,
      admin_notu: adminNotu,
    });
    setBildirim({
      tip: sonuc.basarili ? 'basarili' : 'hata',
      metin: sonuc.mesaj,
    });
  };

  const indirimMetni =
    kupon.indirim_tipi === 'tutar'
      ? `${kupon.indirim_orani} ₺ İndirim`
      : `%${kupon.indirim_orani} İndirim`;

  const olusturmaMetni = kupon.olusturma_tarihi
    ? new Date(kupon.olusturma_tarihi).toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <div
      className={`p-4 sm:p-5 rounded-2xl border transition-all shadow-lg flex flex-col justify-between gap-4 ${
        kupon.onay_durumu === 'beklemede'
          ? 'bg-[#200B29] border-amber-500/45'
          : 'bg-[#190A20] border-[#3E1646]'
      }`}
    >
      <div className="space-y-3">
        {/* Üst Kısım: Mutfak Adı, Kod ve Rozetler */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#120415] border border-amber-500/40 text-amber-300 font-mono font-black text-xs tracking-wider">
                <Ticket className="w-3.5 h-3.5 text-amber-400" />
                <span>{kupon.kod || kupon.id}</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-purple-900/50 text-amber-200 font-black text-xs border border-purple-700/40">
                {indirimMetni}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-purple-200 font-bold pt-1">
              <Store className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{kupon.mutfak_adi}</span>
            </div>
          </div>

          <MutfakKuponDurumRozeti onayDurumu={kupon.onay_durumu} aktif={kupon.aktif} />
        </div>

        {/* Başlık ve Açıklama */}
        <div>
          <h4 className="text-sm font-extrabold text-white">{kupon.baslik}</h4>
          {kupon.aciklama && (
            <p className="text-xs text-gray-300 mt-1 leading-relaxed">{kupon.aciklama}</p>
          )}
        </div>

        {/* Koşul Etiketleri */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#130617] text-gray-300 border border-purple-900/40">
            <ShoppingBag className="w-3 h-3 text-purple-400" />
            <span>Min. Sepet: {kupon.min_sepet_tutari} ₺</span>
          </span>

          {kupon.maksimum_indirim > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#130617] text-gray-300 border border-purple-900/40">
              <span>Maks. İndirim: {kupon.maksimum_indirim} ₺</span>
            </span>
          )}

          {(kupon.kullanim_limiti !== undefined || kupon.kullanilan_adet !== undefined) && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#130617] text-gray-300 border border-purple-900/40">
              <Users className="w-3 h-3 text-sky-400" />
              <span>
                Kullanım: {kupon.kullanilan_adet ?? 0}
                {kupon.kullanim_limiti ? ` / ${kupon.kullanim_limiti}` : ''}
              </span>
            </span>
          )}

          {(kupon.bitis_tarihi || olusturmaMetni) && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#130617] text-gray-300 border border-purple-900/40">
              <Calendar className="w-3 h-3 text-amber-400" />
              <span>
                {kupon.bitis_tarihi
                  ? `Bitiş: ${new Date(kupon.bitis_tarihi).toLocaleDateString('tr-TR')}`
                  : `Talep: ${olusturmaMetni}`}
              </span>
            </span>
          )}
        </div>

        {/* Patron Notu Girişi */}
        <div className="space-y-1.5 pt-1">
          <label className="text-[11px] font-bold text-purple-300 block">
            Admin / Patron Notu (Mutfakla paylaşılır veya dahili kalır)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={adminNotu}
              onChange={(e) => setAdminNotu(e.target.value)}
              placeholder="Örn: Onaylandı, hafta sonu kampanyasına uygun..."
              className="flex-1 px-3 py-2 rounded-xl bg-[#120415] border border-[#3E1646] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              disabled={guncelleniyor}
              onClick={() => void islemYap(kupon.onay_durumu, kupon.aktif)}
              className="px-3 py-2 rounded-xl bg-[#270F32] hover:bg-[#381647] border border-purple-700/50 text-xs font-bold text-purple-200 flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
              title="Sadece notu kaydet"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Notu Kaydet</span>
            </button>
          </div>
        </div>

        {bildirim && (
          <div
            className={`p-2.5 rounded-xl text-xs font-bold border ${
              bildirim.tip === 'basarili'
                ? 'bg-emerald-950/70 border-emerald-600/40 text-emerald-300'
                : 'bg-rose-950/70 border-rose-600/40 text-rose-300'
            }`}
          >
            {bildirim.metin}
          </div>
        )}
      </div>

      {/* Alt Eylem Butonları */}
      <div className="pt-3 border-t border-[#34113B] flex flex-wrap items-center gap-2">
        {guncelleniyor && (
          <span className="inline-flex items-center gap-1.5 text-xs text-amber-300 font-bold mr-auto">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>İşleniyor...</span>
          </span>
        )}

        {(kupon.onay_durumu !== 'onaylandi' || !kupon.aktif) && (
          <button
            type="button"
            disabled={guncelleniyor}
            onClick={() => void islemYap('onaylandi', true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-purple-950 font-black text-xs transition-all cursor-pointer disabled:opacity-50 active:scale-95"
          >
            {kupon.onay_durumu === 'onaylandi' ? (
              <>
                <PlayCircle className="w-3.5 h-3.5" />
                <span>Tekrar Aktif Et</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Onayla & Aktif Et</span>
              </>
            )}
          </button>
        )}

        {kupon.onay_durumu === 'onaylandi' && kupon.aktif && (
          <button
            type="button"
            disabled={guncelleniyor}
            onClick={() => void islemYap('onaylandi', false)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold text-xs transition-all cursor-pointer disabled:opacity-50 active:scale-95"
          >
            <PauseCircle className="w-3.5 h-3.5" />
            <span>Durdur (Pasife Al)</span>
          </button>
        )}

        {kupon.onay_durumu !== 'reddedildi' && (
          <button
            type="button"
            disabled={guncelleniyor}
            onClick={() => void islemYap('reddedildi', false)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-600/40 text-rose-300 font-bold text-xs transition-all cursor-pointer disabled:opacity-50 active:scale-95 ml-auto"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Reddet</span>
          </button>
        )}
      </div>
    </div>
  );
};
