import React, { useState } from 'react';
import { Users } from 'lucide-react';
import {
  TOPLU_PAY_DURUM_SECENEKLERI,
  type TopluPayDurumu,
  type TopluSiparisPayi,
} from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisTipleri';

interface TopluTalepPaylarListesiProps {
  birim: string;
  paylar: TopluSiparisPayi[];
  onPayDurumuDegistir: (payId: string, yeniDurum: TopluPayDurumu) => Promise<boolean>;
}

export const TopluTalepPaylarListesi: React.FC<TopluTalepPaylarListesiProps> = ({
  birim,
  paylar,
  onPayDurumuDegistir,
}) => {
  const [guncellenenId, setGuncellenenId] = useState<string | null>(null);

  const durumSecildi = async (payId: string, yeniDurum: TopluPayDurumu) => {
    setGuncellenenId(payId);
    await onPayDurumuDegistir(payId, yeniDurum);
    setGuncellenenId(null);
  };

  return (
    <div className="pt-3 border-t border-purple-950/70 space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-bold text-purple-200">
        <Users className="w-3.5 h-3.5 text-amber-400" />
        <span>Katılan Mutfak & Şube Payları ({paylar.length})</span>
      </div>

      {paylar.length === 0 ? (
        <p className="text-[11px] text-gray-400">Bu ihale için henüz hiçbir mutfak pay üstlenmedi.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[620px]">
            <thead>
              <tr className="border-b border-purple-950/70 text-[11px] text-gray-400">
                <th className="py-1.5 pr-3 font-semibold">Mutfak Adı</th>
                <th className="py-1.5 px-2 font-semibold text-right">Aldığı Miktar</th>
                <th className="py-1.5 px-2 font-semibold text-right">Brüt Hakediş</th>
                <th className="py-1.5 px-2 font-semibold text-right">Komisyon</th>
                <th className="py-1.5 px-2 font-semibold text-right">Net Hakediş</th>
                <th className="py-1.5 pl-3 font-semibold text-right">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-950/60">
              {paylar.map((pay) => {
                const durumStili =
                  TOPLU_PAY_DURUM_SECENEKLERI.find((d) => d.id === pay.durum)?.sinif ||
                  'text-gray-200';
                return (
                  <tr key={pay.id}>
                    <td className="py-2 pr-3">
                      <span className="font-semibold text-white">{pay.mutfak_adi}</span>
                      <span className="text-gray-400 font-normal"> · {pay.mutfak_tipi}</span>
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-white font-semibold">
                      {pay.ustlenilen_miktar} {birim}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-gray-200">
                      {pay.brut_hakedis.toFixed(2)} ₺
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-rose-300">
                      -{pay.komisyon_tutari.toFixed(2)} ₺
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-emerald-300 font-bold">
                      {pay.net_hakedis.toFixed(2)} ₺
                    </td>
                    <td className="py-2 pl-3 text-right">
                      <select
                        value={pay.durum}
                        disabled={guncellenenId === pay.id}
                        onChange={(e) => void durumSecildi(pay.id, e.target.value as TopluPayDurumu)}
                        className={`bg-[#120415] border border-purple-800/70 rounded-lg px-2 py-1 text-[11px] font-bold focus:outline-none focus:border-amber-400 ${durumStili}`}
                        aria-label={`${pay.mutfak_adi} pay durumu`}
                      >
                        {TOPLU_PAY_DURUM_SECENEKLERI.map((d) => (
                          <option key={d.id} value={d.id} className="text-white bg-[#120415]">
                            {d.etiket}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
