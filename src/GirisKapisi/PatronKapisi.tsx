import React, { Suspense, useState, useEffect } from 'react';
import {
  PatronGuvenlikKapisi,
  patronGirisOnayliMi,
} from '@/src/VitrinOdasi/Bilesenler/GuvenlikZirhi/PatronGuvenlikKapisi';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { yonetimOturumuGeriYukle } from '@/src/MalzemeCekmeceleri/Kimlik/yonetimKimlikServisi';

const YonetimPaneli = React.lazy(() =>
  import('@/src/VitrinOdasi/YonetimPaneli/YonetimPaneli').then((m) => ({
    default: m.YonetimPaneli,
  }))
);

/**
 * 👑 Patron & Süper Admin Giriş Kapısı
 * Yalnızca yetkili super_admin oturumu doğrulandığında Patron Masası'nı açar.
 */
export const PatronKapisi: React.FC = () => {
  const { aktifKullanici, oturumKullanicisiniAyarla } = kullaniciHafizasiKullan();
  const [, setGirisAnahtari] = useState(0);
  const [oturumKontrolEdiliyor, setOturumKontrolEdiliyor] = useState<boolean>(
    () => !patronGirisOnayliMi(aktifKullanici)
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const oturumDegisti = () => setGirisAnahtari((s) => s + 1);
    window.addEventListener('afyon_oturum_degisti', oturumDegisti);
    return () => window.removeEventListener('afyon_oturum_degisti', oturumDegisti);
  }, []);

  useEffect(() => {
    let iptalEdildi = false;
    if (patronGirisOnayliMi(aktifKullanici)) {
      setOturumKontrolEdiliyor(false);
      return;
    }

    (async () => {
      try {
        const sonuc = await yonetimOturumuGeriYukle();
        if (!iptalEdildi && sonuc.basarili && sonuc.kullanici) {
          oturumKullanicisiniAyarla(sonuc.kullanici);
          setGirisAnahtari((s) => s + 1);
        }
      } finally {
        if (!iptalEdildi) {
          setOturumKontrolEdiliyor(false);
        }
      }
    })();

    return () => {
      iptalEdildi = true;
    };
  }, [aktifKullanici, oturumKullanicisiniAyarla]);

  if (oturumKontrolEdiliyor) {
    return (
      <div className="min-h-screen bg-[#110514] text-white flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-purple-200/80 font-medium">Yönetici oturumu kontrol ediliyor...</p>
      </div>
    );
  }

  if (!patronGirisOnayliMi(aktifKullanici)) {
    return <PatronGuvenlikKapisi onYetkilendirildi={() => setGirisAnahtari((s) => s + 1)} />;
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0C020E] text-white flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-purple-200/80 font-medium">Patron Masası hazırlanıyor...</p>
        </div>
      }
    >
      <YonetimPaneli />
    </Suspense>
  );
};
