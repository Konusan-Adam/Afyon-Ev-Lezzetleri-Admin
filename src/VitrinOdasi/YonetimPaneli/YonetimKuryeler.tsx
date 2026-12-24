import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Bike, Phone, Award, Wallet, Plus, Trash2, Edit3, CheckCircle2, Clock, Building, CreditCard, Search, MapPin, Radio } from 'lucide-react';
import { useCanliHakedisTalepleri } from '@/src/MalzemeCekmeceleri/useCanliHakedisTalepleri';
import { useCanliHakedisHareketleri } from '@/src/MalzemeCekmeceleri/Finans/useCanliHakedisHareketleri';
import { hareketSiparisAnahtarlari } from '@/src/MalzemeCekmeceleri/Finans/hakedisDefteriTipleri';
import { kuryeCuzdanOzetiHesapla } from '@/src/MalzemeCekmeceleri/Finans/hakedisBakiyeYardimcisi';
import { tumSiparisleriCanliDinle } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/tumSiparisleriBirlestir';
import { useCanliKuryeKonumlari } from '@/src/MalzemeCekmeceleri/Kurye/useCanliKuryeKonumlari';
import {
  gercekKuryeDurumuHesapla,
  kuryeAktifSiparisiBul,
  kuryeDurumuCoz,
  type KuryeDurumTipi,
  kuryeGorunumEtiketi,
  kuryeIcinKonumBul,
  type KuryeOdakDetayi,
  sinyalDurumuHesapla,
  siparisAnahtarlariGetir,
  siparisBittiMi,
  siparisYoldaMi,
  telefonNormallestir,
} from '@/src/MalzemeCekmeceleri/Kurye/kuryeKonumYardimcisi';
import { KuryeCanliHaritasi } from './KuryeTakip/KuryeCanliHaritasi';
import { KuryeKonumOzeti } from './KuryeTakip/KuryeKonumOzeti';
import { TestKurye, HakedisCekimTalebi } from '@/src/veritabani/GercekVeriYardimcisi';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import { koleksiyonuCanliDinle, belgeKaydet, belgeSil } from '@/src/veritabani/VeritabaniServisi';
import { hukukiDelilDamgalaVeKaydet } from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/hukukiDelilServisi';
import { kritikIslemOtpGerekliMi } from '@/src/MalzemeCekmeceleri/Kimlik/yonetimOturumHafizasi';
import { OtpDogrulamaModali } from '../Bilesenler/GuvenlikZirhi/OtpDogrulamaModali';
import {
  hesapOnayEpostasiGonder,
  hosgeldinEpostasiGonder,
} from '@/src/MalzemeCekmeceleri/Eposta/epostaServisi';
import { epostaGecerliMi } from '@/src/MalzemeCekmeceleri/Eposta/epostaTipleri';

interface YonetimKuryelerProps {
  kuryeYonlendirme?: (KuryeOdakDetayi & { anahtar: number }) | null;
}

