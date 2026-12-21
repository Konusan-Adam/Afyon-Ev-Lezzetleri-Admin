import React, { useState } from 'react';
import { Lock, MapPin, Phone, ShieldCheck, ShieldAlert } from 'lucide-react';
import {
  TOPLU_DURUM_SECENEKLERI,
  topluOdemeOnayliMi,
  type AtanabilirMutfakSecenegi,
  type KuryeSecenegi,
  type TopluPayDurumu,
  type TopluSiparisPayi,
  type TopluSiparisTalebi,
  type TopluTalepGuncellemeVerisi,
} from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisTipleri';
import { TopluTalepAtamaKutusu } from './TopluTalepAtamaKutusu';
import { TopluTalepDuzenlemeSatiri } from './TopluTalepDuzenlemeSatiri';
import { TopluTalepKuryeKutusu } from './TopluTalepKuryeKutusu';
import { TopluTalepPaylarListesi } from './TopluTalepPaylarListesi';

interface TopluTalepKartiProps {
  talep: TopluSiparisTalebi;
  paylar: TopluSiparisPayi[];
  atanabilirMutfaklar: AtanabilirMutfakSecenegi[];
  kuryeler: KuryeSecenegi[];
  vurguluMu: boolean;
  onAta: (param: {
    talepId: string;
    secenek: AtanabilirMutfakSecenegi;
    miktar: number;
    birimFiyat: number;
  }) => Promise<{ basarili: boolean; mesaj: string }>;
  onOdemeOnayiDegistir: (talepId: string, onayliMi: boolean) => Promise<boolean>;
  onGuncelle: (talepId: string, bilgi: TopluTalepGuncellemeVerisi) => Promise<boolean>;
  onPayDurumuDegistir: (payId: string, yeniDurum: TopluPayDurumu) => Promise<boolean>;
  onKuryeAta: (talepId: string, kurye: KuryeSecenegi) => Promise<boolean>;
  onTeslimTamamla: (talepId: string) => Promise<boolean>;
}

