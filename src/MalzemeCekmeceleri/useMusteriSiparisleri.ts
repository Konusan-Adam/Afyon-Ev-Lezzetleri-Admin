import { useState, useEffect, useCallback } from 'react';
import { TestSiparis } from '@/src/veritabani/GercekVeriYardimcisi';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { tumSiparisleriCanliDinle, tumSiparisleriGetir } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/tumSiparisleriBirlestir';

const SIPARIS_YEREL_DEPO_ANAHTARI = 'afyon_ev_lezzetleri_siparisleri_v1';

// Yerel depodan kayıtlı siparişleri çek
export function yerelSiparisleriGetir(): TestSiparis[] {
  try {
    const kayit = localStorage.getItem(SIPARIS_YEREL_DEPO_ANAHTARI);
    if (kayit) {
      const parsed = JSON.parse(kayit);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Hata toleransı
  }
  return [];
}

function siparisListesiniTekillestirVeBirlestir(fbSiparisler: any[]): TestSiparis[] {
  const tekilHarita = new Map<string, TestSiparis>();

  if (Array.isArray(fbSiparisler)) {
    fbSiparisler.forEach((d: any) => {
      const kod = d.siparis_kodu || d.siparisKodu || d.id;
      const gercekPin = d.pinKodu || d.pin_kodu || d.teslimat_kodu || d.pin || '';

      const siparisNesnesi: TestSiparis = {
        id: d.id,
        siparisKodu: kod,
        siparis_kodu: kod,
        pinKodu: gercekPin,
        pin_kodu: gercekPin,
        teslimat_kodu: gercekPin,
        musteri_id: d.musteri_id,
        musteri_adi: d.musteri_adi || 'Müşteri',
        musteri_telefon: d.musteri_telefon,
        misafir_mi: d.misafir_mi,
        teslimat_adresi_metni: d.teslimat_adresi_metni,
        mutfak_id: d.mutfak_id,
        kurye_id: d.kurye_id,
        kurye_adi: d.kurye_adi,
        kurye_telefon: d.kurye_telefon,
        kurye_tahmini_dakika: d.kurye_tahmini_dakika,
        asama: d.asama,
        kurye_alis_zamani: d.kurye_alis_zamani,
        kurye_teslim_aldi_mi: d.kurye_teslim_aldi_mi,
        durum: d.durum || 'hazirlaniyor',
        iptal_kaynagi: d.iptal_kaynagi,
        iptal_gerekcesi: d.iptal_gerekcesi,
        stok_dusuldu_mu: d.stok_dusuldu_mu,
        durum_aciklamasi: d.durum_aciklamasi || ((d.durum === 'iptal' || d.durum === 'iptal_edildi') ? 'Sipariş İptal Edildi.' : 'Siparişiniz hazırlanıyor.'),
        toplam_tutar: Number(d.toplam_tutar || d.tutar) || 0,
        teslimat_ucreti: Number(d.teslimat_ucreti) || 0,
        odeme_yontemi: d.odeme_yontemi || 'kapida_nakit',
        olusturma_tarihi: d.olusturma_tarihi
          ? (typeof d.olusturma_tarihi === 'string' ? d.olusturma_tarihi : new Date(d.olusturma_tarihi).toLocaleDateString('tr-TR'))
          : 'Bugün',
        tahmini_teslimat: d.tahmini_teslimat || '40-50 dk',
        elemanlar: (d.elemanlar || d.siparis_elemanlari || []).map((e: any) => ({
          yemek_id: e.yemek_id,
          yemek_baslik: e.yemek_baslik || e.baslik || (e.yemek && e.yemek.baslik),
          adet: Number(e.adet) || 1,
          birim_fiyat: Number(e.birim_fiyat || e.fiyat) || 0
        }))
      };

      if (tekilHarita.has(kod)) {
        const onceki = tekilHarita.get(kod)!;
        tekilHarita.set(kod, {
          ...onceki,
          ...siparisNesnesi,
          pinKodu: siparisNesnesi.pinKodu || onceki.pinKodu,
          pin_kodu: siparisNesnesi.pin_kodu || onceki.pin_kodu,
          teslimat_kodu: siparisNesnesi.teslimat_kodu || onceki.teslimat_kodu,
          elemanlar: siparisNesnesi.elemanlar.length > 0 ? siparisNesnesi.elemanlar : onceki.elemanlar
        });
      } else {
        tekilHarita.set(kod, siparisNesnesi);
      }
    });
  }

  if (tekilHarita.size === 0) {
    const yerel = yerelSiparisleriGetir();
    yerel.forEach((s) => {
      const kod = s.siparis_kodu || s.siparisKodu || s.id;
      if (kod) {
        const onceki = tekilHarita.get(kod);
        tekilHarita.set(kod, { ...onceki, ...s });
      }
    });
  }

  const sonuc = Array.from(tekilHarita.values());
  sonuc.sort((a, b) => (b.id > a.id ? 1 : -1));
  return sonuc;
}

export function useMusteriSiparisleri(musteriId?: string, musteriTelefon?: string) {
  const [siparisler, setSiparisler] = useState<TestSiparis[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [hata, setHata] = useState<string | null>(null);

  const filtreleSiparisler = useCallback((hamListe: TestSiparis[]): TestSiparis[] => {
    if (!musteriId && !musteriTelefon) {
      return hamListe;
    }
    const temizTel = musteriTelefon ? musteriTelefon.replace(/\D/g, '') : '';
    return hamListe.filter((s) => {
      const idUyusuyor = Boolean(musteriId && s.musteri_id === musteriId);
      const telUyusuyor = Boolean(
        temizTel &&
          s.musteri_telefon &&
          s.musteri_telefon.replace(/\D/g, '').includes(temizTel.slice(-10))
      );
      return idUyusuyor || telUyusuyor;
    });
  }, [musteriId, musteriTelefon]);

  const siparisleriYukle = useCallback(async () => {
    setYukleniyor(true);
    setHata(null);

    if (canliFirebaseAktifMi()) {
      try {
        const fbSiparisler = await tumSiparisleriGetir();
        const donusturulenler = siparisListesiniTekillestirVeBirlestir(fbSiparisler);
        setSiparisler(filtreleSiparisler(donusturulenler));
        setYukleniyor(false);
        return;
      } catch (err: any) {
        console.warn('Firebase siparişler okunurken hata:', err);
        setHata('Siparişler yüklenirken bir sorun oluştu.');
      }
    }

    const tumSiparisler = siparisListesiniTekillestirVeBirlestir([]);
    setSiparisler(filtreleSiparisler(tumSiparisler));
    setYukleniyor(false);
  }, [filtreleSiparisler]);

  useEffect(() => {
    let aktif = true;
    let abonelikDurdur = () => {};

    if (canliFirebaseAktifMi()) {
      abonelikDurdur = tumSiparisleriCanliDinle((canliListe) => {
        if (!aktif) return;
        const donusturulenler = siparisListesiniTekillestirVeBirlestir(canliListe);
        setSiparisler(filtreleSiparisler(donusturulenler));
        setYukleniyor(false);
      });
    } else {
      siparisleriYukle();
    }

    const olayDinle = () => {
      siparisleriYukle();
    };
    window.addEventListener('afyon_siparis_durum_degisti', olayDinle);
    window.addEventListener('afyon_siparis_eklendi', olayDinle);

    return () => {
      aktif = false;
      abonelikDurdur();
      window.removeEventListener('afyon_siparis_durum_degisti', olayDinle);
      window.removeEventListener('afyon_siparis_eklendi', olayDinle);
    };
  }, [filtreleSiparisler, siparisleriYukle]);

  return {
    siparisler,
    yukleniyor,
    hata,
    yenile: siparisleriYukle
  };
}
