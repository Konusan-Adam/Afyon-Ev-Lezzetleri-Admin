import React, { useState, useEffect, useRef } from 'react';
import { Megaphone, Save, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useCanliReklamAyarlari } from '@/src/MalzemeCekmeceleri/useCanliReklamAyarlari';
import { ReklamAyarlari } from '@/src/veritabani/GercekVeriYardimcisi';
import { AnaAfisAyarKarti } from './ReklamYonetimi/AnaAfisAyarKarti';
import { TepeSeritAyarKarti } from './ReklamYonetimi/TepeSeritAyarKarti';
import { KareReklamAyarKarti } from './ReklamYonetimi/KareReklamAyarKarti';
import { KuponAyarKarti } from './ReklamYonetimi/KuponAyarKarti';
import { MobilKampanyaAyarKarti } from './ReklamYonetimi/MobilKampanyaAyarKarti';
import { SistemUyariBandiAyarKarti } from './ReklamYonetimi/SistemUyariBandiAyarKarti';
import { useKampanyalar } from '@/src/MalzemeCekmeceleri/KampanyaCekmecesi';

export const YonetimReklamBanner: React.FC = () => {
  const { ayarlar: canliAyarlar, reklamAyarlariniGuncelle } = useCanliReklamAyarlari();
  const { kampanyalar, kampanyalariKaydet } = useKampanyalar();
  const [ayarlar, setAyarlar] = useState<ReklamAyarlari>(canliAyarlar);
  const [mobilKampanyalar, setMobilKampanyalar] = useState(kampanyalar);
  const [kaydedildi, setKaydedildi] = useState<boolean>(false);
  const [hataMesaji, setHataMesaji] = useState<string | null>(null);
  const [kaydediliyor, setKaydediliyor] = useState<boolean>(false);
  const reklamDuzenlendiRef = useRef<boolean>(false);
  const kampanyaDuzenlendiRef = useRef<boolean>(false);

  useEffect(() => {
    if (canliAyarlar && !reklamDuzenlendiRef.current) setAyarlar(canliAyarlar);
  }, [canliAyarlar]);

  useEffect(() => {
    if (kampanyalar && !kampanyaDuzenlendiRef.current) setMobilKampanyalar(kampanyalar);
  }, [kampanyalar]);

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setKaydediliyor(true);
    setHataMesaji(null);
    setKaydedildi(false);

    const basarili1 = await reklamAyarlariniGuncelle(ayarlar);
    const basarili2 = await kampanyalariKaydet(mobilKampanyalar);

    setKaydediliyor(false);
    if (basarili1 && basarili2) {
      reklamDuzenlendiRef.current = false;
      kampanyaDuzenlendiRef.current = false;
      setKaydedildi(true);
      setTimeout(() => setKaydedildi(false), 3500);
    } else if (!basarili1 && !basarili2) {
      setHataMesaji('Reklam ayarları ve mobil kampanyalar sunucuya kaydedilemedi.');
    } else if (!basarili1) {
      reklamDuzenlendiRef.current = true;
      kampanyaDuzenlendiRef.current = false;
      setHataMesaji('Reklam/afiş ayarları kaydedilemedi (mobil kampanyalar kaydedildi).');
    } else {
      reklamDuzenlendiRef.current = false;
      kampanyaDuzenlendiRef.current = true;
      setHataMesaji('Mobil kampanyalar kaydedilemedi (reklam/afiş ayarları kaydedildi).');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-purple-900/40">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-amber-400" />
            <span>Vitrin Afiş, Tepe Şerit ve Kare Reklam Yönetimi (%100 Canlı)</span>
          </h2>
          <p className="text-xs text-purple-300">
            Tepe duyuru şeridi, ana afiş alanı ve masaüstü kare reklam kutusunu doğrudan canlı MySQL veritabanı üzerinden yönetebilirsiniz.
          </p>
        </div>

        {kaydedildi && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 text-xs font-bold animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Tüm Reklam ve Afişler Canlıya Kaydedildi!</span>
          </div>
        )}
      </div>

      {hataMesaji && (
        <div className="p-4 rounded-xl bg-rose-950/90 border border-rose-500/80 text-rose-200 text-xs font-bold flex items-center gap-2 shadow-xl">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{hataMesaji}</span>
        </div>
      )}

      {/* 🚨 Canlı Test & Uyarı Kayan Yazı Şeridi (genel_ayarlar/sistem_uyari_bandi) */}
      <SistemUyariBandiAyarKarti />

      <form onSubmit={kaydet} className="space-y-6">
        {/* 1. Tepe İnce Duyuru Şeridi (3 Slayt) */}
        <TepeSeritAyarKarti 
          liste={ayarlar.tepeBantListesi || []} 
          onDegis={(yeni: any) => {
            reklamDuzenlendiRef.current = true;
            setAyarlar((eski: any) => ({ ...eski, tepeBantListesi: yeni }));
          }} 
        />

        {/* 2. Ana Vitrin Afişi (3 Slayt) */}
        <AnaAfisAyarKarti 
          liste={ayarlar.anaAfisListesi || []} 
          onDegis={(yeni: any) => {
            reklamDuzenlendiRef.current = true;
            setAyarlar((eski: any) => ({ ...eski, anaAfisListesi: yeni }));
          }} 
        />

        {/* 3. Masaüstü Kare Reklam Kutusu (3 Slayt) */}
        <KareReklamAyarKarti 
          liste={ayarlar.kareReklamListesi || []} 
          onDegis={(yeni: any) => {
            reklamDuzenlendiRef.current = true;
            setAyarlar((eski: any) => ({ ...eski, kareReklamListesi: yeni }));
          }} 
        />

        {/* 4. Mobil Kampanya Ayarları */}
        <MobilKampanyaAyarKarti
          liste={mobilKampanyalar}
          onDegis={(yeni) => {
            kampanyaDuzenlendiRef.current = true;
            setMobilKampanyalar(yeni);
          }}
        />

        {/* Alt Kaydet Butonu */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={kaydediliyor}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold text-sm shadow-lg shadow-orange-500/25 hover:from-amber-400 hover:to-orange-500 transition-all cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{kaydediliyor ? 'Canlıya Kaydediliyor...' : 'Reklam ve Afişleri Canlıya Kaydet'}</span>
          </button>
        </div>
      </form>

      {/* 5. Sepet İndirim Kuponu Ayarı (reklam formundan bağımsız kaydedilir) */}
      <KuponAyarKarti />
    </div>
  );
};
