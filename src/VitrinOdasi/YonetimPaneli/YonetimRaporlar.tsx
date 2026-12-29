import React, { useMemo, useState, useEffect } from 'react';
import { TrendingUp, Download, Building2, Store, Layers } from 'lucide-react';
import { useMusteriSiparisleri } from '@/src/MalzemeCekmeceleri/useMusteriSiparisleri';
import { useKomisyonYonetimi } from '@/src/MalzemeCekmeceleri/useKomisyonYonetimi';
import {
  siparisUrunTutariBul,
  subeSiparisiMi,
} from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/tumSiparisleriBirlestir';
import { useCanliHakedisHareketleri } from '@/src/MalzemeCekmeceleri/Finans/useCanliHakedisHareketleri';
import {
  hareketSiparisAnahtarlari,
  kimlikAdaylariUret,
} from '@/src/MalzemeCekmeceleri/Finans/hakedisDefteriTipleri';
import {
  siparisAnahtarKumesiUret,
  siparisMutfakFinansiniCoz,
  siparisTeslimEdildiMi,
} from '@/src/MalzemeCekmeceleri/Finans/hakedisBakiyeYardimcisi';
import { koleksiyonuCanliDinle } from '@/src/veritabani/VeritabaniServisi';
import {
  turkiyeTakvimParcalari,
  turkiyeTarihiCoz,
} from '@/src/MalzemeCekmeceleri/Yardimcilar/turkiyeTarihYardimcisi';

type RaporAraligi = 'tumu' | 'bugun' | 'hafta' | 'ay';

function tarihAraligindaMi(hamTarih: unknown, aralik: RaporAraligi): boolean {
  if (aralik === 'tumu') return true;
  const tarih = turkiyeTarihiCoz(hamTarih);
  if (!tarih) return false;
  const simdi = new Date();
  if (aralik === 'hafta') {
    return simdi.getTime() - tarih.getTime() <= 7 * 24 * 60 * 60 * 1000;
  }
  const kayitParca = turkiyeTakvimParcalari(tarih);
  const simdiParca = turkiyeTakvimParcalari(simdi);
  if (!kayitParca || !simdiParca) return false;
  if (aralik === 'bugun') {
    return (
      kayitParca.yil === simdiParca.yil &&
      kayitParca.ay === simdiParca.ay &&
      kayitParca.gun === simdiParca.gun
    );
  }
  return kayitParca.yil === simdiParca.yil && kayitParca.ay === simdiParca.ay;
}

