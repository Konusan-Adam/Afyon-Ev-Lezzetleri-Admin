import { useState, useEffect, useCallback } from 'react';
import { Yemek, FiltreKriterleri } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir, koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';

const varsayilanKriter: FiltreKriterleri = {
  kategori: 'Tümü',
  siralama: 'varsayilan',
};

function yemekleriFiltreleVeSirala(
  hamYemekler: Yemek[],
  aramaMetni: string,
  filtreler: FiltreKriterleri
): Yemek[] {
  let filtrelenmis = (hamYemekler || []).filter((y: any) => {
    if (y.stokta_var_mi === false) return false;
    if (y.tukendi_mi === true) return false;
    if (y.onay_durumu === 'beklemede' || y.onay_durumu === 'reddedildi') return false;
    if (y.onayli_mi === false) return false;
    return true;
  });

  if (aramaMetni.trim()) {
    const aranan = aramaMetni.toLowerCase();
    filtrelenmis = filtrelenmis.filter(
      (y) =>
        y.baslik.toLowerCase().includes(aranan) ||
        (y.aciklama && y.aciklama.toLowerCase().includes(aranan))
    );
  }

  if (filtreler?.kategori && filtreler.kategori !== 'Tümü') {
    const aranan = filtreler.kategori.toLowerCase().trim();
    filtrelenmis = filtrelenmis.filter((y) => {
      const yKat = (y.kategori || '').toLowerCase().trim();
      return (
        yKat === aranan ||
        (aranan === 'bükme & hamur işi' && (yKat === 'bukme' || yKat === 'hamur')) ||
        (aranan === 'afyon mantısı' && (yKat === 'manti' || yKat === 'afyon mantısı')) ||
        (aranan === 'geleneksel keşkek' && (yKat === 'keskek' || yKat === 'keşkek')) ||
        (aranan === 'ekmek kadayıfı & tatlı' && (yKat === 'tatli' || yKat === 'tatlı')) ||
        (aranan === 'sucuklu lezzetler' && (yKat === 'sucuk' || yKat === 'et'))
      );
    });
  }

  if (filtreler?.altKategori) {
    filtrelenmis = filtrelenmis.filter((y) => y.alt_kategori === filtreler.altKategori);
  }
  if (filtreler?.minFiyat !== undefined) {
    filtrelenmis = filtrelenmis.filter((y) => y.fiyat >= (filtreler.minFiyat ?? 0));
  }
  const ustLimit = filtreler?.maxFiyat ?? filtreler?.maksFiyat;
  if (ustLimit !== undefined) {
    filtrelenmis = filtrelenmis.filter((y) => y.fiyat <= ustLimit);
  }
  if (filtreler?.minPuan !== undefined && filtreler.minPuan > 0) {
    filtrelenmis = filtrelenmis.filter((y) => (y.puan ?? 0) >= (filtreler.minPuan ?? 0));
  }

  if (filtreler?.siralama === 'fiyat_artan') {
    filtrelenmis.sort((a, b) => a.fiyat - b.fiyat);
  } else if (filtreler?.siralama === 'fiyat_azalan') {
    filtrelenmis.sort((a, b) => b.fiyat - a.fiyat);
  } else if (filtreler?.siralama === 'puan_azalan') {
    filtrelenmis.sort((a, b) => (b.puan ?? 0) - (a.puan ?? 0));
  }

  return filtrelenmis;
}

export function filtreliYemekleriGetir(aramaMetni: string = '', filtreler?: FiltreKriterleri) {
  const [yemekler, setYemekler] = useState<Yemek[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [hata, setHata] = useState<string | null>(null);

  const guvenliFiltre = filtreler || varsayilanKriter;
  const guvenliArama = aramaMetni || '';
  const filtreAnahtari = JSON.stringify(guvenliFiltre);

  const listeyiUygula = useCallback(
    (hamListe: Yemek[]) => {
      const sonuc = yemekleriFiltreleVeSirala(hamListe, guvenliArama, guvenliFiltre);
      setYemekler(sonuc);
    },
    [guvenliArama, filtreAnahtari]
  );

  useEffect(() => {
    let iptal = false;
    let abonelikDurdur = () => {};
    setYukleniyor(true);
    setHata(null);

    async function yemekleriGetir() {
      if (canliFirebaseAktifMi()) {
        try {
          const fbYemekleri = await koleksiyonGetir<Yemek>('yemekler');
          if (!iptal) {
            listeyiUygula(fbYemekleri || []);
          }
        } catch (err) {
          console.warn('Firebase yemek çekme uyarısı:', err);
          if (!iptal) setHata('Yemekler alınamadı');
        }

        if (!iptal) {
          abonelikDurdur = koleksiyonuCanliDinle<Yemek>('yemekler', (guncelFb) => {
            if (!iptal) {
              listeyiUygula(guncelFb || []);
              setYukleniyor(false);
            }
          });
        }
      }

      if (!iptal) {
        setYukleniyor(false);
      }
    }

    yemekleriGetir();

    const yenidenYukle = () => {
      if (canliFirebaseAktifMi()) {
        koleksiyonGetir<Yemek>('yemekler')
          .then((fb) => {
            if (!iptal) listeyiUygula(fb || []);
          })
          .catch(() => {});
      }
    };
    window.addEventListener('afyon_yemekler_guncellendi', yenidenYukle);

    return () => {
      iptal = true;
      abonelikDurdur();
      window.removeEventListener('afyon_yemekler_guncellendi', yenidenYukle);
    };
  }, [listeyiUygula]);

  return { yemekler, yukleniyor, hata };
}
