import { useState, useEffect } from 'react';
import { belgeKaydet, koleksiyonuCanliDinle } from '@/src/veritabani/VeritabaniServisi';
import {
  FooterAyar,
  footerAyarBirlestir,
  footerAyariniGetir,
  footerAyariniKaydet,
} from '@/src/VitrinOdasi/MasaustuAltBilgi/footerVeritabani';

function tanimsizlariTemizle(deger: unknown): unknown {
  if (deger === null || typeof deger !== 'object') return deger;
  if (Array.isArray(deger)) return deger.map(tanimsizlariTemizle);
  const sonuc: Record<string, unknown> = {};
  for (const anahtar of Object.keys(deger as Record<string, unknown>)) {
    const icerik = (deger as Record<string, unknown>)[anahtar];
    if (icerik !== undefined) {
      sonuc[anahtar] = tanimsizlariTemizle(icerik);
    }
  }
  return sonuc;
}

export function useCanliFooterAyarlari() {
  const [ayar, setAyar] = useState<FooterAyar>(() => footerAyariniGetir());
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [veritabaniBagli, setVeritabaniBagli] = useState<boolean>(false);

  useEffect(() => {
    let aktif = true;

    const abonelikDurdur = koleksiyonuCanliDinle<any>(
      'genel_ayarlar',
      (belgeler) => {
        if (!aktif) return;
        setVeritabaniBagli(true);
        const veri = (belgeler || []).find((b) => b.id === 'footer_ayarlari');
        if (veri) {
          const birlesik = footerAyarBirlestir(veri as Partial<FooterAyar>);
          setAyar(birlesik);
          footerAyariniKaydet(birlesik);
        }
        setYukleniyor(false);
      },
      () => {
        if (aktif) setYukleniyor(false);
      }
    );

    const yerelDinleyici = (e: Event) => {
      const ozel = e as CustomEvent<FooterAyar>;
      if (ozel.detail && aktif) {
        setAyar(footerAyarBirlestir(ozel.detail));
      }
    };

    window.addEventListener('afyon_footer_guncellendi', yerelDinleyici);

    return () => {
      aktif = false;
      abonelikDurdur();
      window.removeEventListener('afyon_footer_guncellendi', yerelDinleyici);
    };
  }, []);

  const footerAyariniVeritabaninaKaydet = async (yeniAyar: FooterAyar): Promise<boolean> => {
    const guncelPaket = footerAyarBirlestir({
      ...yeniAyar,
      guncellenme_tarihi: new Date().toISOString(),
    });
    const temizPaket = tanimsizlariTemizle(guncelPaket) as Record<string, unknown>;

    setAyar(guncelPaket);
    footerAyariniKaydet(guncelPaket);

    return belgeKaydet('genel_ayarlar', 'footer_ayarlari', temizPaket);
  };

  return {
    ayar,
    yukleniyor,
    veritabaniBagli,
    footerAyariniVeritabaninaKaydet,
  };
}
