import React, { useState, useEffect, useRef } from 'react';
import { ShoppingBag, Clock, CheckCircle2, Bike, XCircle, X, Trash2, MapPin, Phone } from 'lucide-react';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import { koleksiyonuCanliDinle, belgeKaydet } from '@/src/veritabani/VeritabaniServisi';
import { tumSiparisleriCanliDinle } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/tumSiparisleriBirlestir';
import { siparisiTamamlananlaraArsivle, tamamlananAktifSiparisleriTemizle } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/siparisArsivServisi';
import { patronBildirimiEkle } from '@/src/MalzemeCekmeceleri/PatronBildirimServisi';
import { siparistenOtomatikBelgeKes, siparistenIadeBelgesiKes } from '@/src/MalzemeCekmeceleri/Finans/otomatikFaturaUretici';
import { siparisTeslimHakedisKaydet, siparisIptalHakedisGeriAl } from '@/src/MalzemeCekmeceleri/Finans/hakedisDefteriServisi';
import { iptalSonrasiPaytrIadesiUygula } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/siparisPaytrIadeYardimcisi';
import { kuryeyiHaritadaOdakla } from '@/src/MalzemeCekmeceleri/Kurye/kuryeKonumYardimcisi';
import { siparisOzetiEpostasiGonder } from '@/src/MalzemeCekmeceleri/Eposta/epostaServisi';
import { turkiyeSaatBicimlendir } from '@/src/MalzemeCekmeceleri/Yardimcilar/turkiyeTarihYardimcisi';

interface YonetimSiparis {
  id: string;
  kaynakKoleksiyonlar: string[];
  musteri: string;
  telefon: string;
  mutfak: string;
  mutfakId?: string;
  kuryeId?: string;
  kuryeTelefon?: string;
  kuryeTahminiDakika?: number;
  teslimatUcreti?: number;
  urunler: string;
  tutar: number;
  durum: 'hazirlaniyor' | 'teslime_hazir' | 'kuryede' | 'teslim_edildi' | 'iptal';
  durumMetni: string;
  saat: string;
  adres: string;
  atananKurye?: string;
  iptalKaynagi?: string;
  odemeDurumu?: string;
  iadeDurumu?: string;
}

const BASLANGIC_SIPARISLER: YonetimSiparis[] = [];

