import React, { useState, useEffect } from 'react';
import {
  PatronGuvenlikKapisi,
  patronGirisOnayliMi,
} from '@/src/VitrinOdasi/Bilesenler/GuvenlikZirhi/PatronGuvenlikKapisi';
import { YonetimPaneli } from '@/src/VitrinOdasi/YonetimPaneli/YonetimPaneli';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';

/**
 * 👑 Patron & Süper Admin Giriş Kapısı
 * Yalnızca yetkili super_admin oturumu doğrulandığında Patron Masası'nı açar.
 */
export const PatronKapisi: React.FC = () => {
  const { aktifKullanici } = kullaniciHafizasiKullan();
  const [, setGirisAnahtari] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const oturumDegisti = () => setGirisAnahtari((s) => s + 1);
    window.addEventListener('afyon_oturum_degisti', oturumDegisti);
    return () => window.removeEventListener('afyon_oturum_degisti', oturumDegisti);
  }, []);

  if (!patronGirisOnayliMi(aktifKullanici)) {
    return <PatronGuvenlikKapisi onYetkilendirildi={() => setGirisAnahtari((s) => s + 1)} />;
  }

  return <YonetimPaneli />;
};
