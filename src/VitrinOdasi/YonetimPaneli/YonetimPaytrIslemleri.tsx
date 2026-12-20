import React, { useEffect, useState } from 'react';
import { RefreshCw, RotateCcw, Search } from 'lucide-react';
import {
  paytrCanliDurumSorgula,
  paytrIslemleriListele,
  paytrKartIadesiYap,
  type PaytrIslemOzeti,
} from '@/src/MalzemeCekmeceleri/Finans/paytrIslemServisi';

const DURUM_ETIKETLERI: Record<PaytrIslemOzeti['durum'], { ad: string; renk: string }> = {
  odendi: { ad: 'Ödendi', renk: 'bg-emerald-950 text-emerald-300 border-emerald-700' },
  beklemede: { ad: 'Beklemede', renk: 'bg-amber-950 text-amber-300 border-amber-700' },
  basarisiz: { ad: 'Başarısız', renk: 'bg-rose-950 text-rose-300 border-rose-700' },
  iade_bekliyor: { ad: 'İade Bekliyor', renk: 'bg-blue-950 text-blue-300 border-blue-700' },
  iade_edildi: { ad: 'İade Edildi', renk: 'bg-purple-950 text-purple-300 border-purple-700' },
  kismi_iade: { ad: 'Kısmi İade', renk: 'bg-cyan-950 text-cyan-300 border-cyan-700' },
};

export const YonetimPaytrIslemleri: React.FC = () => {
  const [islemler, setIslemler] = useState<PaytrIslemOzeti[]>([]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [islemMesaji, setIslemMesaji] = useState<string | null>(null);

  const listeyiYenile = async () => {
    setYukleniyor(true);
    setIslemler(await paytrIslemleriListele(40));
    setYukleniyor(false);
  };

  useEffect(() => {
    void listeyiYenile();
  }, []);

  const iadeBaslat = async (kayit: PaytrIslemOzeti) => {
    setIslemMesaji('PayTR kart iadesi işleniyor...');
    const sonuc = await paytrKartIadesiYap({
      merchantOid: kayit.merchantOid,
      siparisId: kayit.siparis_id,
      gerekce: 'Yönetim PayTR işlem merkezinden iade edildi.',
    });
    setIslemMesaji(sonuc.mesaj);
    await listeyiYenile();
  };

  const canliSorgula = async (merchantOid: string) => {
    setIslemMesaji('PayTR sunucusundan sorgulanıyor...');
    const sonuc = await paytrCanliDurumSorgula(merchantOid);
    setIslemMesaji(sonuc.mesaj);
  };

  return (
    <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-purple-950">
        <div>
          <h3 className="text-sm font-black text-white">PayTR İşlem & Otomatik İade Kayıtları</h3>
          <p className="text-[11px] text-gray-400">Kalıcı PayTR ödeme oturumları, canlı doğrulama ve tek tıkla karta iade</p>
        </div>
        <button
          type="button"
          onClick={() => void listeyiYenile()}
          className="px-3 py-1.5 rounded-xl bg-purple-950 hover:bg-purple-900 text-purple-200 font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${yukleniyor ? 'animate-spin' : ''}`} />
          <span>Yenile</span>
        </button>
      </div>

      {islemMesaji && (
        <div className="p-3 rounded-xl bg-[#120415] border border-amber-500/40 text-amber-200 text-[11px] font-semibold">
          {islemMesaji}
        </div>
      )}

      {islemler.length === 0 ? (
        <p className="text-gray-400 text-center py-6">Henüz kayıtlı PayTR ödeme oturumu bulunmuyor.</p>
      ) : (
        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
          {islemler.map((k) => {
            const etiket = DURUM_ETIKETLERI[k.durum] || DURUM_ETIKETLERI.beklemede;
            const tl = (Number(k.toplamKurus || 0) / 100).toFixed(2);
            const iadeTl = (Number(k.iadeEdilenKurus || 0) / 100).toFixed(2);
            return (
              <div key={k.merchantOid} className="p-3 rounded-xl bg-[#120415] border border-purple-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-amber-300">{k.merchantOid}</span>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${etiket.renk}`}>{etiket.ad}</span>
                    {k.demoMod && <span className="text-[10px] text-gray-400">[Demo]</span>}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {k.musteriAdi || 'Müşteri'} • <strong className="text-white">{tl} ₺</strong>
                    {k.siparis_id ? ` • Sipariş #${k.siparis_id}` : ''}
                    {Number(k.iadeEdilenKurus || 0) > 0 ? ` • İade: ${iadeTl} ₺` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void canliSorgula(k.merchantOid)}
                    className="px-2.5 py-1.5 rounded-lg bg-purple-950 hover:bg-purple-900 text-purple-200 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Search className="w-3 h-3" /><span>Sorgula</span>
                  </button>
                  {(k.durum === 'odendi' || k.durum === 'kismi_iade') && (
                    <button
                      type="button"
                      onClick={() => void iadeBaslat(k)}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /><span>İade Et</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