export const YonetimSiparisler: React.FC = () => {
  const [siparisler, setSiparisler5] = useState<YonetimSiparis[]>(BASLANGIC_SIPARISLER);
  const [kuryeler, setKuryeler] = useState<{ id: string; ad_soyad: string; telefon: string; arac_tipi?: string }[]>([]);
  const [iptalModalSiparis, setIptalModalSiparis] = useState<YonetimSiparis | null>(null);
  const [adminIptalGerekcesi, setAdminIptalGerekcesi] = useState('Yönetici / Sevk masası tarafından iptal edildi.');
  const [islemHatasi, setIslemHatasi] = useState<string | null>(null);
  const [arsivTemizleniyor, setArsivTemizleniyor] = useState(false);
  const [arsivMesaji, setArsivMesaji] = useState<string | null>(null);
  const hamSiparisHaritasiRef = useRef<Map<string, any>>(new Map());

  useEffect(() => {
    let aktif = true;
    let kuryeDurdur = () => {};

    // 1. Canlı kuryeleri dinle (Yalnızca veritabanındaki gerçek kuryeler)
    if (canliFirebaseAktifMi()) {
      kuryeDurdur = koleksiyonuCanliDinle<any>('kullanicilar', (kullanicilar) => {
        if (!aktif) return;
        const kuryeList = (kullanicilar || [])
          .filter((k) => k.rol === 'kurye')
          .map((k) => ({
            id: k.id || k.kimlik,
            ad_soyad: k.ad_soyad || 'Kurye',
            telefon: k.telefon || '',
            arac_tipi: k.arac_tipi || 'Motosiklet'
          }));
        setKuryeler(kuryeList);
      });
    }

    // 2. Canlı siparişleri dinle (aktif siparisler + tamamlanan_siparisler)
    const abonelikDurdur = tumSiparisleriCanliDinle((fbSiparisler) => {
      if (!aktif) return;
      if (!fbSiparisler || fbSiparisler.length === 0) {
        hamSiparisHaritasiRef.current = new Map();
        setSiparisler5([]);
        return;
      }
      const yeniHarita = new Map<string, any>();
      fbSiparisler.forEach((s) => {
        if (s?.id) yeniHarita.set(String(s.id), s);
      });
      hamSiparisHaritasiRef.current = yeniHarita;

      const donusturulen: YonetimSiparis[] = fbSiparisler.map((s) => {
        const hamDurum = String(s.durum || '').toLowerCase();
        const hamAsama = String(s.asama || '').toLowerCase();
        const normalizeDurum: YonetimSiparis['durum'] =
          hamDurum === 'iptal' ||
          hamDurum === 'iptal_edildi' ||
          hamAsama === 'iptal' ||
          hamAsama === 'iptal_edildi'
            ? 'iptal'
            : hamDurum === 'teslim_edildi' || hamAsama === 'teslim_edildi'
            ? 'teslim_edildi'
            : hamDurum === 'kuryede' || hamDurum === 'yolda' || hamAsama === 'kuryede'
            ? 'kuryede'
            : hamDurum === 'teslime_hazir' || hamAsama === 'teslime_hazir'
            ? 'teslime_hazir'
            : 'hazirlaniyor';

        return {
          id: s.id,
          kaynakKoleksiyonlar:
            Array.isArray(s._kaynakKoleksiyonlar) && s._kaynakKoleksiyonlar.length > 0
              ? s._kaynakKoleksiyonlar
              : ['siparisler'],
          musteri: s.musteri_adi || s.musteri || 'Müşteri',
          telefon: s.musteri_telefon || s.telefon || '',
          mutfak: s.mutfak_adi || s.mutfak || 'Yöresel Mutfak',
          mutfakId: s.mutfak_id,
          kuryeId: s.kurye_id,
          kuryeTelefon: s.kurye_telefon || '',
          kuryeTahminiDakika: Number(s.kurye_tahmini_dakika) || 15,
          teslimatUcreti: Number(s.teslimat_ucreti || s.teslimatUcreti || 0),
          urunler: Array.isArray(s.elemanlar)
            ? s.elemanlar.map((e: any) => `${e.yemek_baslik || e.baslik || 'Ürün'} (${e.adet}x)`).join(', ')
            : s.urunler || 'Ev Lezzeti Menüsü',
          tutar: Number(s.toplam_tutar) || Number(s.tutar) || 0,
          durum: normalizeDurum,
          durumMetni:
            s.durum_aciklamasi ||
            (normalizeDurum === 'teslim_edildi'
              ? 'Teslim Edildi ✓'
              : normalizeDurum === 'kuryede'
              ? 'Kurye Yolda'
              : normalizeDurum === 'teslime_hazir'
              ? 'Teslime Hazır'
              : normalizeDurum === 'iptal'
              ? 'İptal Edildi'
              : 'Fırında Pişiyor'),
          saat: s.olusturma_tarihi ? turkiyeSaatBicimlendir(s.olusturma_tarihi, false, '12:00') : '12:00',
          adres: s.teslimat_adresi_metni || s.adres || 'Afyonkarahisar',
          atananKurye: s.kurye_adi || s.atananKurye || '',
          iptalKaynagi: s.iptal_kaynagi,
          odemeDurumu: s.odeme_durumu || s.odemeDurumu || '',
          iadeDurumu: s.iade_durumu || ''
        };
      });
      setSiparisler5(donusturulen);
    });

    return () => {
      aktif = false;
      kuryeDurdur();
      abonelikDurdur();
    };
  }, []);

  const durumGuncelle = async (
    id: string,
    yeniDurum: 'hazirlaniyor' | 'teslime_hazir' | 'kuryede' | 'teslim_edildi' | 'iptal',
    iptalGerekcesi?: string
  ) => {
    const metinMap = {
      hazirlaniyor: 'Fırında Pişiyor',
      teslime_hazir: 'Teslime Hazır 📦',
      kuryede: 'Kurye Yolda 🛵',
      teslim_edildi: 'Başarıyla Teslim Edildi ✓',
      iptal: 'İptal Edildi ✕'
    };

    const temizGerekce = (iptalGerekcesi || 'Yönetim tarafından sipariş iptal edildi').trim();
    const durumAciklama = yeniDurum === 'iptal' ? `İptal Edildi (Yönetim): ${temizGerekce}` : metinMap[yeniDurum];
    const hedefSiparis = siparisler.find((s) => s.id === id);
    const hedefKoleksiyonlar =
      hedefSiparis?.kaynakKoleksiyonlar && hedefSiparis.kaynakKoleksiyonlar.length > 0
        ? hedefSiparis.kaynakKoleksiyonlar
        : ['siparisler'];
    const oncekiSiparisler = siparisler;

    setIslemHatasi(null);
    setSiparisler5(siparisler.map(s => s.id === id ? { ...s, durum: yeniDurum, durumMetni: durumAciklama } : s));

    try {
      const guncelZaman = new Date().toISOString();
      const guncellemeVerisi: Record<string, any> = {
        durum: yeniDurum,
        ...(yeniDurum === 'iptal'
          ? {
              asama: 'iptal',
              iptal_kaynagi: 'admin',
              iptal_gerekcesi: temizGerekce,
            }
          : { asama: yeniDurum }),
        durum_aciklamasi: durumAciklama,
        durumAciklamasi: durumAciklama,
        guncellenme_tarihi: guncelZaman,
      };

      const tamamlandi = yeniDurum === 'teslim_edildi' || yeniDurum === 'iptal';
      if (tamamlandi) {
        const arsiv = await siparisiTamamlananlaraArsivle({
          id,
          kaynakKoleksiyon: 'siparisler',
          tamVeri: hamSiparisHaritasiRef.current.get(id),
          guncellemeAlani: guncellemeVerisi,
        });
        if (!arsiv.arsivlendi) {
          setSiparisler5(oncekiSiparisler);
          setIslemHatasi(`#${id} siparişi MariaDB arşivine yazılamadı. İşlem geri alındı.`);
          return;
        }
      }

      // Aktif Firestore belgesini HEMEN silme (Vitrin teslim sonrası puanlama/durum ekranı için), varsa yalnızca güncelle
      const guncellenecekKoleksiyonlar = tamamlandi
        ? hedefKoleksiyonlar.filter((k) => k === 'siparisler')
        : hedefKoleksiyonlar;

      if (guncellenecekKoleksiyonlar.length > 0) {
        const sonuclar: boolean[] = [];
        for (const koleksiyonAdi of guncellenecekKoleksiyonlar) {
          sonuclar.push(await belgeKaydet(koleksiyonAdi, id, guncellemeVerisi));
        }

        if (sonuclar.some((basarili) => !basarili)) {
          setSiparisler5(oncekiSiparisler);
          setIslemHatasi(`#${id} siparişi veritabanında güncellenemedi.`);
          return;
        }
      }

      // 🔔 Durum Bildirimi Ekle
      patronBildirimiEkle(
        yeniDurum === 'iptal' ? 'iade_talebi' : 'siparis_durumu',
        yeniDurum === 'iptal' ? 'Sipariş Yönetim Tarafından İptal Edildi ⚠️' : 'Sipariş Durumu Güncellendi',
        `#${id} nolu sipariş durumu: ${durumAciklama}`,
        id
      );

      if (yeniDurum === 'teslim_edildi' && hedefSiparis) {
        const ham = hamSiparisHaritasiRef.current.get(id);
        void siparisOzetiEpostasiGonder({
          aliciEposta: ham?.musteri_eposta || ham?.eposta || undefined,
          hedefId: ham?.musteri_id || undefined,
          telefon: hedefSiparis.telefon || ham?.musteri_telefon || undefined,
          siparisKodu: hedefSiparis.id,
          durum: 'teslim_edildi',
          musteriAdi: hedefSiparis.musteri,
          mutfakAdi: hedefSiparis.mutfak,
          tutar: hedefSiparis.tutar,
          adres: hedefSiparis.adres,
          odemeYontemi: ham?.odeme_yontemi || undefined,
          urunler: hedefSiparis.urunler,
        });
      } else if (yeniDurum === 'iptal' && hedefSiparis) {
        const ham = hamSiparisHaritasiRef.current.get(id);
        void siparisOzetiEpostasiGonder({
          aliciEposta: ham?.musteri_eposta || ham?.eposta || undefined,
          hedefId: ham?.musteri_id || undefined,
          telefon: hedefSiparis.telefon || ham?.musteri_telefon || undefined,
          siparisKodu: hedefSiparis.id,
          durum: 'iptal',
          musteriAdi: hedefSiparis.musteri,
          mutfakAdi: hedefSiparis.mutfak,
          tutar: hedefSiparis.tutar,
          adres: hedefSiparis.adres,
          odemeYontemi: ham?.odeme_yontemi || undefined,
          urunler: hedefSiparis.urunler,
          iptalGerekcesi: temizGerekce,
        });
      }
      if (yeniDurum === 'teslim_edildi') {
        if (hedefSiparis) {
          const ham = hamSiparisHaritasiRef.current.get(id);
          const teslimVerisi = {
            id: hedefSiparis.id,
            siparis_kodu: hedefSiparis.id,
            musteri_id: ham?.musteri_id,
            musteri_adi: hedefSiparis.musteri,
            musteri_telefon: hedefSiparis.telefon || ham?.musteri_telefon,
            musteri_eposta: ham?.musteri_eposta || ham?.eposta,
            mutfak_id: hedefSiparis.mutfakId,
            mutfak_adi: hedefSiparis.mutfak,
            kurye_id: hedefSiparis.kuryeId,
            kurye_adi: hedefSiparis.atananKurye,
            kurye_telefon: hedefSiparis.kuryeTelefon,
            teslimat_ucreti: hedefSiparis.teslimatUcreti,
            toplam_tutar: hedefSiparis.tutar,
            durum: 'teslim_edildi'
          };
          siparistenOtomatikBelgeKes(teslimVerisi).catch((err) => {
            console.warn('Otomatik belge kesme hatası:', err);
          });
          siparisTeslimHakedisKaydet(teslimVerisi)
            .then((sonuc) => {
              if (sonuc.mutfakHakedis === 0 && sonuc.kuryeHakedis === 0) {
                setIslemHatasi(
                  `#${id} teslim edildi ancak mutfak/kurye hakedişi yazılamadı (mutfak_id/kurye_id kontrol edin).`
                );
              }
            })
            .catch((err) => {
              console.warn('Hakediş yazım hatası:', err);
              setIslemHatasi(`#${id} hakediş defterine yazılamadı.`);
            });
        }
      } else if (yeniDurum === 'iptal') {
        const paytrIade = await iptalSonrasiPaytrIadesiUygula({
          siparisId: id,
          hamSiparis: hamSiparisHaritasiRef.current.get(id),
          gerekce: temizGerekce,
        });
        if (paytrIade.islemYapildi && !paytrIade.basarili) {
          setIslemHatasi(
            `#${id} siparişi iptal edildi fakat PayTR kart iadesi başarısız: ${paytrIade.mesaj || 'Sanal POS sekmesinden kontrol edin.'}`
          );
        }
        siparistenIadeBelgesiKes(id, temizGerekce).catch(() => {});
        siparisIptalHakedisGeriAl(id, temizGerekce).catch(() => {});
      }
    } catch (hata) {
      console.warn('Sipariş durum güncelleme hatası:', hata);
      setSiparisler5(oncekiSiparisler);
      setIslemHatasi(`#${id} sipariş durumu güncellenirken beklenmeyen bir hata oluştu.`);
    }
  };

  const kuryeAta = async (siparisId: string, kuryeAdi: string, tahminiDakika?: number) => {
    const secilenKurye = kuryeler.find((k) => k.ad_soyad === kuryeAdi);
    const kuryeId = secilenKurye?.id || '';
    const kuryeTelefon = secilenKurye?.telefon || '';
    const hedefSiparis = siparisler.find((s) => s.id === siparisId);
    const guncelDakika = Number(tahminiDakika || hedefSiparis?.kuryeTahminiDakika || 15);
    const hedefKoleksiyonlar =
      hedefSiparis?.kaynakKoleksiyonlar && hedefSiparis.kaynakKoleksiyonlar.length > 0
        ? hedefSiparis.kaynakKoleksiyonlar
        : ['siparisler'];
    const oncekiSiparisler = siparisler;

    setIslemHatasi(null);
    setSiparisler5(
      siparisler.map((s) =>
        s.id === siparisId
          ? {
              ...s,
              atananKurye: kuryeAdi,
              kuryeId,
              kuryeTelefon: kuryeAdi ? kuryeTelefon : '',
              kuryeTahminiDakika: guncelDakika,
            }
          : s
      )
    );

    try {
      const durumMetniAlan = hedefSiparis?.durum || 'hazirlaniyor';

      const sonuclar: boolean[] = [];
      for (const koleksiyonAdi of hedefKoleksiyonlar) {
        sonuclar.push(
          await belgeKaydet(koleksiyonAdi, siparisId, {
            durum: durumMetniAlan,
            ...(kuryeAdi
              ? {
                  ...(kuryeId ? { kurye_id: kuryeId } : {}),
                  kurye_adi: kuryeAdi,
                  kurye_telefon: kuryeTelefon,
                  kurye_tahmini_dakika: guncelDakika,
                  atananKurye: kuryeAdi,
                }
              : {
                  kurye_id: null,
                  kurye_adi: '',
                  kurye_telefon: '',
                  kurye_tahmini_dakika: null,
                  atananKurye: '',
                }),
            guncellenme_tarihi: new Date().toISOString()
          })
        );
      }

      if (sonuclar.some((basarili) => !basarili)) {
        setSiparisler5(oncekiSiparisler);
        setIslemHatasi(`#${siparisId} için kurye ataması kaydedilemedi.`);
        return;
      }

      if (kuryeAdi) {
        // 🔔 Kurye Atama Bildirimi
        patronBildirimiEkle(
          'siparis_durumu',
          'Kurye Atandı',
          `#${siparisId} nolu siparişe ${kuryeAdi} atandı (~${guncelDakika} dk).`,
          siparisId
        );
      }
    } catch (hata) {
      console.warn('Kurye atama hatası:', hata);
      setSiparisler5(oncekiSiparisler);
      setIslemHatasi(`#${siparisId} için kurye ataması yapılırken hata oluştu.`);
    }
  };

  const arsivlenebilirAktifSayisi = siparisler.filter(
    (s) => (s.durum === 'teslim_edildi' || s.durum === 'iptal') && s.kaynakKoleksiyonlar.includes('siparisler')
  ).length;

  const arsivTemizle = async (enAzYasDakika: number) => {
    if (arsivTemizleniyor) return;
    setArsivTemizleniyor(true);
    setArsivMesaji(null);
    setIslemHatasi(null);
    try {
      const sonuc = await tamamlananAktifSiparisleriTemizle({
        koleksiyon: 'siparisler',
        enAzYasDakika,
      });
      if (sonuc.taranan === 0) {
        setArsivMesaji(
          `Vitrin teslim sonrası puanlama ekranı için son ${enAzYasDakika} dk içindeki kayıtlar korundu; temizlenecek daha eski sipariş yok.`
        );
      } else {
        setArsivMesaji(
          `${sonuc.taranan} kayıt doğrulandı (${sonuc.arsivlenen} yeni arşiv), ${sonuc.temizlenen} sipariş aktif tablodan temizlendi.`
        );
      }
    } catch {
      setIslemHatasi('Arşiv temizliği sırasında hata oluştu.');
    } finally {
      setArsivTemizleniyor(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Üst Bilgi */}
      <div className="p-4 rounded-2xl bg-[#180A1F] border border-[#3E1646] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-white text-sm">Canlı Sevk, Kurye Atama & Sipariş Durum Kontrolü</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {arsivlenebilirAktifSayisi > 0 && (
            <>
              <button
                type="button"
                disabled={arsivTemizleniyor}
                onClick={() => arsivTemizle(120)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-950/80 hover:bg-purple-900 border border-purple-700/60 text-purple-200 text-xs font-bold disabled:opacity-50 cursor-pointer"
                title="Arşivlenmiş ve en az 2 saat (120 dk) geçmiş aktif siparişleri temizler"
              >
                <Trash2 className="w-3.5 h-3.5 text-amber-400" />
                <span>{arsivTemizleniyor ? 'Temizleniyor...' : `2+ Saat Eski Temizle (${arsivlenebilirAktifSayisi})`}</span>
              </button>
              <button
                type="button"
                disabled={arsivTemizleniyor}
                onClick={() => arsivTemizle(60)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold disabled:opacity-50 cursor-pointer"
                title="En az 1 saat (60 dk) geçmiş tamamlanan aktif siparişleri arşiv kontrolünden sonra temizler"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>1+ Saat Eski Temizle</span>
              </button>
            </>
          )}
          <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5 bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-900/40">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            Tam Yetkili Sevk Masası (%100 Canlı)
          </span>
        </div>
      </div>

      {arsivMesaji && (
        <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center justify-between gap-2">
          <span>{arsivMesaji}</span>
          <button type="button" onClick={() => setArsivMesaji(null)} className="text-emerald-300 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {islemHatasi && (
        <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs font-bold flex items-center justify-between gap-2">
          <span>{islemHatasi}</span>
          <button type="button" onClick={() => setIslemHatasi(null)} className="text-rose-300 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sipariş Listesi Kartları */}
      <div className="grid grid-cols-1 gap-3.5">
        {siparisler.map((sip) => (
          <div
            key={sip.id}
            className="p-4 rounded-2xl bg-[#180A1F] border border-[#3E1646] hover:border-amber-500/40 transition-all space-y-3 shadow-md"
          >
            {/* Kart Üst Satırı */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-purple-950 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono font-extrabold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20">
                  {sip.id}
                </span>
                <span className="text-gray-400">•</span>
                <span className="text-gray-300 font-semibold flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-gray-500" /> {sip.saat}
                </span>
              </div>

              {/* Anlık Durum Rozeti */}
              <div>
                {sip.durum === 'hazirlaniyor' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-300 font-bold">
                    <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin-slow" />
                    <span>{sip.durumMetni}</span>
                  </span>
                )}
                {sip.durum === 'teslime_hazir' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 font-bold">
                    <ShoppingBag className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{sip.durumMetni}</span>
                  </span>
                )}
                {sip.durum === 'kuryede' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-950/60 border border-blue-500/40 text-blue-300 font-bold">
                    <Bike className="w-3.5 h-3.5 text-blue-400" />
                    <span>{sip.durumMetni}</span>
                  </span>
                )}
                {sip.durum === 'teslim_edildi' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{sip.durumMetni}</span>
                  </span>
                )}
                {sip.durum === 'iptal' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 font-bold">
                    <XCircle className="w-3.5 h-3.5 text-rose-400" />
                    <span>{sip.durumMetni}</span>
                  </span>
                )}
              </div>
            </div>

            {sip.durum === 'kuryede' && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-950/50 border border-sky-500/40 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-sky-300">
                    <Bike className="w-4 h-4 text-sky-400" />
                    <span>{sip.atananKurye ? `Paket Yolda: ${sip.atananKurye}` : 'Paket Kuryede (Kurye Atanmadı)'}</span>
                  </span>
                  {sip.kuryeTelefon && (
                    <a
                      href={`tel:${sip.kuryeTelefon.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300 hover:underline"
                    >
                      <Phone className="w-3 h-3" />
                      <span>{sip.kuryeTelefon}</span>
                    </a>
                  )}
                </div>
                {(sip.atananKurye || sip.kuryeId) && (
                  <button
                    type="button"
                    onClick={() =>
                      kuryeyiHaritadaOdakla({
                        kuryeId: sip.kuryeId,
                        kuryeAdi: sip.atananKurye,
                        kuryeTelefon: sip.kuryeTelefon,
                        siparisId: sip.id,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Canlı Konum</span>
                  </button>
                )}
              </div>
            )}

            {/* Bilgi Gövdesi */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="space-y-1">
                <span className="text-gray-400 block text-[11px]">Müşteri & Teslimat:</span>
                <p className="text-white font-bold">{sip.musteri}</p>
                <p className="text-gray-400 font-mono text-[11px]">{sip.telefon}</p>
                <p className="text-amber-200/80 text-[11px] line-clamp-1">{sip.adres}</p>
              </div>

              <div className="space-y-1">
                <span className="text-gray-400 block text-[11px]">Ürünler & Mutfak:</span>
                <p className="text-amber-300 font-semibold">{sip.mutfak}</p>
                <p className="text-gray-300 text-[11px] line-clamp-2">{sip.urunler}</p>
              </div>

              <div className="space-y-1 flex flex-col justify-between">
                <div>
                  <span className="text-gray-400 block text-[11px]">Sipariş Tutarı:</span>
                  <p className="text-lg font-black text-white">{sip.tutar} ₺</p>
                  {sip.iadeDurumu === 'iade_edildi' ? (
                    <span className="text-[10px] font-bold text-purple-300">PayTR Kart İadesi Tamamlandı</span>
                  ) : sip.odemeDurumu === 'odendi' ? (
                    <span className="text-[10px] font-bold text-emerald-400">Online Ödendi</span>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Aksiyon Çubuğu: Durum Değiştir & Kurye Ata */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-purple-300 font-medium flex items-center gap-1">
                  <Bike className="w-3.5 h-3.5 text-amber-400" /> Atanan Kurye:
                </span>
                <select
                  value={sip.atananKurye || ''}
                  onChange={(e) => kuryeAta(sip.id, e.target.value, sip.kuryeTahminiDakika || 15)}
                  className="bg-[#130713] border border-purple-800/60 rounded-xl px-2.5 py-1 text-xs text-amber-300 focus:outline-none focus:border-amber-400 font-semibold"
                >
                  <option value="">Kurye Seçilmedi</option>
                  {kuryeler.map((k) => (
                    <option key={k.id} value={k.ad_soyad}>
                      {k.ad_soyad} ({k.arac_tipi || 'Motor'})
                    </option>
                  ))}
                </select>
                {sip.atananKurye && (
                  <select
                    value={sip.kuryeTahminiDakika || 15}
                    onChange={(e) => kuryeAta(sip.id, sip.atananKurye || '', Number(e.target.value) || 15)}
                    className="bg-[#130713] border border-purple-800/60 rounded-xl px-2 py-1 text-[11px] text-emerald-300 font-bold focus:outline-none focus:border-amber-400"
                    title="Kurye tahmini varış süresi"
                  >
                    <option value={10}>~10 dk</option>
                    <option value={15}>~15 dk</option>
                    <option value={20}>~20 dk</option>
                    <option value={30}>~30 dk</option>
                  </select>
                )}
                {sip.kuryeTelefon && (
                  <a
                    href={`tel:${sip.kuryeTelefon.replace(/\s+/g, '')}`}
                    className="text-[11px] text-amber-300 hover:underline font-mono inline-flex items-center gap-1"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{sip.kuryeTelefon}</span>
                  </a>
                )}
                {(sip.atananKurye || sip.kuryeId) && (
                  <button
                    type="button"
                    onClick={() =>
                      kuryeyiHaritadaOdakla({
                        kuryeId: sip.kuryeId,
                        kuryeAdi: sip.atananKurye,
                        kuryeTelefon: sip.kuryeTelefon,
                        siparisId: sip.id,
                      })
                    }
                    className="px-2.5 py-1 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-900 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Haritada Gör</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-gray-400 mr-1">Durum Güncelle:</span>
                <button
                  type="button"
                  onClick={() => durumGuncelle(sip.id, 'hazirlaniyor')}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                    sip.durum === 'hazirlaniyor' ? 'bg-amber-500 text-purple-950' : 'bg-[#240A2C] text-gray-300 hover:bg-[#3D1446]'
                  }`}
                >
                  Hazırlanıyor
                </button>
                <button
                  type="button"
                  onClick={() => durumGuncelle(sip.id, 'teslime_hazir')}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                    sip.durum === 'teslime_hazir' ? 'bg-cyan-500 text-purple-950' : 'bg-[#240A2C] text-gray-300 hover:bg-[#3D1446]'
                  }`}
                >
                  Teslime Hazır
                </button>
                <button
                  type="button"
                  onClick={() => durumGuncelle(sip.id, 'kuryede')}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                    sip.durum === 'kuryede' ? 'bg-blue-500 text-white' : 'bg-[#240A2C] text-gray-300 hover:bg-[#3D1446]'
                  }`}
                >
                  Kurye Yolda
                </button>
                <button
                  type="button"
                  onClick={() => durumGuncelle(sip.id, 'teslim_edildi')}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                    sip.durum === 'teslim_edildi' ? 'bg-emerald-500 text-white' : 'bg-[#240A2C] text-gray-300 hover:bg-[#3D1446]'
                  }`}
                >
                  Teslim Edildi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIptalModalSiparis(sip);
                    setAdminIptalGerekcesi('Yönetici / Sevk masası tarafından iptal edildi.');
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                    sip.durum === 'iptal' ? 'bg-rose-600 text-white' : 'bg-[#240A2C] text-gray-300 hover:bg-[#3D1446]'
                  }`}
                >
                  İptal
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Yönetici Sipariş İptal Modalı (iptal_kaynagi: 'admin') */}
      {iptalModalSiparis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await durumGuncelle(iptalModalSiparis.id, 'iptal', adminIptalGerekcesi);
              setIptalModalSiparis(null);
            }}
            className="bg-[#180A1F] border border-rose-500/50 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-purple-950 pb-3">
              <div className="flex items-center gap-2">
                <XCircle className="w-5 h-5 text-rose-400" />
                <div>
                  <h4 className="text-sm font-extrabold text-white">Siparişi İptal Et (Yönetim)</h4>
                  <p className="text-[11px] text-purple-300">
                    #{iptalModalSiparis.id} • {iptalModalSiparis.mutfak}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="text-gray-300 font-semibold block mb-1.5">İptal Gerekçesi</label>
              <textarea
                rows={3}
                required
                value={adminIptalGerekcesi}
                onChange={(e) => setAdminIptalGerekcesi(e.target.value)}
                placeholder="Örn: Müşteri talebiyle veya operasyonel sebeple iptal edildi."
                className="w-full bg-[#120614] border border-purple-800/70 rounded-xl p-3 text-white outline-none focus:border-rose-400 resize-none"
              />
              <p className="text-[10px] text-amber-300/80 mt-1">
                Not: Sipariş iptal edildiğinde düşülen günlük porsiyon stokları Mutfak Paneli tarafından otomatik iade edilir.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-950">
              <button
                type="button"
                onClick={() => setIptalModalSiparis(null)}
                className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold cursor-pointer"
              >
                İptali Onayla
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
