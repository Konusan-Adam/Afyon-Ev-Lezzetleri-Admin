import React, { useState, useEffect } from 'react';
import { RefreshCw, CheckCircle2, ShieldCheck, Flame, Database } from 'lucide-react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { canliFirebaseAktifMi, firebaseVeritabani } from '@/src/veritabani/FirebaseIstemcisi';
import { mariaDbKoleksiyonGetirDetayli, mariaDbSaglikKontrol } from '@/src/veritabani/MariaDbServisi';
import firebaseConfig from '../../../firebase-applet-config.json';

export interface HibritVeritabaniTeshisRaporu {
  bagliMi: boolean;
  mariaDbBagli: boolean;
  firebaseBagli: boolean;
  projeAdi: string;
  mesaj: string;
  mariaDbSonuclari: {
    saglik: boolean;
    mutfaklar: boolean;
    yemekler: boolean;
    kategoriler: boolean;
    tamamlanan_siparisler: boolean;
    canli_trafik: boolean;
  };
  firebaseCanliSonuclari: {
    siparisler: boolean;
    sube_siparisleri: boolean;
    kacirilan_siparisler: boolean;
    patron_bildirimleri: boolean;
  };
}

const TESHIS_OTURUM_ANAHTARI = 'afyon_hibrit_teshis_raporu_v1';
const TESHIS_ONBELLEK_SURESI_MS = 60 * 60 * 1000; // 60 dakika

function oturumdanTeshisOku(): { rapor: HibritVeritabaniTeshisRaporu; zamanMs: number } | null {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const ham = sessionStorage.getItem(TESHIS_OTURUM_ANAHTARI);
    if (!ham) return null;
    const cozumlenen = JSON.parse(ham);
    if (cozumlenen?.rapor && Number.isFinite(cozumlenen?.zamanMs)) {
      if (Date.now() - cozumlenen.zamanMs < TESHIS_ONBELLEK_SURESI_MS) {
        return cozumlenen;
      }
    }
  } catch {}
  return null;
}

let onbelleklenmisTeshisRaporu: HibritVeritabaniTeshisRaporu | null = oturumdanTeshisOku()?.rapor ?? null;
let sonTeshisZamaniMs = oturumdanTeshisOku()?.zamanMs ?? 0;

