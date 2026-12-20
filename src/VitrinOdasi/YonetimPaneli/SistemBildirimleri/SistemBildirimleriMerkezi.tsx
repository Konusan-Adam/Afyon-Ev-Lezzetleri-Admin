import React, { useMemo } from 'react';
import {
  bildirimAktifMi,
} from '@/src/MalzemeCekmeceleri/SistemBildirimleri/sistemBildirimTipleri';
import { useCanliSistemBildirimleri } from '@/src/MalzemeCekmeceleri/SistemBildirimleri/sistemBildirimServisi';
import { SistemBildirimYayinFormuKarti } from './SistemBildirimYayinFormuKarti';
import { SistemBildirimListesiKarti } from './SistemBildirimListesiKarti';

export const SistemBildirimleriMerkezi: React.FC = () => {
  const {
    bildirimler,
    okunmaSayilari,
    mutfakSecenekleri,
    subeSecenekleri,
    kuryeSecenekleri,
    musteriSecenekleri,
    yukleniyor,
    yenileniyor,
    listeyiYenile,
  } = useCanliSistemBildirimleri();

  const ozet = useMemo(() => {
    const aktifSayisi = bildirimler.filter(bildirimAktifMi).length;
    let toplamOkuma = 0;
    for (const sayi of okunmaSayilari.values()) {
      toplamOkuma += sayi;
    }
    return {
      toplam: bildirimler.length,
      aktifSayisi,
      pasifSayisi: Math.max(0, bildirimler.length - aktifSayisi),
      toplamOkuma,
    };
  }, [bildirimler, okunmaSayilari]);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#1A0A1D] border border-[#3E1646] rounded-2xl p-4">
          <div className="text-xs text-purple-300 font-semibold">Toplam Bildirim</div>
          <div className="text-2xl font-black text-white mt-1 tabular-nums">{ozet.toplam}</div>
        </div>
        <div className="bg-[#1A0A1D] border border-emerald-700/40 rounded-2xl p-4">
          <div className="text-xs text-emerald-300 font-semibold">Aktif Yayın</div>
          <div className="text-2xl font-black text-emerald-400 mt-1 tabular-nums">{ozet.aktifSayisi}</div>
        </div>
        <div className="bg-[#1A0A1D] border border-gray-700/50 rounded-2xl p-4">
          <div className="text-xs text-gray-400 font-semibold">Pasif / Arşiv</div>
          <div className="text-2xl font-black text-gray-300 mt-1 tabular-nums">{ozet.pasifSayisi}</div>
        </div>
        <div className="bg-[#1A0A1D] border border-amber-600/40 rounded-2xl p-4">
          <div className="text-xs text-amber-300 font-semibold">Toplam Okuma</div>
          <div className="text-2xl font-black text-amber-400 mt-1 tabular-nums">{ozet.toplamOkuma}</div>
        </div>
      </div>

      <SistemBildirimYayinFormuKarti
        mutfakSecenekleri={mutfakSecenekleri}
        subeSecenekleri={subeSecenekleri}
        kuryeSecenekleri={kuryeSecenekleri}
        musteriSecenekleri={musteriSecenekleri}
        onYayinlandi={() => {
          void listeyiYenile();
        }}
      />

      <SistemBildirimListesiKarti
        bildirimler={bildirimler}
        okunmaSayilari={okunmaSayilari}
        yukleniyor={yukleniyor}
        yenileniyor={yenileniyor}
        onYenile={() => {
          void listeyiYenile();
        }}
      />
    </div>
  );
};
