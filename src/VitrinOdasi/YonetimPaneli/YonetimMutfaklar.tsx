import React, { useState, useEffect } from 'react';
import {
  Store,
  Search,
  Plus,
  Wallet,
  Building,
  Megaphone
} from 'lucide-react';
import { useCanliHakedisTalepleri } from '@/src/MalzemeCekmeceleri/useCanliHakedisTalepleri';
import { useCanliMutfakAfisleri } from '@/src/MalzemeCekmeceleri/useCanliMutfakAfisleri';
import { useKomisyonYonetimi } from '@/src/MalzemeCekmeceleri/useKomisyonYonetimi';
import { gorselUrlGuvenliYap } from '@/src/MalzemeCekmeceleri/sunucuGorselYukleyici';
import {
  gidaKayitBelgesiMevcutMu,
  gidaKayitGercektenOnayliMi,
  hijyenBelgesiMevcutMu,
  hijyenGercektenOnayliMi,
  muafiyetBelgesiMevcutMu,
  muafiyetGercektenOnayliMi,
} from '@/src/MalzemeCekmeceleri/MutfakYonetimi/mutfakBelgeDurumYardimcisi';
import { HakedisYonetimMerkezi } from './HakedisYonetimi/HakedisYonetimMerkezi';
import { YonetimMutfakAfisleri } from './YonetimMutfaklar/YonetimMutfakAfisleri';
import { MutfakYonetimKarti } from './YonetimMutfaklar/MutfakYonetimKarti';
import { MutfakBelgeIncelemeModali } from './YonetimMutfaklar/MutfakBelgeIncelemeModali';
import {
  MobilMutfakAracCubugu,
  type MutfakAltSekme,
  type MutfakFiltreDurumu,
} from './YonetimMutfaklar/MobilMutfakAracCubugu';
import { Mutfak } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import { koleksiyonuCanliDinle, belgeKaydet, belgeSil } from '@/src/veritabani/VeritabaniServisi';
import { hukukiDelilDamgalaVeKaydet } from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/hukukiDelilServisi';
import {
  hesapOnayEpostasiGonder,
  hosgeldinEpostasiGonder,
} from '@/src/MalzemeCekmeceleri/Eposta/epostaServisi';
import { epostaGecerliMi } from '@/src/MalzemeCekmeceleri/Eposta/epostaTipleri';

export interface MutfakYonlendirmeBilgisi {
  altSekme: 'ev_mutfaklari' | 'ticari_mutfaklar' | 'mutfak_afisleri' | 'hakedisler_odemeler';
  anahtar: number;
}

interface YonetimMutfaklarProps {
  mutfakYonlendirme?: MutfakYonlendirmeBilgisi | null;
  mobilBarlarGorunur?: boolean;
  sayfaAsagidaMi?: boolean;
}