export const TopluTalepKarti: React.FC<TopluTalepKartiProps> = ({
  talep,
  paylar,
  atanabilirMutfaklar,
  kuryeler,
  vurguluMu,
  onAta,
  onOdemeOnayiDegistir,
  onGuncelle,
  onPayDurumuDegistir,
  onKuryeAta,
  onTeslimTamamla,
}) => {
  const [odemeIslemde, setOdemeIslemde] = useState(false);
  const paylardanToplam = paylar.reduce((t, p) => t + p.ustlenilen_miktar, 0);
  const ustlenilen = Math.max(talep.ustlenilen_miktar, paylardanToplam);
  const kalanMiktar = Math.max(0, talep.toplam_miktar - ustlenilen);
  const yuzde = talep.toplam_miktar > 0 ? Math.min(100, Math.round((ustlenilen / talep.toplam_miktar) * 100)) : 0;
  const durumBilgi = TOPLU_DURUM_SECENEKLERI.find((d) => d.id === talep.durum) || TOPLU_DURUM_SECENEKLERI[0];
  const odemeOnayli = topluOdemeOnayliMi(talep.odeme_durumu);

  const odemeDegistir = async (hedefOnay: boolean) => {
    setOdemeIslemde(true);
    await onOdemeOnayiDegistir(talep.id, hedefOnay);
    setOdemeIslemde(false);
  };

  return (
    <article
      id={`toplu-talep-${talep.talep_kodu || talep.id}`}
      data-talep-id={talep.id}
      className={`bg-[#180A1F] border rounded-2xl p-5 space-y-4 ${
        vurguluMu ? 'border-amber-400' : 'border-[#3E1646]'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400 font-mono">
            <span>#{talep.talep_kodu || talep.id}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-sans font-bold ${durumBilgi.sinif}`}>{durumBilgi.etiket}</span>
            {(talep.teslim_tarihi || talep.teslim_saati) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-sans text-gray-300">
                  Teslim: {[talep.teslim_tarihi, talep.teslim_saati].filter(Boolean).join(' ')}
                </span>
              </>
            )}
          </div>
          <h3 className="text-base font-extrabold text-white">{talep.baslik}</h3>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-amber-300 font-semibold">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Birim: {talep.olcu_birimi}</span>
            <span aria-hidden="true">·</span>
            <span>Min. Gramaj: {talep.min_gramaj}</span>
            <span aria-hidden="true">·</span>
            <span className="text-purple-200 font-normal">{talep.standart_aciklama}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-300 font-mono tabular-nums">
            <span>Ara Toplam: {talep.ara_toplam.toFixed(2)} ₺</span>
            <span aria-hidden="true">·</span>
            <span>Teslimat: {talep.teslimat_ucreti === 0 ? 'Ücretsiz' : `${talep.teslimat_ucreti.toFixed(2)} ₺`}</span>
            <span aria-hidden="true">·</span>
            <span className="text-white font-bold">Toplam: {talep.toplam_tutar.toFixed(2)} ₺</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-200">Komisyon: %{talep.komisyon_orani}</span>
          </div>
        </div>

        <div className="md:w-64 space-y-1.5 shrink-0">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="text-gray-300 font-semibold">Doluluk</span>
            <span className="font-mono font-bold text-white">
              {ustlenilen} / {talep.toplam_miktar} {talep.olcu_birimi} (%{yuzde})
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#120415] overflow-hidden border border-purple-900/50">
            <div
              className={`h-full transition-all ${yuzde >= 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
              style={{ width: `${yuzde}%` }}
            />
          </div>
          <p className={`text-[11px] font-semibold tabular-nums ${kalanMiktar > 0 ? 'text-rose-300' : 'text-emerald-300'}`}>
            {kalanMiktar > 0 ? `Kalan miktar: ${kalanMiktar} ${talep.olcu_birimi}` : 'Hedef kota tamamen doldu'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-300 pt-2 border-t border-purple-950/70">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-bold text-white">{talep.musteri_adi}</span>
          {talep.musteri_telefon && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono text-amber-200">
                <Phone className="w-3 h-3" /> {talep.musteri_telefon}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-gray-300">
            <MapPin className="w-3 h-3 text-purple-300" /> {talep.teslimat_adresi}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1 text-xs font-bold ${
              odemeOnayli ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {odemeOnayli ? (
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{odemeOnayli ? 'Ödeme Onaylandı' : 'Ödeme Onayı Bekleniyor'}</span>
          </span>

          {talep.durum !== 'iptal' && talep.durum !== 'teslim_edildi' && (
            <button
              type="button"
              disabled={odemeIslemde}
              onClick={() => void odemeDegistir(!odemeOnayli)}
              className={`h-8 px-3 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer disabled:opacity-50 transition-colors ${
                odemeOnayli
                  ? 'bg-[#2A1130] hover:bg-[#381640] text-gray-200 border border-[#4A1B54]'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-purple-950'
              }`}
            >
              {odemeIslemde
                ? 'İşleniyor...'
                : odemeOnayli
                  ? 'Onayı Kaldır'
                  : 'Ödemeyi Onayla'}
            </button>
          )}
        </div>
      </div>

      <TopluTalepPaylarListesi
        birim={talep.olcu_birimi}
        paylar={paylar}
        odemeOnayliMi={odemeOnayli}
        onPayDurumuDegistir={onPayDurumuDegistir}
      />

      {talep.durum !== 'iptal' && talep.durum !== 'teslim_edildi' && (
        <TopluTalepAtamaKutusu
          talepId={talep.id}
          eksikMiktar={kalanMiktar}
          birim={talep.olcu_birimi}
          birimFiyat={talep.birim_fiyat}
          atanabilirMutfaklar={atanabilirMutfaklar}
          onAta={onAta}
        />
      )}

      <TopluTalepKuryeKutusu
        talep={talep}
        paylar={paylar}
        kalanMiktar={kalanMiktar}
        kuryeler={kuryeler}
        onKuryeAta={onKuryeAta}
        onTeslimTamamla={onTeslimTamamla}
      />

      <TopluTalepDuzenlemeSatiri
        talep={talep}
        odemeOnayliMi={odemeOnayli}
        onGuncelle={onGuncelle}
      />
    </article>
  );
};