export const YonetimKuryeler: React.FC<YonetimKuryelerProps> = ({ kuryeYonlendirme }) => {
  const { talepler, talepDurumGuncelle } = useCanliHakedisTalepleri();
  const { tumHareketler, tabanKuryeUcreti } = useCanliHakedisHareketleri(undefined, 'kurye');
  const { konumlar: canliKonumlar, canliSayisi, gpsKapaliSayisi, simdiMs } = useCanliKuryeKonumlari();
  const [altSekme, setAltSekme] = useState<'kuryeler' | 'canli_harita' | 'hakedisler'>('kuryeler');
  const [odakKuryeId, setOdakKuryeId] = useState<string | null>(null);
  const [kuryeler, setKuryeler] = useState<(TestKurye & { askida_mi?: boolean })[]>([]);
  const [hamKuryeler, setHamKuryeler] = useState<any[]>([]);
  const [tumSiparisler, setTumSiparisler] = useState<any[]>([]);
  const [normalSiparisler, setNormalSiparisler] = useState<any[]>([]);
  const [subeSiparisleri, setSubeSiparisleri] = useState<any[]>([]);
  const [topluSiparisler, setTopluSiparisler] = useState<any[]>([]);
  const [yeniModalAcik, setYeniModalAcik] = useState<boolean>(false);
  const [duzenlenenKurye, setDuzenlenenKurye] = useState<(TestKurye & { askida_mi?: boolean }) | null>(null);
  const [aramaMetni, setAramaMetni] = useState('');
  const [silinecekKurye, setSilinecekKurye] = useState<(TestKurye & { askida_mi?: boolean }) | null>(null);
  const [bekleyenOtpTalep, setBekleyenOtpTalep] = useState<HakedisCekimTalebi | null>(null);
  const [bekleyenOtpDekont, setBekleyenOtpDekont] = useState('');

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setKuryeler([]);
      setNormalSiparisler([]);
      setSubeSiparisleri([]);
      setTopluSiparisler([]);
      return;
    }
    const durdurKurye = koleksiyonuCanliDinle<any>('kullanicilar', (tumKullanicilar) => {
      const hamListe = tumKullanicilar.filter((k) => k.rol === 'kurye');
      setHamKuryeler(hamListe);
      const fbKuryeler: (TestKurye & { askida_mi?: boolean })[] = hamListe
        .map((k) => ({
          id: k.id || k.kimlik,
          ad_soyad: k.ad_soyad || 'Kurye',
          telefon: k.telefon || '',
          eposta: k.eposta || '',
          arac_tipi: k.arac_tipi || 'Motosiklet',
          plaka: k.plaka || '',
          mahalle: k.ilce ? `${k.ilce} Bölgesi` : 'Afyon Merkez',
          toplam_teslimat: k.toplam_teslimat || 0,
          tamamlanan_siparis: k.toplam_teslimat || 0,
          puan: k.puan || 5.0,
          aktif_konum: { mahalle: k.ilce ? `${k.ilce} Bölgesi` : 'Afyon Merkez', enlem: 38.7569, boylam: 30.5387 },
          bakiye: k.bakiye || 0,
          durum: (kuryeDurumuCoz(k) || 'cevrimdisi') as KuryeDurumTipi,
          askida_mi: k.onayli_mi === false || k.askida_mi === true
        }));
      setKuryeler(fbKuryeler);
    });
    const durdurTumSiparis = tumSiparisleriCanliDinle(setTumSiparisler, { subelerDahilMi: true });
    const durdurSiparis = koleksiyonuCanliDinle<any>('siparisler', (liste) => {
      setNormalSiparisler((liste || []).filter(siparisYoldaMi));
    });
    const durdurSube = koleksiyonuCanliDinle<any>('sube_siparisleri', (liste) => {
      setSubeSiparisleri((liste || []).filter(siparisYoldaMi));
    });
    const durdurToplu = koleksiyonuCanliDinle<any>('toplu_siparis_talepleri', (liste) => {
      setTopluSiparisler((liste || []).filter(siparisYoldaMi));
    });
    return () => {
      durdurKurye();
      durdurTumSiparis();
      durdurSiparis();
      durdurSube();
      durdurToplu();
    };
  }, []);

  const kuryeCuzdanHaritasi = useMemo(() => {
    const kuryeDefterSiparisSeti = new Set(
      tumHareketler
        .filter((h) => h.rol === 'kurye' && h.hareket_tipi === 'siparis_hakedis')
        .flatMap(hareketSiparisAnahtarlari)
    );
    const harita = new Map<string, ReturnType<typeof kuryeCuzdanOzetiHesapla>>();
    for (const k of hamKuryeler) {
      const kId = String(k.id || k.kimlik || '');
      if (!kId) continue;
      harita.set(
        kId,
        kuryeCuzdanOzetiHesapla({
          kurye: k,
          siparisler: tumSiparisler,
          tekilHareketler: tumHareketler,
          kuryeDefterSiparisSeti,
          talepler,
          tabanKuryeUcreti,
        })
      );
    }
    return harita;
  }, [hamKuryeler, tumSiparisler, tumHareketler, talepler, tabanKuryeUcreti]);

  const bitmisSiparisAnahtarlari = useMemo(() => {
    const anahtarSeti = new Set<string>();
    for (const s of tumSiparisler) {
      const arsivdeMi =
        Array.isArray(s?._kaynakKoleksiyonlar) &&
        s._kaynakKoleksiyonlar.includes('tamamlanan_siparisler');
      if (!arsivdeMi && !siparisBittiMi(s)) continue;
      for (const anahtar of siparisAnahtarlariGetir(s)) {
        anahtarSeti.add(anahtar);
      }
    }
    return anahtarSeti;
  }, [tumSiparisler]);

  const aktifSiparisler = useMemo(() => {
    const birlesik = [...normalSiparisler, ...subeSiparisleri, ...topluSiparisler];
    return birlesik.filter((s) => {
      if (!siparisYoldaMi(s)) return false;
      const anahtarlar = siparisAnahtarlariGetir(s);
      return !anahtarlar.some((a) => bitmisSiparisAnahtarlari.has(a));
    });
  }, [normalSiparisler, subeSiparisleri, topluSiparisler, bitmisSiparisAnahtarlari]);

  const islenenOdakAnahtariRef = useRef<number | null>(null);
  const kuryeOdakUygula = useCallback(
    (detay?: KuryeOdakDetayi | null): boolean => {
      setAltSekme('canli_harita');
      if (!detay) return true;

      const temizId = String(detay.kuryeId || '').trim();
      if (temizId) {
        setOdakKuryeId(temizId);
        return true;
      }

      const hedefTel = telefonNormallestir(detay.kuryeTelefon);
      const hedefAd = String(detay.kuryeAdi || '').trim().toLowerCase();

      const kuryeAdayi = kuryeler.find((k) => {
        if (hedefTel && telefonNormallestir(k.telefon) === hedefTel) return true;
        if (hedefAd && k.ad_soyad?.trim().toLowerCase() === hedefAd) return true;
        return false;
      });

      if (kuryeAdayi) {
        setOdakKuryeId(kuryeAdayi.id);
        return true;
      }

      const konumAdayi = canliKonumlar.find((konum) => {
        if (hedefTel && telefonNormallestir(konum.kuryeTelefon) === hedefTel) return true;
        if (hedefAd && konum.kuryeAdi?.trim().toLowerCase() === hedefAd) return true;
        if (
          detay.siparisId &&
          (konum.siparisId === detay.siparisId || String(konum.kayitId) === detay.siparisId)
        ) {
          return true;
        }
        return false;
      });

      if (konumAdayi) {
        setOdakKuryeId(konumAdayi.kuryeId);
        return true;
      }
      return false;
    },
    [kuryeler, canliKonumlar]
  );

  useEffect(() => {
    if (!kuryeYonlendirme?.anahtar) return;
    if (islenenOdakAnahtariRef.current === kuryeYonlendirme.anahtar) return;
    const bulundu = kuryeOdakUygula(kuryeYonlendirme);
    if (bulundu) {
      islenenOdakAnahtariRef.current = kuryeYonlendirme.anahtar;
    }
  }, [kuryeYonlendirme, kuryeOdakUygula]);

  useEffect(() => {
    const kuryeOdakDinleyici = (e: Event) => {
      const detay = (e as CustomEvent<KuryeOdakDetayi>).detail;
      kuryeOdakUygula(detay);
    };

    window.addEventListener('afyon_patron_kurye_odakla', kuryeOdakDinleyici);
    return () => window.removeEventListener('afyon_patron_kurye_odakla', kuryeOdakDinleyici);
  }, [kuryeOdakUygula]);

  // Yeni kurye formu state
  const [adSoyad, setAdSoyad] = useState('');
  const [telefon, setTelefon] = useState('');
  const [kuryeEposta, setKuryeEposta] = useState('');
  const [aracTipi, setAracTipi] = useState<'Motosiklet' | 'Elektrikli Bisiklet' | 'Hafif Ticari'>('Motosiklet');
  const [plaka, setPlaka] = useState('');
  const [mahalle, setMahalle] = useState('Afyon Merkez');

  // Hakediş ödeme modal state
  const [seciliTalep, setSeciliTalep] = useState<HakedisCekimTalebi | null>(null);
  const [dekontNotu, setDekontNotu] = useState('');
  const [, setSayac] = useState(0);
  const [bilgiMesaji, setBilgiMesaji] = useState('');

  const kuryeEkle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adSoyad || !telefon || !epostaGecerliMi(kuryeEposta)) {
      setBilgiMesaji('Lütfen ad soyad, telefon ve geçerli bir e-posta adresi giriniz.');
      return;
    }

    const temizTel = telefon.replace(/\D/g, '');
    const temizEposta = kuryeEposta.trim().toLowerCase();
    const duzgunTel = temizTel.startsWith('0') ? temizTel : `0${temizTel}`;
    const yeniId = `tel_${duzgunTel}`;

    const yeniKurye: TestKurye & { askida_mi?: boolean } = {
      id: yeniId,
      ad_soyad: adSoyad,
      telefon: duzgunTel,
      eposta: temizEposta,
      arac_tipi: aracTipi,
      plaka,
      durum: 'bosta',
      puan: 5.0,
      tamamlanan_siparis: 0,
      toplam_teslimat: 0,
      bakiye: 0,
      mahalle,
      aktif_konum: {
        mahalle,
        enlem: 38.7569,
        boylam: 30.5387,
      },
      askida_mi: false
    };

    setKuryeler([yeniKurye, ...kuryeler]);
    if (canliFirebaseAktifMi()) {
      try {
        await belgeKaydet('kullanicilar', yeniId, {
          kimlik: yeniId,
          id: yeniId,
          ad_soyad: adSoyad,
          telefon: duzgunTel,
          eposta: temizEposta,
          arac_tipi: aracTipi,
          plaka,
          rol: 'kurye',
          onayli_mi: true,
          onay_durumu: 'onaylandi',
          askida_mi: false,
          durum: 'bosta',
          bakiye: 0,
          toplam_teslimat: 0,
          ilce: mahalle,
          olusturma_tarihi: new Date().toISOString()
        });
      } catch (err) {
        console.error('Kurye MySQL kaydetme hatası:', err);
      }
    }
    void hosgeldinEpostasiGonder({
      aliciEposta: temizEposta,
      adSoyad,
      rolEtiketi: 'Kurye',
    });
    setAdSoyad('');
    setTelefon('');
    setKuryeEposta('');
    setYeniModalAcik(false);
  };

  const kuryeGuncelle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!duzenlenenKurye) return;
    if (!epostaGecerliMi(duzenlenenKurye.eposta)) {
      setBilgiMesaji('Lütfen geçerli bir kurye e-posta adresi giriniz.');
      return;
    }

    const temizEposta = String(duzenlenenKurye.eposta || '').trim().toLowerCase();
    const guncel = { ...duzenlenenKurye, eposta: temizEposta };
    setKuryeler(kuryeler.map(k => k.id === guncel.id ? guncel : k));
    if (canliFirebaseAktifMi()) {
      try {
        await belgeKaydet('kullanicilar', guncel.id, {
          ad_soyad: guncel.ad_soyad,
          telefon: guncel.telefon,
          eposta: temizEposta,
          arac_tipi: guncel.arac_tipi,
          plaka: guncel.plaka,
          mahalle: guncel.mahalle,
          ilce: guncel.mahalle
        });
      } catch (err) {
        console.error('Kurye güncelleme hatası:', err);
      }
    }
    setDuzenlenenKurye(null);
  };

  const kuryeSil = async (id: string) => {
    setKuryeler(kuryeler.filter(k => k.id !== id));
    if (canliFirebaseAktifMi()) {
      try {
        await belgeSil('kullanicilar', id);
      } catch (err) {
        console.error('Kurye MySQL silme hatası:', err);
      }
    }
  };

  const askiyaAlDegistir = async (id: string) => {
    const kurye = kuryeler.find(k => k.id === id);
    if (!kurye) return;
    const yeniAskida = !kurye.askida_mi;
    const yeniOnayli = !yeniAskida; // Onayla / Aktif et = onayli_mi: true, Askıya Al = onayli_mi: false
    const yeniDurum = yeniAskida ? 'molada' : 'bosta';

    setKuryeler(kuryeler.map(k => {
      if (k.id === id) {
        return { ...k, askida_mi: yeniAskida, durum: yeniDurum as any };
      }
      return k;
    }));

    if (canliFirebaseAktifMi()) {
      try {
        await belgeKaydet('kullanicilar', id, {
          onayli_mi: yeniOnayli,
          onay_durumu: yeniOnayli ? 'onaylandi' : 'askida',
          askida_mi: yeniAskida,
          durum: yeniDurum
        });
      } catch (err) {
        console.error('Kurye askı durumu MySQL güncelleme hatası:', err);
      }
    }

    void hukukiDelilDamgalaVeKaydet({
      islemTuru: 'ozel_onay',
      sozlesmeTuru: 'yetkili_hesap_onayi',
      sozlesmeVersiyonu: '1.0.0',
      ilgiliKayitId: id,
      onaylandiMi: yeniOnayli,
      ekDetay: {
        hedefTipi: 'kurye',
        kuryeAdi: kurye.ad_soyad,
        hedefTelefon: kurye.telefon,
        aksiyon: yeniAskida ? 'askiya_alindi' : 'onaylandi_aktif',
      },
    });
    void hesapOnayEpostasiGonder({
      aliciEposta: kurye.eposta || undefined,
      hedefId: id,
      telefon: kurye.telefon,
      adSoyad: kurye.ad_soyad,
      rolEtiketi: 'Kurye',
      onaylandiMi: yeniOnayli,
      aciklama: yeniAskida ? 'Hesabınız geçici olarak askıya alınmıştır.' : undefined,
    });
  };

  const durumDegistir = async (id: string, yeniDurum: KuryeDurumTipi) => {
    setKuryeler(kuryeler.map(k => {
      if (k.id === id) {
        return { ...k, durum: yeniDurum };
      }
      return k;
    }));
    if (canliFirebaseAktifMi()) {
      try {
        await belgeKaydet('kullanicilar', id, {
          durum: yeniDurum,
          aktif_mi: yeniDurum !== 'cevrimdisi',
          cevrimici_mi: yeniDurum !== 'cevrimdisi',
          musait_mi: yeniDurum === 'bosta',
          molada_mi: yeniDurum === 'molada',
        });
      } catch (err) {
        console.error('Kurye durum güncelleme hatası:', err);
      }
    }
  };

  // Kurye hakediş talepleri
  const kuryeTalepleri = talepler.filter(
    (t) => t.rol_tipi === 'kurye' || (!t.mutfak_id && Boolean(t.kurye_id || (t as any).rol === 'kurye'))
  );

  const toplamBekleyen = kuryeTalepleri
    .filter((t) => t.durum === 'beklemede')
    .reduce((acc, t) => acc + t.tutar, 0);

  const toplamOdenen = kuryeTalepleri
    .filter((t) => t.durum === 'odendi')
    .reduce((acc, t) => acc + t.tutar, 0);

  const odeOnayla = async (talepId: string) => {
    const hedef = seciliTalep;
    const temizNot = dekontNotu.trim() || 'Kurye hakediş ödemesi tamamlandı.';
    if (kritikIslemOtpGerekliMi() && hedef) {
      setBekleyenOtpTalep(hedef);
      setBekleyenOtpDekont(temizNot);
      setSeciliTalep(null);
      return;
    }
    await talepDurumGuncelle(talepId, 'odendi', temizNot);
    setSeciliTalep(null);
    setDekontNotu('');
    setSayac((s) => s + 1);
  };

  const reddet = async (talepId: string) => {
    await talepDurumGuncelle(talepId, 'reddedildi', 'IBAN bilgisi hatalı.');
    setSeciliTalep(null);
    setDekontNotu('');
    setSayac((s) => s + 1);
  };

  const filtrelenmisKuryeler = kuryeler.filter(k => 
    k.ad_soyad.toLowerCase().includes(aramaMetni.toLowerCase()) ||
    k.telefon.includes(aramaMetni) ||
    (k.plaka || '').toLowerCase().includes(aramaMetni.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* 🌟 ÜST BAŞLIK VE SEKME GEÇİŞİ */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-[#1A0A1D] p-5 rounded-2xl border border-[#3E1646]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Bike className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-white">Kurye Yönetimi (Tam Kontrol, Askıya Al & Sil)</h2>
            <p className="text-xs text-[#9866A3]">Kurye kadrosu, araç bilgileri, askıya alma, silme ve hakediş ödemeleri tek merkezde.</p>
          </div>
        </div>

        {/* Sekmeler */}
        <div className="flex flex-wrap items-center bg-[#120614] p-1.5 rounded-xl border border-purple-900/60 text-xs font-bold gap-1 w-full md:w-auto">
          <button
            type="button"
            onClick={() => setAltSekme('kuryeler')}
            className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              altSekme === 'kuryeler' ? 'bg-[#7B258B] text-white shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Bike className="w-3.5 h-3.5" />
            <span>Kurye Kadrosu ({kuryeler.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setAltSekme('canli_harita')}
            className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              altSekme === 'canli_harita' ? 'bg-emerald-600 text-white font-black shadow-md' : 'text-emerald-300 hover:text-white'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${canliSayisi > 0 ? 'animate-pulse' : ''}`} />
            <span>Canlı Harita ({canliSayisi})</span>
            {gpsKapaliSayisi > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-black animate-pulse">
                {gpsKapaliSayisi} GPS Kapalı
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setAltSekme('hakedisler')}
            className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              altSekme === 'hakedisler' ? 'bg-amber-600 text-gray-950 font-black shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Hakediş & Ödemeler ({kuryeTalepleri.filter(t => t.durum === 'beklemede').length})</span>
          </button>
        </div>
      </div>

      {/* ================= 1. KADRO SEKMESİ ================= */}
      {altSekme === 'kuryeler' && (
        <div className="space-y-4">
          
          {/* Arama & Yeni Kurye Butonu */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl bg-[#1A0A1D] border border-[#3E1646]">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={aramaMetni}
                onChange={(e) => setAramaMetni(e.target.value)}
                placeholder="Kurye adı, telefon veya plaka ara..."
                className="w-full bg-[#130713] border border-[#4D1857] rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <button
              type="button"
              onClick={() => setYeniModalAcik(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-[#130713] font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:brightness-110 shadow-md shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Kurye Ekle</span>
            </button>
          </div>

          {bilgiMesaji && (
            <div className="p-3 rounded-2xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs flex items-center justify-between">
              <span>{bilgiMesaji}</span>
              <button type="button" onClick={() => setBilgiMesaji('')} className="text-emerald-300 font-bold cursor-pointer">Kapat</button>
            </div>
          )}

          {/* Kurye Kartları */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filtrelenmisKuryeler.map((kurye) => {
              const cuzdan = kuryeCuzdanHaritasi.get(kurye.id);
              const toplamHakedis = cuzdan ? cuzdan.cekilebilirBakiye : Math.round(Number(kurye.bakiye || 0));
              const askida = kurye.askida_mi;
              const konum = kuryeIcinKonumBul(canliKonumlar, kurye);
              const sinyal = konum ? sinyalDurumuHesapla(konum.zamanMs, simdiMs) : 'yok';
              const aktifSiparis = kuryeAktifSiparisiBul(kurye, aktifSiparisler, konum);
              const aktifSiparisVarMi = Boolean(aktifSiparis);
              const aktifSiparisKodu = aktifSiparis
                ? String(
                    aktifSiparis.siparis_kodu ||
                      aktifSiparis.siparisKodu ||
                      aktifSiparis.talep_kodu ||
                      aktifSiparis.id ||
                      ''
                  )
                : '';
              const gercekDurum = gercekKuryeDurumuHesapla({
                kuryeDurum: kurye.durum,
                konum,
                sinyal,
                aktifSiparisVarMi,
              });
              return (
                <div
                  key={kurye.id}
                  className={`bg-[#1A0A1D] border rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-lg transition-colors ${
                    askida ? 'border-rose-900/80 bg-[#22090D]' : 'border-[#3E1646] hover:border-[#DDAF53]/40'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-white text-base">{kurye.ad_soyad}</h3>
                          {askida ? (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800 font-bold">
                              Onay Bekliyor / Askıda
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold">
                              Onaylı
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#9866A3]">Araç: {kurye.arac_tipi} {kurye.plaka ? `(${kurye.plaka})` : '(Plaka Belirtilmedi)'}</p>
                        <p className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-amber-400" /> {kurye.telefon}
                        </p>
                        <p className="text-[11px] text-purple-300 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-purple-400" /> Bölge: {kurye.aktif_konum?.mahalle || 'Merkez'}
                        </p>
                      </div>
                      
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                            gercekDurum === 'bosta'
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                              : gercekDurum === 'yolda'
                              ? 'bg-sky-950 text-sky-300 border-sky-700'
                              : gercekDurum === 'molada'
                              ? 'bg-amber-950 text-amber-300 border-amber-700'
                              : 'bg-gray-900 text-gray-300 border-gray-700'
                          }`}
                        >
                          Canlı: {kuryeGorunumEtiketi(gercekDurum)}
                        </span>
                        <select
                          value={kurye.durum || 'cevrimdisi'}
                          onChange={(e) => durumDegistir(kurye.id, e.target.value as KuryeDurumTipi)}
                          title="Kayıtlı Durum (Manuel Değiştir)"
                          className="px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer border bg-[#130713] text-purple-200 border-purple-800/80"
                        >
                          <option value="bosta">Kayıt: Müsait</option>
                          <option value="molada">Kayıt: Molada</option>
                          <option value="cevrimdisi">Kayıt: Çevrimdışı</option>
                          <option value="yolda">Kayıt: Yolda</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#3E1646] text-xs">
                      <div className="bg-[#130713] p-2.5 rounded-xl border border-purple-950">
                        <span className="text-gray-400 block">Tamamlanan</span>
                        <strong className="text-white text-sm">{kurye.tamamlanan_siparis} Sefer</strong>
                      </div>
                      <div className="bg-[#130713] p-2.5 rounded-xl border border-purple-950">
                        <span className="text-gray-400 block">Puan</span>
                        <strong className="text-amber-400 text-sm flex items-center gap-1">
                          <Award className="w-3.5 h-3.5" /> {kurye.puan}
                        </strong>
                      </div>
                    </div>

                    <KuryeKonumOzeti
                      konum={konum}
                      kuryeDurumu={kurye.durum}
                      aktifSiparisVarMi={aktifSiparisVarMi}
                      aktifSiparisKodu={aktifSiparisKodu}
                      simdiMs={simdiMs}
                      onHaritadaAc={() => {
                        setOdakKuryeId(kurye.id);
                        setAltSekme('canli_harita');
                      }}
                    />

                    <div className="bg-[#130713] p-3 rounded-xl border border-[#4D1857] flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-gray-400 block">Güncel Hakediş</span>
                        <strong className="text-emerald-400 text-base font-black">{toplamHakedis.toLocaleString('tr-TR')} ₺</strong>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDuzenlenenKurye(kurye)}
                          className="p-2 rounded-lg bg-purple-950/80 border border-purple-800 text-purple-200 hover:bg-purple-800 cursor-pointer"
                          title="Kuryeyi Düzenle"
                        >
                          <Edit3 className="w-4 h-4 text-amber-400" />
                        </button>
                        <button
                          type="button"
                          onClick={() => askiyaAlDegistir(kurye.id)}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                            askida ? 'bg-emerald-950 border-emerald-800 text-emerald-300 hover:bg-emerald-900' : 'bg-amber-950 border-amber-800 text-amber-300 hover:bg-amber-900'
                          }`}
                          title="Askıya Al veya Onayla / Aktif Et"
                        >
                          {askida ? 'Onayla / Aktif Et' : 'Askıya Al'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSilinecekKurye(kurye)}
                          className="p-2 rounded-lg bg-rose-950/60 border border-rose-900 text-rose-300 hover:bg-rose-900 cursor-pointer transition-colors"
                          title="Kuryeyi Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAltSekme('hakedisler');
                        setBilgiMesaji(`${kurye.ad_soyad} için güncel hakediş: ${toplamHakedis.toLocaleString('tr-TR')} ₺ (Ödeme onayını aşağıdaki taleplerden tamamlayabilirsiniz).`);
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-[#130713] font-bold text-xs hover:brightness-110 transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
                    >
                      <Wallet className="w-4 h-4" />
                      <span>Hakediş & Ödemelere Git</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* ================= 1B. CANLI HARİTA SEKMESİ ================= */}
      {altSekme === 'canli_harita' && (
        <KuryeCanliHaritasi
          kuryeler={kuryeler}
          konumlar={canliKonumlar}
          aktifSiparisler={aktifSiparisler}
          bitmisSiparisAnahtarlari={bitmisSiparisAnahtarlari}
          simdiMs={simdiMs}
          odakKuryeId={odakKuryeId}
          onOdakSec={setOdakKuryeId}
        />
      )}

      {/* ================= 2. HAKEDİŞLER & ÖDEMELER SEKMESİ ================= */}
      {altSekme === 'hakedisler' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Finansal Özet Kartları */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#1A0A1D] border border-amber-500/40">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-200">Onay Bekleyen Kurye Çekimleri</span>
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-black text-amber-400 mt-2">
                {toplamBekleyen.toLocaleString('tr-TR')} ₺
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#1A0A1D] border border-emerald-500/40">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-200">Ödenen Kurye Hakedişleri</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-black text-emerald-400 mt-2">
                {toplamOdenen.toLocaleString('tr-TR')} ₺
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#1A0A1D] border border-[#3E1646]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-300">Toplam Talep</span>
                <Wallet className="w-4 h-4 text-purple-300" />
              </div>
              <div className="text-2xl font-black text-white mt-2">
                {kuryeTalepleri.length} Adet
              </div>
            </div>
          </div>

          {/* Talepler Listesi */}
          <div className="space-y-3">
            {kuryeTalepleri.map((talep) => (
              <div
                key={talep.id}
                className="p-4 rounded-2xl bg-[#1A0A1D] border border-[#3E1646] hover:border-purple-700 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-amber-400 text-base">
                      {talep.tutar.toLocaleString('tr-TR')} ₺
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      talep.durum === 'beklemede'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : talep.durum === 'odendi'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}>
                      {talep.durum === 'beklemede' ? 'Ödeme Bekliyor' : talep.durum === 'odendi' ? 'Ödendi ✓' : 'Reddedildi ✕'}
                    </span>
                  </div>

                  <div className="font-bold text-white text-sm">
                    🛵 {talep.kurye_adi}
                  </div>

                  <div className="text-gray-300 flex items-center gap-2">
                    <Building className="w-3.5 h-3.5 text-purple-400" />
                    <span>{talep.banka_adi}</span> • <span className="font-mono text-amber-300">{talep.iban}</span> ({talep.hesap_sahibi})
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {talep.durum === 'beklemede' && (
                    <>
                      <button
                        onClick={() => setSeciliTalep(talep)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-[#130713] font-extrabold text-xs cursor-pointer hover:brightness-110 shadow-md"
                      >
                        Ödemeyi Onayla
                      </button>
                      <button
                        onClick={() => reddet(talep.id)}
                        className="px-3 py-2 rounded-xl bg-rose-950/60 border border-rose-900 text-rose-300 hover:bg-rose-900 cursor-pointer text-xs font-semibold"
                      >
                        Reddet
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Yeni Kurye Ekleme Modalı */}
      {yeniModalAcik && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#1A0A1D] border border-[#3E1646] rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Bike className="w-5 h-5 text-amber-400" />
              Kurye Yönetimi: Yeni Kurye Ekle
            </h3>
            <form onSubmit={kuryeEkle} className="space-y-3 text-xs">
              <div>
                <label className="text-gray-400 block mb-1">Ad Soyad</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Kenan Evren"
                  value={adSoyad}
                  onChange={(e) => setAdSoyad(e.target.value)}
                  className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Telefon Numarası</label>
                <input
                  type="text"
                  required
                  placeholder="05XX XXX XX XX"
                  value={telefon}
                  onChange={(e) => setTelefon(e.target.value)}
                  className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">E-posta Adresi *</label>
                <input
                  type="email"
                  required
                  placeholder="ornek@eposta.com"
                  value={kuryeEposta}
                  onChange={(e) => setKuryeEposta(e.target.value)}
                  className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-gray-400 block mb-1">Araç Tipi</label>
                  <select
                    value={aracTipi}
                    onChange={(e) => setAracTipi(e.target.value as any)}
                    className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="Motosiklet">Motosiklet</option>
                    <option value="Elektrikli Bisiklet">Elektrikli Bisiklet</option>
                    <option value="Hafif Ticari">Hafif Ticari</option>
                  </select>
                </div>
                <div>
                  <label className="text-gray-400 block mb-1">Plaka</label>
                  <input
                    type="text"
                    value={plaka}
                    onChange={(e) => setPlaka(e.target.value)}
                    className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Aktif Bölge / Mahalle</label>
                <input
                  type="text"
                  value={mahalle}
                  onChange={(e) => setMahalle(e.target.value)}
                  className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#3E1646]">
                <button
                  type="button"
                  onClick={() => setYeniModalAcik(false)}
                  className="px-4 py-2 rounded-xl bg-purple-950/40 text-gray-300 font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-[#130713] font-extrabold cursor-pointer hover:brightness-110 shadow-md"
                >
                  Kuryeyi Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ✏️ KURYE DÜZENLEME MODALI (TAM KONTROL) */}
      {duzenlenenKurye && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#1A0A1D] border border-amber-500/50 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-amber-400" />
              Kurye Bilgilerini Düzenle (Tam Kontrol)
            </h3>
            <form onSubmit={kuryeGuncelle} className="space-y-3">
              <div>
                <label className="text-gray-400 block mb-1">Ad Soyad</label>
                <input
                  type="text"
                  required
                  value={duzenlenenKurye.ad_soyad}
                  onChange={(e) => setDuzenlenenKurye({ ...duzenlenenKurye, ad_soyad: e.target.value })}
                  className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Telefon Numarası</label>
                <input
                  type="text"
                  required
                  value={duzenlenenKurye.telefon}
                  onChange={(e) => setDuzenlenenKurye({ ...duzenlenenKurye, telefon: e.target.value })}
                  className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">E-posta Adresi *</label>
                <input
                  type="email"
                  required
                  placeholder="ornek@eposta.com"
                  value={duzenlenenKurye.eposta || ''}
                  onChange={(e) => setDuzenlenenKurye({ ...duzenlenenKurye, eposta: e.target.value })}
                  className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-gray-400 block mb-1">Araç Tipi</label>
                  <select
                    value={duzenlenenKurye.arac_tipi}
                    onChange={(e) => setDuzenlenenKurye({ ...duzenlenenKurye, arac_tipi: e.target.value as any })}
                    className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="Motosiklet">Motosiklet</option>
                    <option value="Elektrikli Bisiklet">Elektrikli Bisiklet</option>
                    <option value="Hafif Ticari">Hafif Ticari</option>
                  </select>
                </div>
                <div>
                  <label className="text-gray-400 block mb-1">Plaka</label>
                  <input
                    type="text"
                    value={duzenlenenKurye.plaka}
                    onChange={(e) => setDuzenlenenKurye({ ...duzenlenenKurye, plaka: e.target.value })}
                    className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-gray-400 block mb-1">Tamamlanan Sefer</label>
                  <input
                    type="number"
                    value={duzenlenenKurye.tamamlanan_siparis}
                    onChange={(e) => setDuzenlenenKurye({ ...duzenlenenKurye, tamamlanan_siparis: parseInt(e.target.value) || 0 })}
                    className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="text-gray-400 block mb-1">Puan</label>
                  <input
                    type="number"
                    step="0.1"
                    max="5"
                    value={duzenlenenKurye.puan}
                    onChange={(e) => setDuzenlenenKurye({ ...duzenlenenKurye, puan: parseFloat(e.target.value) || 5.0 })}
                    className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-purple-950">
                <button
                  type="button"
                  onClick={() => setDuzenlenenKurye(null)}
                  className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-gray-950 font-extrabold cursor-pointer hover:brightness-110"
                >
                  Değişiklikleri Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ödeme Onay Modalı */}
      {seciliTalep && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#180A1F] border border-amber-500/50 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-amber-400" />
              Kurye EFT / Havale Ödeme Onayı
            </h3>
            <div className="bg-[#120614] p-3 rounded-xl border border-purple-900 space-y-1">
              <div>Kurye: <strong className="text-white">{seciliTalep.kurye_adi}</strong></div>
              <div>Banka: <strong className="text-white">{seciliTalep.banka_adi}</strong></div>
              <div>IBAN: <strong className="font-mono text-amber-300">{seciliTalep.iban}</strong></div>
              <div>Tutar: <strong className="text-emerald-400 text-sm font-black">{seciliTalep.tutar.toLocaleString('tr-TR')} ₺</strong></div>
            </div>

            <div>
              <label className="text-gray-400 block mb-1">Muhasebe Dekont Notu</label>
              <input
                type="text"
                value={dekontNotu}
                onChange={(e) => setDekontNotu(e.target.value)}
                placeholder="Örn: Kurye Sefer Primi EFT No: TR-554433"
                className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-purple-950">
              <button
                type="button"
                onClick={() => setSeciliTalep(null)}
                className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={() => odeOnayla(seciliTalep.id)}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-gray-950 font-extrabold cursor-pointer hover:brightness-110"
              >
                Ödemeyi Onayla & Dekont Gönder
              </button>
            </div>
          </div>
        </div>
      )}

      {silinecekKurye && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#180A1F] border border-rose-500/60 rounded-3xl w-full max-w-sm p-6 space-y-4 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-rose-300">Kurye Kaydını Sil</h3>
            <p className="text-gray-300">
              <strong>{silinecekKurye.ad_soyad}</strong> ({silinecekKurye.telefon}) kaydını silmek istediğinize emin misiniz?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-950">
              <button
                type="button"
                onClick={() => setSilinecekKurye(null)}
                className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = silinecekKurye.id;
                  setSilinecekKurye(null);
                  await kuryeSil(id);
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 text-white font-black cursor-pointer"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      <OtpDogrulamaModali
        acikMi={Boolean(bekleyenOtpTalep)}
        baslik="Kurye Hakediş Ödeme OTP Onayı"
        aciklama={
          bekleyenOtpTalep
            ? `${bekleyenOtpTalep.kurye_adi || 'Kurye'} için ${bekleyenOtpTalep.tutar.toLocaleString('tr-TR')} ₺ hakediş ödemesini onaylamak için 6 haneli Authenticator kodunu giriniz.`
            : ''
        }
        onKapat={() => {
          setBekleyenOtpTalep(null);
          setBekleyenOtpDekont('');
        }}
        onOnaylandi={async () => {
          if (!bekleyenOtpTalep) return;
          await talepDurumGuncelle(bekleyenOtpTalep.id, 'odendi', bekleyenOtpDekont);
          setBekleyenOtpTalep(null);
          setBekleyenOtpDekont('');
          setDekontNotu('');
          setSayac((s) => s + 1);
        }}
      />

    </div>
  );
};