export const YonetimRaporlar: React.FC = () => {
  const { siparisler } = useMusteriSiparisleri();
  const { ayarlar } = useKomisyonYonetimi();
  const { hareketler: mutfakHareketleri } = useCanliHakedisHareketleri(undefined, 'mutfak');
  const [mutfakHaritasi, setMutfakHaritasi] = useState<Record<string, any>>({});
  const [topluTalepler, setTopluTalepler] = useState<any[]>([]);
  const [aralik, setAralik] = useState<RaporAraligi>('tumu');

  useEffect(() => {
    const durdur1 = koleksiyonuCanliDinle<any>('mutfaklar', (liste) => {
      const harita: Record<string, any> = {};
      for (const m of liste || []) {
        for (const anahtar of kimlikAdaylariUret(m)) {
          harita[anahtar] = m;
        }
      }
      setMutfakHaritasi(harita);
    });
    const durdur2 = koleksiyonuCanliDinle<any>('toplu_siparis_talepleri', (liste) => {
      setTopluTalepler(liste || []);
    });
    return () => {
      durdur1();
      durdur2();
    };
  }, []);

  const rapor = useMemo(() => {
    let mutfakCiro = 0;
    let toplamKomisyon = 0;
    let toplamHakedis = 0;
    let subeCiro = 0;
    let subeAdet = 0;
    let topluCiro = 0;
    let topluAdet = 0;
    let mutfakAdet = 0;

    const defterSiparisAnahtarlari = new Set<string>();
    const iptalEdilenSiparisler = new Set<string>();

    for (const h of mutfakHareketleri) {
      if (h.hareket_tipi === 'iptal_kesintisi') {
        for (const anahtar of hareketSiparisAnahtarlari(h)) {
          iptalEdilenSiparisler.add(anahtar);
        }
      }
    }

    for (const h of mutfakHareketleri) {
      if (h.hareket_tipi !== 'siparis_hakedis') continue;
      const sipAnahtarlar = hareketSiparisAnahtarlari(h);
      for (const anahtar of sipAnahtarlar) {
        defterSiparisAnahtarlari.add(anahtar);
      }
      if (sipAnahtarlar.some((a) => iptalEdilenSiparisler.has(a))) continue;
      if (!tarihAraligindaMi(h.olusturma_tarihi, aralik)) continue;

      mutfakCiro += Number(h.brut_tutar || 0);
      toplamKomisyon += Number(h.komisyon_tutari || 0);
      toplamHakedis += Number(h.net_tutar || 0);
      mutfakAdet += 1;
    }

    siparisler.forEach((siparis) => {
      const durum = String(siparis.durum || '').toLowerCase();
      if (['iptal', 'iptal_edildi', 'reddedildi', 'iade', 'iade_edildi'].includes(durum)) return;
      if (!tarihAraligindaMi(siparis.olusturma_tarihi || siparis.teslim_tarihi, aralik)) return;

      if (subeSiparisiMi(siparis)) {
        subeCiro += siparisUrunTutariBul(siparis);
        subeAdet += 1;
        return;
      }

      if (!siparisTeslimEdildiMi(siparis)) return;
      if (siparisAnahtarKumesiUret(siparis).some((a) => defterSiparisAnahtarlari.has(a))) {
        return;
      }
      const mutfakBilgisi = mutfakHaritasi[String(siparis.mutfak_id || siparis.mutfakId || '').trim()];
      const finans = siparisMutfakFinansiniCoz(siparis, ayarlar, mutfakBilgisi);
      mutfakCiro += finans.brutTutar;
      toplamKomisyon += finans.komisyonTutari + finans.platformBedeli;
      toplamHakedis += finans.netTutar;
      mutfakAdet += 1;
    });

    topluTalepler.forEach((t) => {
      const durum = String(t.durum || '').toLowerCase();
      const odeme = String(t.odeme_durumu || t.odemeDurumu || '').toLowerCase();
      if (durum === 'iptal' || durum === 'reddedildi') return;
      if (!['odendi', 'onaylandi'].includes(odeme) && durum !== 'tamamlandi' && durum !== 'teslim_edildi') {
        return;
      }
      if (!tarihAraligindaMi(t.olusturma_tarihi || t.teslim_tarihi, aralik)) return;
      topluCiro += Number(t.toplam_tutar || 0);
      topluAdet += 1;
    });

    return {
      mutfakCiro,
      toplamKomisyon,
      toplamHakedis,
      subeCiro,
      subeAdet,
      topluCiro,
      topluAdet,
      mutfakAdet,
      genelCiro: mutfakCiro + subeCiro + topluCiro,
    };
  }, [siparisler, mutfakHareketleri, ayarlar, mutfakHaritasi, topluTalepler, aralik]);

  const csvIndir = () => {
    const satirlar = [
      ['Kalem', 'Adet', 'Tutar (TL)'],
      ['Mutfak Teslim Edilen Ürün Cirosu', String(rapor.mutfakAdet), rapor.mutfakCiro.toFixed(2)],
      ['Mutfak Komisyon & Platform Kesintisi', String(rapor.mutfakAdet), rapor.toplamKomisyon.toFixed(2)],
      ['Mutfak Net Hakedişi', String(rapor.mutfakAdet), rapor.toplamHakedis.toFixed(2)],
      ['Şube (Gel-Al) Ürün Cirosu', String(rapor.subeAdet), rapor.subeCiro.toFixed(2)],
      ['Toplu Sipariş & İhale Cirosu', String(rapor.topluAdet), rapor.topluCiro.toFixed(2)],
      ['Genel Toplam Ürün Cirosu', String(rapor.mutfakAdet + rapor.subeAdet + rapor.topluAdet), rapor.genelCiro.toFixed(2)],
    ];
    const icerik = '\uFEFF' + satirlar.map((s) => s.map((h) => `"${h.replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob([icerik], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const bag = document.createElement('a');
    bag.href = url;
    bag.download = `afyon-finans-raporu-${aralik}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(bag);
    bag.click();
    document.body.removeChild(bag);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#1C0722] p-4 sm:p-5 rounded-xl border border-purple-900/60 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold text-white flex items-center gap-2 text-sm sm:text-base">
            <TrendingUp className="w-5 h-5 text-amber-400 shrink-0" />
            <span>Finansal Özet (Mutfak, Şube &amp; Toplu Sipariş Matrahı)</span>
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#120415] border border-purple-900/60 text-xs font-bold">
              {(
                [
                  { id: 'tumu', etiket: 'Tümü' },
                  { id: 'bugun', etiket: 'Bugün' },
                  { id: 'hafta', etiket: '7 Gün' },
                  { id: 'ay', etiket: 'Bu Ay' },
                ] as const
              ).map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setAralik(sec.id)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                    aralik === sec.id ? 'bg-amber-500 text-purple-950 font-black' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {sec.etiket}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={csvIndir}
              className="px-3 py-1.5 rounded-xl bg-purple-950 hover:bg-purple-900 border border-purple-700 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV İndir</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-[#120415] p-4 rounded-xl border border-amber-500/40">
            <p className="text-amber-300 text-xs font-semibold">Genel Platform Cirosu</p>
            <h3 className="text-2xl font-black text-white mt-1">{rapor.genelCiro.toFixed(2)} ₺</h3>
            <p className="text-[11px] text-gray-400 mt-1">
              {rapor.mutfakAdet + rapor.subeAdet + rapor.topluAdet} toplam işlem
            </p>
          </div>
          <div className="bg-[#120415] p-4 rounded-xl border border-purple-900/50">
            <p className="text-purple-300 text-xs flex items-center gap-1">
              <Store className="w-3.5 h-3.5 text-purple-400" />
              <span>Mutfak Cirosu ({rapor.mutfakAdet})</span>
            </p>
            <h3 className="text-2xl font-bold text-white mt-1">{rapor.mutfakCiro.toFixed(2)} ₺</h3>
            <p className="text-[11px] text-emerald-400 mt-1">
              Net Hakediş: {rapor.toplamHakedis.toFixed(2)} ₺
            </p>
          </div>
          <div className="bg-[#120415] p-4 rounded-xl border border-sky-900/50">
            <p className="text-sky-300 text-xs flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-sky-400" />
              <span>Şube Gel-Al Cirosu ({rapor.subeAdet})</span>
            </p>
            <h3 className="text-2xl font-bold text-sky-200 mt-1">{rapor.subeCiro.toFixed(2)} ₺</h3>
            <p className="text-[11px] text-rose-400 mt-1">
              Komisyon Kesintisi: -{rapor.toplamKomisyon.toFixed(2)} ₺
            </p>
          </div>
          <div className="bg-[#120415] p-4 rounded-xl border border-emerald-900/50">
            <p className="text-emerald-300 text-xs flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-emerald-400" />
              <span>Toplu İhale Cirosu ({rapor.topluAdet})</span>
            </p>
            <h3 className="text-2xl font-bold text-emerald-300 mt-1">{rapor.topluCiro.toFixed(2)} ₺</h3>
            <p className="text-[11px] text-gray-400 mt-1">Onaylı &amp; ödenen talepler</p>
          </div>
        </div>
      </div>
    </div>
  );
};