export const YonetimMutfaklar: React.FC<YonetimMutfaklarProps> = ({
  mutfakYonlendirme,
  mobilBarlarGorunur = true,
  sayfaAsagidaMi = false,
}) => {
  const { talepler } = useCanliHakedisTalepleri();
  const { afisler, bekleyenSayisi: bekleyenAfisSayisi } = useCanliMutfakAfisleri();
  const { ayarlar, girisUcretiBilgisi } = useKomisyonYonetimi();
  // İç sekme: 'ev_mutfaklari' | 'ticari_mutfaklar' | 'mutfak_afisleri' | 'hakedisler_odemeler'
  const [altSekme, setAltSekme] = useState<MutfakAltSekme>('ev_mutfaklari');

  useEffect(() => {
    if (mutfakYonlendirme?.altSekme) {
      setAltSekme(mutfakYonlendirme.altSekme);
    }
  }, [mutfakYonlendirme?.anahtar, mutfakYonlendirme?.altSekme]);

  const [mutfakListesi, setMutfakListesi] = useState<Mutfak[]>([]);
  const [arama, setArama] = useState('');
  const [filtre, setFiltre] = useState<MutfakFiltreDurumu>('hepsi');
  const [seciliMutfakBelge, setSeciliMutfakBelge] = useState<Mutfak | null>(null);
  const [yeniMutfakModalAcik, setYeniMutfakModalAcik] = useState(false);

  useEffect(() => {
    let aktif = true;
    let dinlemeDurdur = () => {};

    const donustur = (fbMutfaklar: any[]): Mutfak[] =>
      (fbMutfaklar || []).map((m) => {
        const mutfakId = m.id || m.kimlik;
        const hamTip = String(m.tip || m.mutfak_tipi || m.rol || '').toLowerCase();
        const tip =
          hamTip.includes('ticari') || hamTip.includes('restoran') || hamTip.includes('lokanta')
            ? 'ticari'
            : 'ev';
        const gercekTamBelgeli =
          hijyenGercektenOnayliMi(m) &&
          muafiyetGercektenOnayliMi(m) &&
          gidaKayitGercektenOnayliMi(m);
        const onayli = Boolean(m.onayli_mi) && gercekTamBelgeli;
        const onayDurumu = gercekTamBelgeli
          ? (m.onay_durumu || 'onaylandi')
          : m.onay_durumu === 'reddedildi'
          ? 'reddedildi'
          : 'beklemede';

        return {
          id: mutfakId,
          ad: m.ad || m.mutfak_adi || (tip === 'ticari' ? 'Afyon Ticari İşletme' : 'Afyon Ev Lezzetleri'),
          aciklama: m.aciklama || '',
          adres: m.adres || 'Afyonkarahisar',
          min_siparis_tutari: m.min_siparis_tutari || 100,
          teslimat_ucreti: m.teslimat_ucreti ?? 0,
          puan: m.puan || 0,
          gorsel_url: gorselUrlGuvenliYap(m.gorsel_url || ''),
          onayli_mi: onayli,
          onay_durumu: onayDurumu,
          hijyen_onayli_mi: Boolean(m.hijyen_onayli_mi),
          esnaf_muafiyet_onayli_mi: Boolean(m.esnaf_muafiyet_onayli_mi),
          gida_kayit_onayli_mi: Boolean(m.gida_kayit_onayli_mi),
          tip,
          askida_mi: Boolean(m.askida_mi),
          komisyon_orani: m.komisyon_orani !== undefined && m.komisyon_orani !== null ? Number(m.komisyon_orani) : undefined,
          giris_ucreti: m.giris_ucreti !== undefined ? Number(m.giris_ucreti) : undefined,
          giris_ucreti_durumu: m.giris_ucreti_durumu,
          belgeler: m.belgeler
        };
      });

    if (canliFirebaseAktifMi()) {
      dinlemeDurdur = koleksiyonuCanliDinle<any>('mutfaklar', (guncel) => {
        if (aktif) {
          setMutfakListesi(donustur(guncel));
        }
      });
    } else if (aktif) {
      setMutfakListesi([]);
    }

    return () => {
      aktif = false;
      dinlemeDurdur();
    };
  }, []);

  // Yeni Mutfak Form State
  const [yeniAd, setYeniAd] = useState('');
  const [yeniEposta, setYeniEposta] = useState('');
  const [yeniAciklama, setYeniAciklama] = useState('');
  const [yeniAdres, setYeniAdres] = useState('Afyon Merkez');
  const [yeniMinTutar, setYeniMinTutar] = useState('150');
  const [yeniTip, setYeniTip] = useState<'ev' | 'ticari'>('ev');

  const mutfakEkle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniAd || !epostaGecerliMi(yeniEposta)) return;
    const temizEposta = yeniEposta.trim().toLowerCase();

    const yeni: Mutfak & { tip?: string; askida_mi?: boolean; eposta?: string } = {
      id: `m-${Date.now()}`,
      ad: `${yeniAd} (${yeniTip === 'ticari' ? 'Ticari İşletme / Belgeli Mutfak' : 'Şube Altı Üretici / Şef'})`,
      eposta: temizEposta,
      aciklama: yeniAciklama || (yeniTip === 'ticari' ? 'Afyonkarahisar tescilli ticari mutfak lezzetleri' : 'Geleneksel Afyon ev lezzetleri'),
      adres: yeniAdres,
      min_siparis_tutari: parseFloat(yeniMinTutar) || 150,
      teslimat_ucreti: 0,
      puan: 0,
      gorsel_url: '',
      hijyen_onayli_mi: false,
      esnaf_muafiyet_onayli_mi: false,
      gida_kayit_onayli_mi: false,
      tip: yeniTip,
      askida_mi: false,
    };

    if (canliFirebaseAktifMi()) {
      try {
        await belgeKaydet('mutfaklar', yeni.id, yeni);
        await belgeKaydet('kullanicilar', yeni.id, {
          kimlik: yeni.id,
          ad_soyad: yeni.ad,
          telefon: '',
          eposta: temizEposta,
          rol: yeniTip === 'ticari' ? 'ticari_restoran' : 'ev_mutfagi',
          isletme_adi: yeni.ad,
          onayli_mi: false
        });
      } catch (err) {
        console.warn('Mutfak veritabanına kaydetme hatası:', err);
      }
    }

    void hosgeldinEpostasiGonder({
      aliciEposta: temizEposta,
      adSoyad: yeni.ad,
      rolEtiketi: yeniTip === 'ticari' ? 'Ticari İşletme / Mutfak' : 'Ev Mutfağı',
    });

    setMutfakListesi([yeni as Mutfak, ...mutfakListesi]);
    setYeniAd('');
    setYeniEposta('');
    setYeniAciklama('');
    setYeniMutfakModalAcik(false);
  };

  const mutfakSil = async (id: string) => {
    setMutfakListesi(onceki => onceki.filter(m => m.id !== id));
    if (seciliMutfakBelge?.id === id) {
      setSeciliMutfakBelge(null);
    }
    if (canliFirebaseAktifMi()) {
      try {
        await belgeSil('mutfaklar', id);
        await belgeSil('kullanicilar', id);
      } catch (err) {
        console.warn('Mutfak veritabanından silme hatası:', err);
      }
    }
  };

  const askiyaAlDegistir = async (id: string) => {
    const hedef = mutfakListesi.find(m => m.id === id);
    let yeniAskida = false;
    setMutfakListesi(onceki => onceki.map(m => {
      const askida = (m as any).askida_mi;
      if (m.id === id) {
        yeniAskida = !askida;
        return { ...m, askida_mi: yeniAskida } as any;
      }
      return m;
    }));

    if (canliFirebaseAktifMi()) {
      try {
        await belgeKaydet('mutfaklar', id, { askida_mi: yeniAskida });
        await belgeKaydet('kullanicilar', id, { askida_mi: yeniAskida });
      } catch (err) {
        console.warn('Mutfak askıya alma hatası:', err);
      }
    }

    void hukukiDelilDamgalaVeKaydet({
      islemTuru: 'ozel_onay',
      sozlesmeTuru: 'yetkili_hesap_onayi',
      sozlesmeVersiyonu: '1.0.0',
      ilgiliKayitId: id,
      onaylandiMi: !yeniAskida,
      ekDetay: {
        hedefTipi: 'mutfak_asci',
        mutfakAdi: hedef?.ad || '',
        aksiyon: yeniAskida ? 'askiya_alindi' : 'aktif_edildi',
      },
    });
  };

  const hijyenDurumDegistir = async (mutfakId: string) => {
    const hedefMutfak = mutfakListesi.find(m => m.id === mutfakId);
    if (!hedefMutfak) return;

    const belgeMevcut = hijyenBelgesiMevcutMu(hedefMutfak.belgeler, hedefMutfak);
    const hataliOnay = Boolean(hedefMutfak.hijyen_onayli_mi) && !belgeMevcut;
    if (!belgeMevcut && !hataliOnay) return;

    const yeniHijyen = hataliOnay ? false : !hijyenGercektenOnayliMi(hedefMutfak);
    const yeniBelgeDurum = yeniHijyen ? 'onaylandi' : !belgeMevcut ? 'yuklenmedi' : 'reddedildi';
    const yeniOnayli = Boolean(hedefMutfak.onayli_mi) || (yeniHijyen && muafiyetGercektenOnayliMi(hedefMutfak) && gidaKayitGercektenOnayliMi(hedefMutfak));
    const yeniOnayDurumu = yeniOnayli ? 'onaylandi' : (hedefMutfak.onay_durumu || 'beklemede');
    const guncelBelgeler = {
      ...(hedefMutfak.belgeler || {}),
      hijyenOnayDurumu: yeniBelgeDurum as any,
    };

    setMutfakListesi(onceki => onceki.map(m =>
      m.id === mutfakId
        ? {
            ...m,
            hijyen_onayli_mi: yeniHijyen,
            onayli_mi: yeniOnayli,
            onay_durumu: yeniOnayDurumu as any,
            belgeler: guncelBelgeler as any,
          }
        : m
    ));

    if (seciliMutfakBelge?.id === mutfakId) {
      setSeciliMutfakBelge(onceki => onceki ? {
        ...onceki,
        hijyen_onayli_mi: yeniHijyen,
        onayli_mi: yeniOnayli,
        onay_durumu: yeniOnayDurumu as any,
        belgeler: guncelBelgeler as any,
      } : null);
    }

    if (canliFirebaseAktifMi()) {
      try {
        await belgeKaydet('mutfaklar', mutfakId, {
          hijyen_onayli_mi: yeniHijyen,
          onayli_mi: yeniOnayli,
          onay_durumu: yeniOnayDurumu,
          belgeler: guncelBelgeler,
        });
        await belgeKaydet('kullanicilar', mutfakId, {
          onayli_mi: yeniOnayli,
          onay_durumu: yeniOnayDurumu,
        });
      } catch (err) {
        console.warn('Mutfak hijyen onay kaydetme hatası:', err);
      }
    }

    void hukukiDelilDamgalaVeKaydet({
      islemTuru: 'ozel_onay',
      sozlesmeTuru: 'yetkili_hesap_onayi',
      sozlesmeVersiyonu: '1.0.0',
      ilgiliKayitId: mutfakId,
      onaylandiMi: yeniHijyen,
      ekDetay: {
        hedefTipi: 'mutfak_hijyen_belgesi',
        mutfakAdi: hedefMutfak.ad || '',
        aksiyon: yeniHijyen ? 'hijyen_onaylandi' : 'hijyen_onayi_kaldirildi',
      },
    });
  };

  const muafiyetDurumDegistir = async (mutfakId: string) => {
    const hedefMutfak = mutfakListesi.find(m => m.id === mutfakId);
    if (!hedefMutfak) return;

    const belgeMevcut = muafiyetBelgesiMevcutMu(hedefMutfak.belgeler, hedefMutfak);
    const hataliOnay = Boolean(hedefMutfak.esnaf_muafiyet_onayli_mi) && !belgeMevcut;
    if (!belgeMevcut && !hataliOnay) return;

    const yeniMuafiyet = hataliOnay ? false : !muafiyetGercektenOnayliMi(hedefMutfak);
    const yeniBelgeDurum = yeniMuafiyet ? 'onaylandi' : !belgeMevcut ? 'yuklenmedi' : 'reddedildi';
    const yeniOnayli = Boolean(hedefMutfak.onayli_mi) || (yeniMuafiyet && hijyenGercektenOnayliMi(hedefMutfak) && gidaKayitGercektenOnayliMi(hedefMutfak));
    const yeniOnayDurumu = yeniOnayli ? 'onaylandi' : (hedefMutfak.onay_durumu || 'beklemede');
    const guncelBelgeler = {
      ...(hedefMutfak.belgeler || {}),
      muafiyetOnayDurumu: yeniBelgeDurum as any,
    };

    setMutfakListesi(onceki => onceki.map(m =>
      m.id === mutfakId
        ? {
            ...m,
            esnaf_muafiyet_onayli_mi: yeniMuafiyet,
            onayli_mi: yeniOnayli,
            onay_durumu: yeniOnayDurumu as any,
            belgeler: guncelBelgeler as any,
          }
        : m
    ));

    if (seciliMutfakBelge?.id === mutfakId) {
      setSeciliMutfakBelge(onceki => onceki ? {
        ...onceki,
        esnaf_muafiyet_onayli_mi: yeniMuafiyet,
        onayli_mi: yeniOnayli,
        onay_durumu: yeniOnayDurumu as any,
        belgeler: guncelBelgeler as any,
      } : null);
    }

    if (canliFirebaseAktifMi()) {
      try {
        await belgeKaydet('mutfaklar', mutfakId, {
          esnaf_muafiyet_onayli_mi: yeniMuafiyet,
          onayli_mi: yeniOnayli,
          onay_durumu: yeniOnayDurumu,
          belgeler: guncelBelgeler,
        });
        await belgeKaydet('kullanicilar', mutfakId, {
          onayli_mi: yeniOnayli,
          onay_durumu: yeniOnayDurumu,
        });
      } catch (err) {
        console.warn('Mutfak muafiyet onay kaydetme hatası:', err);
      }
    }

    void hukukiDelilDamgalaVeKaydet({
      islemTuru: 'ozel_onay',
      sozlesmeTuru: 'yetkili_hesap_onayi',
      sozlesmeVersiyonu: '1.0.0',
      ilgiliKayitId: mutfakId,
      onaylandiMi: yeniMuafiyet,
      ekDetay: {
        hedefTipi: 'mutfak_vergi_muafiyet',
        mutfakAdi: hedefMutfak.ad || '',
        aksiyon: yeniMuafiyet ? 'muafiyet_onaylandi' : 'muafiyet_onayi_kaldirildi',
      },
    });
  };

  const gidaKayitDurumDegistir = async (mutfakId: string) => {
    const hedefMutfak = mutfakListesi.find(m => m.id === mutfakId);
    if (!hedefMutfak) return;

    const belgeMevcut = gidaKayitBelgesiMevcutMu(hedefMutfak.belgeler, hedefMutfak);
    const hataliOnay = Boolean(hedefMutfak.gida_kayit_onayli_mi) && !belgeMevcut;
    if (!belgeMevcut && !hataliOnay) return;

    const yeniGidaKayit = hataliOnay ? false : !gidaKayitGercektenOnayliMi(hedefMutfak);
    const yeniBelgeDurum = yeniGidaKayit ? 'onaylandi' : !belgeMevcut ? 'yuklenmedi' : 'reddedildi';
    const yeniOnayli = Boolean(hedefMutfak.onayli_mi) || (yeniGidaKayit && hijyenGercektenOnayliMi(hedefMutfak) && muafiyetGercektenOnayliMi(hedefMutfak));
    const yeniOnayDurumu = yeniOnayli ? 'onaylandi' : (hedefMutfak.onay_durumu || 'beklemede');
    const guncelBelgeler = {
      ...(hedefMutfak.belgeler || {}),
      gidaKayitOnayDurumu: yeniBelgeDurum as any,
    };

    setMutfakListesi(onceki => onceki.map(m =>
      m.id === mutfakId
        ? {
            ...m,
            gida_kayit_onayli_mi: yeniGidaKayit,
            onayli_mi: yeniOnayli,
            onay_durumu: yeniOnayDurumu as any,
            belgeler: guncelBelgeler as any,
          }
        : m
    ));

    if (seciliMutfakBelge?.id === mutfakId) {
      setSeciliMutfakBelge(onceki => onceki ? {
        ...onceki,
        gida_kayit_onayli_mi: yeniGidaKayit,
        onayli_mi: yeniOnayli,
        onay_durumu: yeniOnayDurumu as any,
        belgeler: guncelBelgeler as any,
      } : null);
    }

    if (canliFirebaseAktifMi()) {
      try {
        await belgeKaydet('mutfaklar', mutfakId, {
          gida_kayit_onayli_mi: yeniGidaKayit,
          onayli_mi: yeniOnayli,
          onay_durumu: yeniOnayDurumu,
          belgeler: guncelBelgeler,
        });
        await belgeKaydet('kullanicilar', mutfakId, {
          onayli_mi: yeniOnayli,
          onay_durumu: yeniOnayDurumu,
        });
      } catch (err) {
        console.warn('Mutfak gıda kayıt onay kaydetme hatası:', err);
      }
    }

    void hukukiDelilDamgalaVeKaydet({
      islemTuru: 'ozel_onay',
      sozlesmeTuru: 'yetkili_hesap_onayi',
      sozlesmeVersiyonu: '1.0.0',
      ilgiliKayitId: mutfakId,
      onaylandiMi: yeniGidaKayit,
      ekDetay: {
        hedefTipi: 'mutfak_gida_kayit_belgesi',
        mutfakAdi: hedefMutfak.ad || '',
        aksiyon: yeniGidaKayit ? 'gida_kayit_onaylandi' : 'gida_kayit_onayi_kaldirildi',
      },
    });
  };

  const mutfakOnayla = async (mutfakId: string, onayVer: boolean) => {
    const hedefMutfak = mutfakListesi.find(m => m.id === mutfakId);
    if (!hedefMutfak) return;

    const hijyenBelgesiMevcut = hijyenBelgesiMevcutMu(hedefMutfak.belgeler, hedefMutfak);
    const muafiyetBelgesiMevcut = muafiyetBelgesiMevcutMu(hedefMutfak.belgeler, hedefMutfak);
    const gidaKayitBelgesiMevcut = gidaKayitBelgesiMevcutMu(hedefMutfak.belgeler, hedefMutfak);

    const yeniHijyenOnay = onayVer ? hijyenBelgesiMevcut : hijyenGercektenOnayliMi(hedefMutfak);
    const yeniMuafiyetOnay = onayVer ? muafiyetBelgesiMevcut : muafiyetGercektenOnayliMi(hedefMutfak);
    const yeniGidaKayitOnay = onayVer ? gidaKayitBelgesiMevcut : gidaKayitGercektenOnayliMi(hedefMutfak);
    const tumBelgelerTam = yeniHijyenOnay && yeniMuafiyetOnay && yeniGidaKayitOnay;
    const sonOnayli = onayVer && tumBelgelerTam;
    const durumStr = onayVer ? (tumBelgelerTam ? 'onaylandi' : 'beklemede') : 'reddedildi';

    const guncelBelgeler = hedefMutfak.belgeler
      ? {
          ...hedefMutfak.belgeler,
          hijyenOnayDurumu: yeniHijyenOnay
            ? 'onaylandi'
            : !hijyenBelgesiMevcut
            ? 'yuklenmedi'
            : (hedefMutfak.belgeler.hijyenOnayDurumu || 'beklemede'),
          muafiyetOnayDurumu: yeniMuafiyetOnay
            ? 'onaylandi'
            : !muafiyetBelgesiMevcut
            ? 'yuklenmedi'
            : (hedefMutfak.belgeler.muafiyetOnayDurumu || 'beklemede'),
          gidaKayitOnayDurumu: yeniGidaKayitOnay
            ? 'onaylandi'
            : !gidaKayitBelgesiMevcut
            ? 'yuklenmedi'
            : (hedefMutfak.belgeler.gidaKayitOnayDurumu || 'beklemede'),
        }
      : undefined;

    setMutfakListesi(onceki => onceki.map(m =>
      m.id === mutfakId
        ? {
            ...m,
            onayli_mi: sonOnayli,
            onay_durumu: durumStr,
            hijyen_onayli_mi: yeniHijyenOnay,
            esnaf_muafiyet_onayli_mi: yeniMuafiyetOnay,
            gida_kayit_onayli_mi: yeniGidaKayitOnay,
            belgeler: guncelBelgeler as any,
          }
        : m
    ));

    if (seciliMutfakBelge?.id === mutfakId) {
      setSeciliMutfakBelge(onceki => onceki ? {
        ...onceki,
        onayli_mi: sonOnayli,
        onay_durumu: durumStr,
        hijyen_onayli_mi: yeniHijyenOnay,
        esnaf_muafiyet_onayli_mi: yeniMuafiyetOnay,
        gida_kayit_onayli_mi: yeniGidaKayitOnay,
        belgeler: guncelBelgeler as any,
      } : null);
    }

    if (canliFirebaseAktifMi()) {
      try {
        const guncellemeVerisi: Record<string, any> = {
          onayli_mi: sonOnayli,
          onay_durumu: durumStr,
          hijyen_onayli_mi: yeniHijyenOnay,
          esnaf_muafiyet_onayli_mi: yeniMuafiyetOnay,
          gida_kayit_onayli_mi: yeniGidaKayitOnay,
        };
        if (guncelBelgeler) {
          guncellemeVerisi.belgeler = guncelBelgeler;
        }
        await belgeKaydet('mutfaklar', mutfakId, guncellemeVerisi);
        await belgeKaydet('kullanicilar', mutfakId, {
          onayli_mi: sonOnayli,
          onay_durumu: durumStr,
        });
      } catch (err) {
        console.warn('Mutfak onay güncelleme hatası:', err);
      }
    }

    void hukukiDelilDamgalaVeKaydet({
      islemTuru: 'ozel_onay',
      sozlesmeTuru: 'yetkili_hesap_onayi',
      sozlesmeVersiyonu: '1.0.0',
      ilgiliKayitId: mutfakId,
      onaylandiMi: onayVer,
      ekDetay: {
        hedefTipi: 'mutfak_asci',
        mutfakAdi: hedefMutfak.ad || '',
        aksiyon: onayVer ? 'hesap_onaylandi' : 'hesap_reddedildi',
      },
    });
    void hesapOnayEpostasiGonder({
      aliciEposta: (hedefMutfak as any).eposta || undefined,
      hedefId: mutfakId,
      adSoyad: hedefMutfak.ad || 'Mutfak',
      rolEtiketi: 'Mutfak',
      onaylandiMi: sonOnayli,
      aciklama: !onayVer
        ? 'Başvurunuz veya mutfak onayınız yönetim tarafından reddedildi.'
        : !tumBelgelerTam
        ? 'Eksik yasal belgeleriniz onaylandığında mutfağınız vitrinde aktif olacaktır.'
        : undefined,
    });
  };

  const mutfakTipiBul = (m: Mutfak): 'ev' | 'ticari' => {
    const tip = String(m.tip || (m as any).mutfak_tipi || (m as any).rol || '').toLowerCase();
    if (tip.includes('ticari') || tip.includes('restoran') || tip.includes('lokanta')) {
      return 'ticari';
    }
    const ad = (m.ad || '').toLowerCase();
    if (ad.includes('ticari') || ad.includes('restoran') || ad.includes('lokanta')) {
      return 'ticari';
    }
    return 'ev';
  };

  const evMutfaklariListesi = mutfakListesi.filter((m) => mutfakTipiBul(m) === 'ev');
  const ticariMutfaklarListesi = mutfakListesi.filter((m) => mutfakTipiBul(m) === 'ticari');

  const aktifMutfakHavuzu =
    altSekme === 'ticari_mutfaklar'
      ? ticariMutfaklarListesi
      : altSekme === 'ev_mutfaklari'
      ? evMutfaklariListesi
      : mutfakListesi;

  const filtrelenmisMutfaklar = aktifMutfakHavuzu.filter(m => {
    const aramaUyumu = m.ad.toLowerCase().includes(arama.toLowerCase()) ||
      m.adres?.toLowerCase().includes(arama.toLowerCase());

    if (!aramaUyumu) return false;

    const askida = (m as any).askida_mi;
    const hijyenTam = hijyenGercektenOnayliMi(m);
    const muafiyetTam = muafiyetGercektenOnayliMi(m);
    const gidaKayitTam = gidaKayitGercektenOnayliMi(m);
    const tamBelgeli = hijyenTam && muafiyetTam && gidaKayitTam;
    if (filtre === 'askida') return askida;
    if (filtre === 'onayli') return tamBelgeli && !askida;
    if (filtre === 'belge_bekleyen') return !tamBelgeli && !askida;
    return true;
  });

  const bekleyenHakedisSayisi = talepler.filter(t => t.durum === 'beklemede').length;

  return (
    <div className="space-y-4 lg:space-y-6 animate-fadeIn">

      {/* 📱 MOBİL AÇILIR/KAPANIR & KAYDIRMAYA DUYARLI ARAÇ ÇUBUĞU */}
      <MobilMutfakAracCubugu
        altSekme={altSekme}
        onAltSekmeSec={setAltSekme}
        filtre={filtre}
        onFiltreSec={setFiltre}
        arama={arama}
        onAramaDegistir={setArama}
        mutfakSayisi={aktifMutfakHavuzu.length}
        evMutfakSayisi={evMutfaklariListesi.length}
        ticariMutfakSayisi={ticariMutfaklarListesi.length}
        bekleyenAfisSayisi={bekleyenAfisSayisi}
        bekleyenHakedisSayisi={bekleyenHakedisSayisi}
        gorunurMu={mobilBarlarGorunur}
        sayfaAsagidaMi={sayfaAsagidaMi}
        onYeniMutfakAc={() => {
          setYeniTip(altSekme === 'ticari_mutfaklar' ? 'ticari' : 'ev');
          setYeniMutfakModalAcik(true);
        }}
      />

      {/* 🌟 ÜST BAŞLIK & ANA SEKME GEÇİŞLERİ (Masaüstü) */}
      <div className="hidden lg:flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-5 rounded-2xl bg-[#180A1F] border border-[#3E1646]">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <Store className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold text-white">Mutfak Yönetimi</h2>
            <p className="text-xs text-purple-300 leading-relaxed">
              Ev mutfakları, ticari lokantalar, yasal belgeler, askıya alma ve hakediş ödemeleri tek merkezde.
            </p>
          </div>
        </div>

        {/* Sekme Butonları */}
        <div className="flex items-center bg-[#120614] p-1.5 rounded-xl border border-purple-900/60 text-xs font-bold gap-1.5 w-full xl:w-auto overflow-x-auto no-scrollbar md:flex-wrap">
          <button
            type="button"
            onClick={() => setAltSekme('ev_mutfaklari')}
            className={`min-h-[38px] px-3 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              altSekme === 'ev_mutfaklari' ? 'bg-[#7B258B] text-white shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Store className="w-3.5 h-3.5 shrink-0" />
            <span>Yöresel Mutfaklar ({evMutfaklariListesi.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setAltSekme('ticari_mutfaklar')}
            className={`min-h-[38px] px-3 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              altSekme === 'ticari_mutfaklar' ? 'bg-[#7B258B] text-white shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Building className="w-3.5 h-3.5 shrink-0" />
            <span>Ticari Mutfaklar ({ticariMutfaklarListesi.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setAltSekme('mutfak_afisleri')}
            className={`min-h-[38px] px-3 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              altSekme === 'mutfak_afisleri' ? 'bg-[#7B258B] text-white shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5 shrink-0" />
            <span>
              Mutfak Afişleri & Vitrin ({afisler.length}
              {bekleyenAfisSayisi > 0 ? ` • ${bekleyenAfisSayisi} Bekleyen` : ''})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setAltSekme('hakedisler_odemeler')}
            className={`min-h-[38px] px-3 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              altSekme === 'hakedisler_odemeler' ? 'bg-amber-600 text-gray-950 font-black shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Wallet className="w-3.5 h-3.5 shrink-0" />
            <span>Hakediş & Ödemeler ({bekleyenHakedisSayisi})</span>
          </button>
        </div>
      </div>

      {/* ================= 1. YÖRESEL MUTFAKLAR & TİCARİ MUTFAKLAR SEKMESİ ================= */}
      {altSekme === 'mutfak_afisleri' && <YonetimMutfakAfisleri />}

      {altSekme !== 'hakedisler_odemeler' && altSekme !== 'mutfak_afisleri' && (
        <div className="space-y-4">
          
          {/* Arama & Ekleme Barı (Masaüstü) */}
          <div className="hidden lg:flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-2xl bg-[#180A1F] border border-[#3E1646]">
            <div className="w-full lg:w-auto overflow-x-auto no-scrollbar">
              <div className="inline-flex items-center bg-[#240C28] p-1 rounded-xl border border-[#3E1646] text-[11px] font-bold gap-1 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => setFiltre('hepsi')}
                  className={`min-h-[34px] px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    filtre === 'hepsi' ? 'bg-[#7B258B] text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Tümü
                </button>
                <button
                  type="button"
                  onClick={() => setFiltre('onayli')}
                  className={`min-h-[34px] px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    filtre === 'onayli' ? 'bg-emerald-800 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  ✓ Tam Belgeli
                </button>
                <button
                  type="button"
                  onClick={() => setFiltre('belge_bekleyen')}
                  className={`min-h-[34px] px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    filtre === 'belge_bekleyen' ? 'bg-amber-600 text-gray-950 font-black' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  ⚠️ Belge Bekleyen
                </button>
                <button
                  type="button"
                  onClick={() => setFiltre('askida')}
                  className={`min-h-[34px] px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    filtre === 'askida' ? 'bg-rose-700 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  🔒 Askıda
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
              <div className="relative w-full sm:w-60">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={arama}
                  onChange={(e) => setArama(e.target.value)}
                  placeholder="Mutfak veya mahalle ara..."
                  className="w-full min-h-[40px] bg-[#120614] border border-purple-900/60 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <button
                type="button"
                onClick={() => setYeniMutfakModalAcik(true)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-[#130713] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110 shadow-md whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Yeni Mutfak Ekle</span>
              </button>
            </div>
          </div>

          {/* Mutfaklar Grid Listesi */}
          {filtrelenmisMutfaklar.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#180A1F] border border-[#3E1646] text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-purple-950/60 border border-purple-800/50 flex items-center justify-center text-purple-300">
                {altSekme === 'ticari_mutfaklar' ? <Building className="w-6 h-6" /> : <Store className="w-6 h-6" />}
              </div>
              <h4 className="text-sm font-bold text-white">
                {altSekme === 'ticari_mutfaklar' ? 'Kayıtlı Ticari Mutfak Bulunamadı' : 'Kayıtlı Yöresel Mutfak Bulunamadı'}
              </h4>
              <p className="text-xs text-purple-300/80 max-w-sm mx-auto">
                {arama || filtre !== 'hepsi'
                  ? 'Uygulanan arama veya filtre kriterine uygun işletme bulunamadı.'
                  : altSekme === 'ticari_mutfaklar'
                  ? 'Henüz sisteme kayıtlı ticari restoran/lokanta yok. Yukarıdaki "Yeni Mutfak Ekle" butonundan ilk ticari işletmeyi ekleyebilirsiniz.'
                  : 'Henüz sisteme kayıtlı yöresel mutfak yok.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtrelenmisMutfaklar.map((mutfak) => {
                const ozel = ayarlar.find((a) => a.tip === 'mutfak' && a.hedefId === mutfak.id && a.aktif_mi);
                const genel = ayarlar.find((a) => a.tip === 'genel' && a.aktif_mi);
                const komisyonOrani = ozel?.oran ?? mutfak.komisyon_orani ?? genel?.oran ?? 10;
                const girisBilgisi = girisUcretiBilgisi(mutfak.id, mutfak);
                return (
                  <MutfakYonetimKarti
                    key={mutfak.id}
                    mutfak={mutfak}
                    komisyonOrani={komisyonOrani}
                    girisUcreti={girisBilgisi.girisUcreti}
                    onBelgeAc={setSeciliMutfakBelge}
                    onAskiyaAlDegistir={askiyaAlDegistir}
                    onMutfakSil={mutfakSil}
                    onMutfakOnayla={mutfakOnayla}
                    onHijyenDegistir={hijyenDurumDegistir}
                    onMuafiyetDegistir={muafiyetDurumDegistir}
                    onGidaKayitDegistir={gidaKayitDurumDegistir}
                  />
                );
              })}
            </div>
          )}

        </div>
      )}

      {/* ================= 2. HAKEDİŞLER & ÖDEMELER SEKMESİ ================= */}
      {/* ================= 2. HAKEDİŞ & TOPLU BANKA ÖDEMELERİ ================= */}
      {altSekme === 'hakedisler_odemeler' && <HakedisYonetimMerkezi />}

      {/* 🌟 YENİ MUTFAK EKLEME MODALI */}
      {yeniMutfakModalAcik && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#180A1F] border border-amber-500/50 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Store className="w-5 h-5 text-amber-400" />
              Mutfak Yönetimi: Yeni Mutfak Ekle
            </h3>
            <form onSubmit={mutfakEkle} className="space-y-3 text-xs">
              <div>
                <label className="text-gray-400 block mb-1">Mutfak Türü</label>
                <select
                  value={yeniTip}
                  onChange={(e) => setYeniTip(e.target.value as any)}
                  className="w-full bg-[#130713] border border-purple-800/60 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="ev">Şube Altı Üretici / Şef (GVK Onaylı Esnaf Muafiyeti)</option>
                  <option value="ticari">Ticari İşletme / Belgeli Mutfak (Vergi Levhalı)</option>
                </select>
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Mutfak / İşletme Adı</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Hatice Teyze Mantı Evi"
                  value={yeniAd}
                  onChange={(e) => setYeniAd(e.target.value)}
                  className="w-full bg-[#130713] border border-purple-800/60 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">E-posta Adresi *</label>
                <input
                  type="email"
                  required
                  placeholder="ornek@eposta.com"
                  value={yeniEposta}
                  onChange={(e) => setYeniEposta(e.target.value)}
                  className="w-full bg-[#130713] border border-purple-800/60 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Açıklama / Uzmanlık</label>
                <input
                  type="text"
                  placeholder="Örn: Ev yapımı tereyağlı bükme ve çorbalar"
                  value={yeniAciklama}
                  onChange={(e) => setYeniAciklama(e.target.value)}
                  className="w-full bg-[#130713] border border-purple-800/60 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Mahalle / Adres</label>
                <input
                  type="text"
                  value={yeniAdres}
                  onChange={(e) => setYeniAdres(e.target.value)}
                  className="w-full bg-[#130713] border border-purple-800/60 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Min. Sipariş Tutarı (TL)</label>
                <input
                  type="number"
                  value={yeniMinTutar}
                  onChange={(e) => setYeniMinTutar(e.target.value)}
                  className="w-full bg-[#130713] border border-purple-800/60 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-purple-950">
                <button
                  type="button"
                  onClick={() => setYeniMutfakModalAcik(false)}
                  className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-gray-950 font-extrabold cursor-pointer"
                >
                  Mutfağı Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🔍 BELGE İNCELEME MODALI */}
      <MutfakBelgeIncelemeModali
        mutfak={seciliMutfakBelge}
        onKapat={() => setSeciliMutfakBelge(null)}
        onHijyenDegistir={hijyenDurumDegistir}
        onMuafiyetDegistir={muafiyetDurumDegistir}
        onGidaKayitDegistir={gidaKayitDurumDegistir}
      />

    </div>
  );
};
