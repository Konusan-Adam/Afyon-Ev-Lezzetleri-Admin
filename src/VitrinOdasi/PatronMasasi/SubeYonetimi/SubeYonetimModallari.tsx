import React from 'react';
import { GelAlSubesi } from '@/src/veritabani/VeriTipleri';
import { SubeDuzenleModali } from './SubeDuzenleModali';
import { SubeMudurAtamaModali } from './SubeMudurAtamaModali';
import { SubeSilmeOnayModali } from './SubeSilmeOnayModali';

interface ModallarProps {
  subeler: GelAlSubesi[];
  duzenleModalAcik: boolean;
  duzenlenenSube: GelAlSubesi | null;
  onDuzenleKapat: () => void;
  onKaydet: (veri: Partial<GelAlSubesi>) => Promise<void>;
  mudurModalSube: GelAlSubesi | null;
  onMudurKapat: () => void;
  onMudurAtandi: (subeId: string, ad: string, telefon: string) => void;
  onMudurKaldirildi?: (subeId: string) => void;
  silinecekSube: GelAlSubesi | null;
  siliniyorMu: boolean;
  onSilKapat: () => void;
  onSilOnayla: () => void;
}

export const SubeYonetimModallari: React.FC<ModallarProps> = ({
  subeler,
  duzenleModalAcik,
  duzenlenenSube,
  onDuzenleKapat,
  onKaydet,
  mudurModalSube,
  onMudurKapat,
  onMudurAtandi,
  onMudurKaldirildi,
  silinecekSube,
  siliniyorMu,
  onSilKapat,
  onSilOnayla,
}) => (
  <>
    {duzenleModalAcik && (
      <SubeDuzenleModali
        acikMi={duzenleModalAcik}
        duzenlenen={duzenlenenSube}
        onKapat={onDuzenleKapat}
        onKaydet={onKaydet}
      />
    )}
    {mudurModalSube && (
      <SubeMudurAtamaModali
        sube={mudurModalSube}
        subeler={subeler}
        onKapat={onMudurKapat}
        onBasarili={onMudurAtandi}
        onKaldirildi={onMudurKaldirildi}
      />
    )}
    {silinecekSube && (
      <SubeSilmeOnayModali
        sube={silinecekSube}
        siliniyorMu={siliniyorMu}
        onKapat={onSilKapat}
        onOnayla={onSilOnayla}
      />
    )}
  </>
);
