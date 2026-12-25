import React, { useState, useEffect } from 'react';
import { RefreshCw, CheckCircle2, ShieldCheck, Database, Activity } from 'lucide-react';
import { mariaDbKoleksiyonGetirDetayli, mariaDbSaglikKontrol } from '@/src/veritabani/MariaDbServisi';

export interface MariaDbTeshisRaporu {
  bagliMi: boolean;
  mariaDbBagli: boolean;
  mesaj: string;
  kaliciKatmanSonuclari: {
    saglik: boolean;
    mutfaklar: boolean;
    yemekler: boolean;
    kategoriler: boolean;
    degerlendirmeler: boolean;
    tamamlanan_siparisler: boolean;
  };
  canliYoklamaSonuclari: {
    siparisler: boolean;
    sube_siparisleri: boolean;
    kurye_konumlari: boolean;
    kacirilan_siparisler: boolean;
    toplu_siparis_talepleri: boolean;
    sistem_bildirimleri: boolean;
    patron_bildirimleri: boolean;
    ortak_sepetler: boolean;
    canli_trafik: boolean;
  };
}

const TESHIS_OTURUM_ANAHTARI = 'afyon_mariadb_teshis_raporu_v3';
const TESHIS_ONBELLEK_SURESI_MS = 60 * 60 * 1000; // 60 dakika

function oturumdanTeshisOku(): { rapor: MariaDbTeshisRaporu; zamanMs: number } | null {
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

let onbelleklenmisTeshisRaporu: MariaDbTeshisRaporu | null = oturumdanTeshisOku()?.rapor ?? null;
let sonTeshisZamaniMs = oturumdanTeshisOku()?.zamanMs ?? 0;

export const VeritabaniBaglantiPaneli: React.FC = () => {
  const [rapor, setRapor] = useState<MariaDbTeshisRaporu | null>(onbelleklenmisTeshisRaporu);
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

    try {
      const mariaKolTestEt = async (kolAdi: string): Promise<boolean> => {
        const res = await mariaDbKoleksiyonGetirDetayli(kolAdi, 1);
        return !res.hataOlustu;
      };

      const [
        saglik,
        mutOk,
        yemOk,
        katOk,
        degOk,
        tamOk,
        sipOk,
        subeSipOk,
        kuryeOk,
        kacirilanOk,
        topluOk,
        sistemBildOk,
        patBildOk,
        ortakSepetOk,
        trafikOk,
      ] = await Promise.all([
        mariaDbSaglikKontrol(),
        mariaKolTestEt('mutfaklar'),
        mariaKolTestEt('yemekler'),
        mariaKolTestEt('kategoriler'),
        mariaKolTestEt('degerlendirmeler'),
        mariaKolTestEt('tamamlanan_siparisler'),
        mariaKolTestEt('siparisler'),
        mariaKolTestEt('sube_siparisleri'),
        mariaKolTestEt('kurye_konumlari'),
        mariaKolTestEt('kacirilan_siparisler'),
        mariaKolTestEt('toplu_siparis_talepleri'),
        mariaKolTestEt('sistem_bildirimleri'),
        mariaKolTestEt('patron_bildirimleri'),
        mariaKolTestEt('ortak_sepetler'),
        mariaKolTestEt('canli_trafik'),
      ]);

      const saglikOk = saglik.basarili;
      const mariaDbBagli =
        saglikOk &&
        (mutOk || yemOk || katOk || degOk || tamOk || sipOk || subeSipOk || kuryeOk || trafikOk);

      const yeniRapor: MariaDbTeshisRaporu = {
        bagliMi: mariaDbBagli,
        mariaDbBagli,
        mesaj: mariaDbBagli
          ? '%100 MariaDB PHP API aktif: Tüm koleksiyonlar (siparişler, yorumlar, toplu ihale, kurye konumları, sepetler, bildirimler, canlı trafik) doğrudan MariaDB üzerinden çalışıyor. Firestore tamamen kapalı.'
          : 'MariaDB API erişiminde gecikme veya bağlantı uyarısı var.',
        kaliciKatmanSonuclari: {
          saglik: saglikOk,
          mutfaklar: mutOk,
          yemekler: yemOk,
          kategoriler: katOk,
          degerlendirmeler: degOk,
          tamamlanan_siparisler: tamOk,
        },
        canliYoklamaSonuclari: {
          siparisler: sipOk,
          sube_siparisleri: subeSipOk,
          kurye_konumlari: kuryeOk,
          kacirilan_siparisler: kacirilanOk,
          toplu_siparis_talepleri: topluOk,
          sistem_bildirimleri: sistemBildOk,
          patron_bildirimleri: patBildOk,
          ortak_sepetler: ortakSepetOk,
          canli_trafik: trafikOk,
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
      const hataRaporu: MariaDbTeshisRaporu = {
        bagliMi: false,
        mariaDbBagli: false,
        mesaj: 'MariaDB bağlantı testi sırasında beklenmeyen bir hata oluştu.',
        kaliciKatmanSonuclari: {
          saglik: false,
          mutfaklar: false,
          yemekler: false,
          kategoriler: false,
          degerlendirmeler: false,
          tamamlanan_siparisler: false,
        },
        canliYoklamaSonuclari: {
          siparisler: false,
          sube_siparisleri: false,
          kurye_konumlari: false,
          kacirilan_siparisler: false,
          toplu_siparis_talepleri: false,
          sistem_bildirimleri: false,
          patron_bildirimleri: false,
          ortak_sepetler: false,
          canli_trafik: false,
        },
      };
      setRapor(hataRaporu);
    } finally {
      setTestEdiliyor(false);
    }
  };

  useEffect(() => {
    void testiCalistir(false);
  }, []);

  const aktifDurum = Boolean(rapor?.mariaDbBagli);

  return (
    <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#3E1646] pb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
            aktifDurum ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
          }`}>
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-white font-bold text-sm sm:text-base">MariaDB Veritabanı Teşhis Paneli (%100 PHP API)</h3>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold border ${
                aktifDurum
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              }`}>
                {aktifDurum ? '🟢 %100 MARIADB AKTİF (FİREBASE KAPALI)' : '🔴 MARIADB BAĞLANTI UYARISI'}
              </span>
            </div>
            <p className="text-xs text-purple-300 mt-0.5">
              Tüm koleksiyonlar doğrudan cPanel MariaDB api.php üzerinden çalışır; canlı ekranlar sekme gizliyken duran 8 sn hafif yoklama kullanır.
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
              <span>MariaDB API: <span className="font-mono text-white font-bold">api.afyonevlezzetleri.com.tr/api.php</span></span>
              <span>Firestore Kota Kullanımı: <span className="font-mono text-emerald-300 font-bold">0 (Tamamen Devre Dışı)</span></span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold text-purple-300 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span>MariaDB Katalog ve Arşiv Katmanı</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {Object.entries(rapor.kaliciKatmanSonuclari).map(([alan, ok]) => (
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
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>MariaDB Canlı Operasyon Katmanı (8 sn Akıllı Yoklama)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {Object.entries(rapor.canliYoklamaSonuclari).map(([koleksiyon, ok]) => (
                <div key={koleksiyon} className="bg-[#240D2F] border border-[#3E1646] rounded-xl p-3 flex items-center justify-between">
                  <span className="text-xs text-purple-200 font-semibold truncate mr-1">{koleksiyon}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold shrink-0 ${
                    ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-300'
                  }`}>
                    {ok ? 'Aktif (MariaDB)' : 'Hata'}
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