export const VeritabaniBaglantiPaneli: React.FC = () => {
  const [rapor, setRapor] = useState<HibritVeritabaniTeshisRaporu | null>(onbelleklenmisTeshisRaporu);
  const [testEdiliyor, setTestEdiliyor] = useState<boolean>(false);

  const testiCalistir = async (zorla = false) => {
    const simdi = Date.now();
    if (!zorla) {
      const tazeOturum = oturumdanTeshisOku();
      if (tazeOturum) {
        onbelleklenmisTeshisRaporu = tazeOturum.rapor;
        sonTeshisZamaniMs = tazeOturum.zamanMs;
        setRapor(tazeOturum.rapor);
        return;
      }
      if (onbelleklenmisTeshisRaporu && simdi - sonTeshisZamaniMs < TESHIS_ONBELLEK_SURESI_MS) {
        setRapor(onbelleklenmisTeshisRaporu);
        return;
      }
    }

    setTestEdiliyor(true);
    const aktifProjeEtiketi = firebaseConfig?.projectId
      ? `${firebaseConfig.projectId}${firebaseConfig.firestoreDatabaseId ? ` (${firebaseConfig.firestoreDatabaseId})` : ''}`
      : 'Yapılandırılmamış';

    try {
      const fbAktif = canliFirebaseAktifMi();

      const fbTekKayitTestEt = async (kolAdi: string): Promise<boolean> => {
        if (!fbAktif) return false;
        try {
          await getDocs(query(collection(firebaseVeritabani, kolAdi), limit(1)));
          return true;
        } catch {
          return false;
        }
      };

      const mariaKolTestEt = async (kolAdi: string): Promise<boolean> => {
        const res = await mariaDbKoleksiyonGetirDetayli(kolAdi, 1);
        return !res.hataOlustu;
      };

      const saglik = await mariaDbSaglikKontrol();
      const saglikOk = saglik.basarili;
      const mutOk = await mariaKolTestEt('mutfaklar');
      const yemOk = await mariaKolTestEt('yemekler');
      const katOk = await mariaKolTestEt('kategoriler');
      const tamOk = await mariaKolTestEt('tamamlanan_siparisler');
      const trafikOk = await mariaKolTestEt('canli_trafik');

      const [sipOk, subeSipOk, kacirilanOk, patBildOk] = await Promise.all([
        fbTekKayitTestEt('siparisler'),
        fbTekKayitTestEt('sube_siparisleri'),
        fbTekKayitTestEt('kacirilan_siparisler'),
        fbTekKayitTestEt('patron_bildirimleri'),
      ]);

      const mariaDbBagli = saglikOk && (mutOk || yemOk || katOk || tamOk || trafikOk);
      const firebaseBagli = sipOk || subeSipOk || kacirilanOk || patBildOk;
      const hepsiBagli = mariaDbBagli && firebaseBagli;

      const yeniRapor: HibritVeritabaniTeshisRaporu = {
        bagliMi: mariaDbBagli || firebaseBagli,
        mariaDbBagli,
        firebaseBagli,
        projeAdi: aktifProjeEtiketi,
        mesaj: hepsiBagli
          ? 'Hibrit mimari aktif: Katalog, arşiv & canlı trafik MariaDB, anlık sipariş akışları Firebase Firestore üzerinde çalışıyor.'
          : mariaDbBagli
          ? 'MariaDB API aktif; Firebase canlı akışında kota veya erişim sınırlaması algılandı.'
          : 'Veritabanı erişiminde gecikme veya bağlantı uyarısı var.',
        mariaDbSonuclari: {
          saglik: saglikOk,
          mutfaklar: mutOk,
          yemekler: yemOk,
          kategoriler: katOk,
          tamamlanan_siparisler: tamOk,
          canli_trafik: trafikOk,
        },
        firebaseCanliSonuclari: {
          siparisler: sipOk,
          sube_siparisleri: subeSipOk,
          kacirilan_siparisler: kacirilanOk,
          patron_bildirimleri: patBildOk,
        },
      };

      onbelleklenmisTeshisRaporu = yeniRapor;
      sonTeshisZamaniMs = Date.now();
      try {
        sessionStorage.setItem(
          TESHIS_OTURUM_ANAHTARI,
          JSON.stringify({ rapor: yeniRapor, zamanMs: sonTeshisZamaniMs })
        );
      } catch {}
      setRapor(yeniRapor);
    } catch {
      const hataRaporu: HibritVeritabaniTeshisRaporu = {
        bagliMi: false,
        mariaDbBagli: false,
        firebaseBagli: false,
        projeAdi: aktifProjeEtiketi,
        mesaj: 'Bağlantı testi sırasında beklenmeyen bir hata oluştu.',
        mariaDbSonuclari: { saglik: false, mutfaklar: false, yemekler: false, kategoriler: false, tamamlanan_siparisler: false, canli_trafik: false },
        firebaseCanliSonuclari: { siparisler: false, sube_siparisleri: false, kacirilan_siparisler: false, patron_bildirimleri: false },
      };
      setRapor(hataRaporu);
    } finally {
      setTestEdiliyor(false);
    }
  };

  useEffect(() => {
    void testiCalistir(false);
  }, []);

  const aktifDurum = Boolean(rapor?.mariaDbBagli && rapor?.firebaseBagli);

  return (
    <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#3E1646] pb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
            aktifDurum ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
          }`}>
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-white font-bold text-sm sm:text-base">Hibrit Veritabanı Teşhis Paneli (MariaDB + Firebase)</h3>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold border ${
                aktifDurum
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : rapor?.mariaDbBagli
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              }`}>
                {aktifDurum ? '🟢 HİBRİT SİSTEM AKTİF' : rapor?.mariaDbBagli ? '🟡 MARIADB AKTİF / FİREBASE KISITLI' : '🔴 BAĞLANTI UYARISI'}
              </span>
            </div>
            <p className="text-xs text-purple-300 mt-0.5">
              Katalog, kullanıcı, finans ve arşiv MariaDB sunucusunda; yalnızca anlık canlı akışlar Firebase Firestore üzerinde çalışır.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void testiCalistir(true)}
          disabled={testEdiliyor}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-900/60 hover:bg-purple-800 text-purple-200 text-xs font-bold transition border border-purple-700/50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${testEdiliyor ? 'animate-spin' : ''}`} />
          {testEdiliyor ? 'Test Ediliyor...' : 'Bağlantıyı Yeniden Test Et'}
        </button>
      </div>

      {rapor && (
        <div className="space-y-4">
          <div className={`p-4 rounded-xl text-xs border ${
            aktifDurum
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
              : 'bg-amber-950/40 border-amber-500/40 text-amber-200'
          }`}>
            <div className="flex items-center gap-2 font-bold mb-1">
              {aktifDurum ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <ShieldCheck className="w-4 h-4 text-amber-400" />}
              <span>{rapor.mesaj}</span>
            </div>
            <div className="text-[11px] opacity-80 mt-1 flex flex-wrap gap-x-4 gap-y-1">
              <span>MariaDB API: <span className="font-mono text-white font-bold">api.afyonevlezzetleri.com.tr</span></span>
              <span>Canlı Firebase Projesi: <span className="font-mono text-white font-bold">{rapor.projeAdi}</span></span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold text-purple-300 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span>MariaDB Kalıcı Katman (Katalog, Finans, Arşiv)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {Object.entries(rapor.mariaDbSonuclari).map(([alan, ok]) => (
                <div key={alan} className="bg-[#240D2F] border border-[#3E1646] rounded-xl p-3 flex items-center justify-between">
                  <span className="text-xs text-purple-200 font-semibold truncate mr-1">{alan}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold shrink-0 ${
                    ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-300'
                  }`}>
                    {ok ? 'Bağlı' : 'Hata'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold text-purple-300 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>Firebase Canlı Katman (Anlık Akışlar)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {Object.entries(rapor.firebaseCanliSonuclari).map(([koleksiyon, ok]) => (
                <div key={koleksiyon} className="bg-[#240D2F] border border-[#3E1646] rounded-xl p-3 flex items-center justify-between">
                  <span className="text-xs text-purple-200 font-semibold truncate mr-1">{koleksiyon}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold shrink-0 ${
                    ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {ok ? 'Canlı' : 'Kota/Beklemede'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
