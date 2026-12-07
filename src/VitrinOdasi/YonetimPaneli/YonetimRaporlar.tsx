import React, { useMemo, useState, useEffect } from 'react';
import { TrendingUp } from 'lucide-react';
import { useMusteriSiparisleri } from '@/src/MalzemeCekmeceleri/useMusteriSiparisleri';
import { useKomisyonYonetimi } from '@/src/MalzemeCekmeceleri/useKomisyonYonetimi';
import { siparisUrunTutariBul } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/tumSiparisleriBirlestir';
import { useCanliHakedisHareketleri } from '@/src/MalzemeCekmeceleri/Finans/useCanliHakedisHareketleri';
import { koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';

export const YonetimRaporlar: React.FC = () => {
  const { siparisler } = useMusteriSiparisleri();
  const { komisyonHesapla } = useKomisyonYonetimi();
  const { hareketler: mutfakHareketleri } = useCanliHakedisHareketleri(undefined, 'mutfak');
  const [mutfakHaritasi, setMutfakHaritasi] = useState<Record<string, any>>({});

  useEffect(() => {
    const durdur = koleksiyonuCanliDinle<any>('mutfaklar', (liste) => {
      const harita: Record<string, any> = {};
      for (const m of liste || []) {
        const id = String(m.id || m.kimlik || '');
        if (id) harita[id] = m;
      }
      setMutfakHaritasi(harita);
    });
    return () => durdur();
  }, []);

  const rapor = useMemo(() => {
    let toplamCiro = 0;
    let toplamKomisyon = 0;
    let toplamHakedis = 0;

    const defterSiparisAnahtarlari = new Set<string>();
    const iptalEdilenSiparisler = new Set<string>();

    for (const h of mutfakHareketleri) {
      if (h.hareket_tipi === 'iptal_kesintisi') {
        if (h.siparis_id) iptalEdilenSiparisler.add(String(h.siparis_id));
        if (h.siparis_kodu) iptalEdilenSiparisler.add(String(h.siparis_kodu));
      }
    }

    for (const h of mutfakHareketleri) {
      if (h.hareket_tipi !== 'siparis_hakedis') continue;
      if (h.siparis_id) defterSiparisAnahtarlari.add(String(h.siparis_id));
      if (h.siparis_kodu) defterSiparisAnahtarlari.add(String(h.siparis_kodu));

      const iptalMi =
        (h.siparis_id && iptalEdilenSiparisler.has(String(h.siparis_id))) ||
        (h.siparis_kodu && iptalEdilenSiparisler.has(String(h.siparis_kodu)));
      if (iptalMi) continue;

      toplamCiro += Number(h.brut_tutar || 0);
      toplamKomisyon += Number(h.komisyon_tutari || 0);
      toplamHakedis += Number(h.net_tutar || 0);
    }

    siparisler.forEach((siparis) => {
      // Sadece teslim edilmiş siparişleri baz al (komisyon ürün tutarından hesaplanır, teslimat ücreti hariç)
      if (siparis.durum === 'teslim_edildi' || siparis.asama === 'teslim_edildi') {
        const sid = String(siparis.id || '');
        const skod = String(siparis.siparis_kodu || siparis.siparisKodu || '');
        if ((sid && defterSiparisAnahtarlari.has(sid)) || (skod && defterSiparisAnahtarlari.has(skod))) {
          return;
        }
        const urunTutari = siparisUrunTutariBul(siparis);
        const mutfakBilgisi = mutfakHaritasi[String(siparis.mutfak_id || '')];
        const { komisyonTutari, platformBedeli, netHakedis } = komisyonHesapla(
          siparis.mutfak_id || '',
          urunTutari,
          mutfakBilgisi
        );
        toplamCiro += urunTutari;
        toplamKomisyon += komisyonTutari + platformBedeli;
        toplamHakedis += netHakedis;
      }
    });

    return { toplamCiro, toplamKomisyon, toplamHakedis };
  }, [siparisler, mutfakHareketleri, komisyonHesapla, mutfakHaritasi]);

  return (
    <div className="space-y-6">
      <div className="bg-[#1C0722] p-4 rounded-xl border border-purple-900/60">
        <h3 className="font-bold text-white mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-amber-400" />
          Finansal Özet (Teslimat Ücreti Hariç Ürün Matrahı &amp; Hakediş Defteri)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#120415] p-4 rounded-xl border border-purple-900/40">
            <p className="text-purple-300 text-xs">Toplam Ürün Cirosu (Teslimat Hariç)</p>
            <h3 className="text-2xl font-bold text-white">{rapor.toplamCiro.toFixed(2)} ₺</h3>
          </div>
          <div className="bg-[#120415] p-4 rounded-xl border border-purple-900/40">
            <p className="text-purple-300 text-xs">Toplam Komisyon &amp; Platform Kesintisi</p>
            <h3 className="text-2xl font-bold text-rose-400">-{rapor.toplamKomisyon.toFixed(2)} ₺</h3>
          </div>
          <div className="bg-[#120415] p-4 rounded-xl border border-purple-900/40">
            <p className="text-purple-300 text-xs">Toplam Mutfak Net Hakedişi</p>
            <h3 className="text-2xl font-bold text-emerald-400">{rapor.toplamHakedis.toFixed(2)} ₺</h3>
          </div>
        </div>
      </div>
    </div>
  );
};
