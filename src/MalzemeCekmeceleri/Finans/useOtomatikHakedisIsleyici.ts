import { useEffect, useRef } from 'react';
import {
  belgeGetir,
  canliFirebaseAktifMi,
  koleksiyonGetir,
  koleksiyonuCanliDinle,
} from '@/src/veritabani/VeritabaniServisi';
import { KomisyonAyarTipi } from '@/src/veritabani/VeriTipleri';
import { subeSiparisiMi, tumSiparisleriCanliDinle } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/tumSiparisleriBirlestir';
import {
  HakedisHareketi,
  belgeIdTemizle,
  hakedisHareketiNormalizeEt,
  hakedisHareketleriniTekillestir,
  hakedisKaydiSiparisIcinVarMi,
  hareketSiparisAnahtarlari,
} from './hakedisDefteriTipleri';
import { siparisTeslimEdildiMi, siparisTeslimHakedisKaydet } from './hakedisDefteriServisi';

export function useOtomatikHakedisIsleyici(aktif = true): void {
  const siparislerRef = useRef<any[]>([]);
  const hareketlerRef = useRef<HakedisHareketi[]>([]);
  const hareketlerYuklendiRef = useRef(false);
  const siparislerYuklendiRef = useRef(false);
  const isleniyorRef = useRef(false);
  const denenenAnahtarlarRef = useRef<Set<string>>(new Set());
  const zamanlayiciRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!aktif || !canliFirebaseAktifMi()) return;
    let yasiyor = true;

    const eksikleriIsle = async () => {
      if (!yasiyor || isleniyorRef.current) return;
      if (!hareketlerYuklendiRef.current || !siparislerYuklendiRef.current) return;

      const teslimEdilenler = siparislerRef.current.filter(siparisTeslimEdildiMi);
      if (teslimEdilenler.length === 0) return;

      const normHareketler = hakedisHareketleriniTekillestir(hareketlerRef.current.map(hakedisHareketiNormalizeEt));
      const mevcutIdler = new Set(normHareketler.map((h) => h.id));
      const mutfakKayitSeti = new Set(
        normHareketler
          .filter((h) => h.rol === 'mutfak' && h.hareket_tipi === 'siparis_hakedis')
          .flatMap(hareketSiparisAnahtarlari)
      );
      const kuryeKayitSeti = new Set(
        normHareketler
          .filter((h) => h.rol === 'kurye' && h.hareket_tipi === 'siparis_hakedis')
          .flatMap(hareketSiparisAnahtarlari)
      );

      const adaylar = teslimEdilenler.filter((s) => {
        const hamId = String(s.id || s.siparis_kodu || s.siparisKodu || '').trim();
        const temiz = belgeIdTemizle(hamId);
        if (!temiz) return false;
        const kod = s.siparis_kodu || s.siparisKodu;
        const mutfakVar = hakedisKaydiSiparisIcinVarMi(
          mevcutIdler,
          mutfakKayitSeti,
          'mutfak',
          temiz,
          s.id,
          kod
        );
        const kuryeVar = hakedisKaydiSiparisIcinVarMi(
          mevcutIdler,
          kuryeKayitSeti,
          'kurye',
          temiz,
          s.id,
          kod
        );

        const mutfakBekleniyor = Boolean(
          !subeSiparisiMi(s) &&
            (s.mutfak_id || s.mutfakId || s.mutfak_adi || s.mutfakAdi || s.mutfak) &&
            !String(s.mutfak_id || '').startsWith('sube-') &&
            !mutfakVar
        );
        const kuryeBekleniyor = Boolean(
          (s.kurye_id ||
            s.atanan_kurye_id ||
            s.kuryeId ||
            s.kurye_telefon ||
            s.kuryeTelefon ||
            s.kurye_adi ||
            s.atananKurye) &&
            !kuryeVar
        );

        if (!mutfakBekleniyor && !kuryeBekleniyor) return false;
        const denemeAnahtari = `${temiz}_${mutfakBekleniyor ? 'm' : ''}${kuryeBekleniyor ? 'k' : ''}`;
        return !denenenAnahtarlarRef.current.has(denemeAnahtari);
      });

      if (adaylar.length === 0) return;

      isleniyorRef.current = true;
      try {
        const [komisyonAyarlari, genelAyar, mutfaklar, kullanicilar] = await Promise.all([
          koleksiyonGetir<KomisyonAyarTipi>('komisyon_ayarlari').catch(() => []),
          belgeGetir<any>('genel_ayarlar', 'genel_ayarlar').catch(() => null),
          koleksiyonGetir<any>('mutfaklar').catch(() => []),
          koleksiyonGetir<any>('kullanicilar').catch(() => []),
        ]);
        const tabanUcret = Number(genelAyar?.taban_ucret || 70);
        const baglam = { komisyonAyarlari, tabanUcret, mutfaklar, kullanicilar };

        for (const s of adaylar) {
          if (!yasiyor) break;
          const hamId = String(s.id || s.siparis_kodu || s.siparisKodu || '').trim();
          const temiz = belgeIdTemizle(hamId);
          const kod = s.siparis_kodu || s.siparisKodu;
          const mutfakVar = hakedisKaydiSiparisIcinVarMi(
            mevcutIdler,
            mutfakKayitSeti,
            'mutfak',
            temiz,
            s.id,
            kod
          );
          const kuryeVar = hakedisKaydiSiparisIcinVarMi(
            mevcutIdler,
            kuryeKayitSeti,
            'kurye',
            temiz,
            s.id,
            kod
          );
          const mutfakBekleniyor = Boolean(
            !subeSiparisiMi(s) &&
              (s.mutfak_id || s.mutfakId || s.mutfak_adi || s.mutfakAdi || s.mutfak) &&
              !String(s.mutfak_id || '').startsWith('sube-') &&
              !mutfakVar
          );
          const kuryeBekleniyor = Boolean(
            (s.kurye_id ||
              s.atanan_kurye_id ||
              s.kuryeId ||
              s.kurye_telefon ||
              s.kuryeTelefon ||
              s.kurye_adi ||
              s.atananKurye) &&
              !kuryeVar
          );
          const denemeAnahtari = `${temiz}_${mutfakBekleniyor ? 'm' : ''}${kuryeBekleniyor ? 'k' : ''}`;
          denenenAnahtarlarRef.current.add(denemeAnahtari);

          const sonuc = await siparisTeslimHakedisKaydet(s, baglam);
          if (sonuc.mutfakHakedis > 0) {
            mevcutIdler.add(`hak_mutfak_${temiz}`);
            mutfakKayitSeti.add(hamId.toLowerCase());
          }
          if (sonuc.kuryeHakedis > 0) {
            mevcutIdler.add(`hak_kurye_${temiz}`);
            kuryeKayitSeti.add(hamId.toLowerCase());
          }
          if (
            (mutfakBekleniyor && sonuc.mutfakHakedis === 0) ||
            (kuryeBekleniyor && sonuc.kuryeHakedis === 0)
          ) {
            denenenAnahtarlarRef.current.delete(denemeAnahtari);
          }
        }
      } catch (hata) {
        console.warn('Otomatik hakediş işleyici hatası:', hata);
      } finally {
        isleniyorRef.current = false;
      }
    };

    const planla = () => {
      if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current);
      zamanlayiciRef.current = setTimeout(() => {
        void eksikleriIsle();
      }, 2500);
    };

    const durdurHareket = koleksiyonuCanliDinle<HakedisHareketi>(
      'hakedis_hareketleri',
      (liste) => {
        if (!yasiyor) return;
        hareketlerRef.current = Array.isArray(liste) ? liste : [];
        hareketlerYuklendiRef.current = true;
        planla();
      },
      () => {
        hareketlerYuklendiRef.current = false;
      }
    );

    const durdurSiparis = tumSiparisleriCanliDinle(
      (liste) => {
        if (!yasiyor) return;
        siparislerRef.current = Array.isArray(liste) ? liste : [];
        siparislerYuklendiRef.current = true;
        planla();
      },
      { subelerDahilMi: true }
    );

    return () => {
      yasiyor = false;
      if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current);
      durdurHareket();
      durdurSiparis();
    };
  }, [aktif]);
}
