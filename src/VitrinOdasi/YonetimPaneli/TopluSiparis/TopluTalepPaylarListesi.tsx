import React, { useState } from 'react';
import { Users, Phone, MapPin, ShieldAlert, UserCheck, ChevronDown, ChevronUp } from 'lucide-react';
import {
  TOPLU_PAY_DURUM_SECENEKLERI,
  type TopluPayDurumu,
  type TopluSiparisPayi,
} from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisTipleri';

interface TopluTalepPaylarListesiProps {
  birim: string;
  paylar: TopluSiparisPayi[];
  odemeOnayliMi: boolean;
  onPayDurumuDegistir: (payId: string, yeniDurum: TopluPayDurumu) => Promise<boolean>;
}

export const TopluTalepPaylarListesi: React.FC<TopluTalepPaylarListesiProps> = ({
  birim,
  paylar,
  odemeOnayliMi,
  onPayDurumuDegistir,
}) => {
  const [guncellenenId, setGuncellenenId] = useState<string | null>(null);
  const [acikDetayId, setAcikDetayId] = useState<string | null>(null);
  const [uyariMesaji, setUyariMesaji] = useState<string | null>(null);

  const durumSecildi = async (payId: string, yeniDurum: TopluPayDurumu) => {
    setUyariMesaji(null);
    if (!odemeOnayliMi && yeniDurum !== 'ustlenildi') {
      setUyariMesaji('Ödeme onayı verilmeden hazırlığa veya teslime geçilemez.');
      return;
    }
    setGuncellenenId(payId);
    const ok = await onPayDurumuDegistir(payId, yeniDurum);
    setGuncellenenId(null);
    if (!ok) {
      setUyariMesaji('Durum güncellenemedi. Ödeme onayını kontrol edin.');
    }
  };

  return (
    <div className="pt-3 border-t border-purple-950/70 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-purple-200">
          <Users className="w-3.5 h-3.5 text-amber-400" />
          <span>Katılan Mutfak &amp; Şube Payları ({paylar.length})</span>
        </div>
        {!odemeOnayliMi && paylar.length > 0 && (
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>Ödeme onayı olmadan hazırlığa başlanamaz</span>
          </div>
        )}
      </div>

      {uyariMesaji && (
        <p className="text-[11px] font-semibold text-rose-300">{uyariMesaji}</p>
      )}

      {paylar.length === 0 ? (
        <p className="text-[11px] text-gray-400">Bu ihale için henüz hiçbir mutfak pay üstlenmedi.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-purple-950/70 text-[11px] text-gray-400">
                <th className="py-1.5 pr-3 font-semibold">Mutfak &amp; İletişim Detayı</th>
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
                const konumKisa = [pay.mutfak_mahalle, pay.mutfak_ilce].filter(Boolean).join(', ');
                const detayAcik = acikDetayId === pay.id;
                const odemesizHazirliktaMi = !odemeOnayliMi && pay.durum !== 'ustlenildi';
                const gosterilenBirim = pay.olcu_birimi || birim;

                return (
                  <React.Fragment key={pay.id}>
                    <tr>
                      <td className="py-2.5 pr-3 align-top">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-semibold text-white">{pay.mutfak_adi}</span>
                          <span className="text-[11px] text-purple-300 font-normal">
                            · {pay.mutfak_tipi_etiket}
                          </span>
                          <button
                            type="button"
                            onClick={() => setAcikDetayId(detayAcik ? null : pay.id)}
                            className="inline-flex items-center gap-0.5 text-[11px] text-amber-300 hover:text-amber-200 cursor-pointer"
                          >
                            <span>Detay</span>
                            {detayAcik ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-[11px] text-gray-300">
                          {pay.mutfak_telefon && (
                            <a
                              href={`tel:${pay.mutfak_telefon.replace(/\s+/g, '')}`}
                              className="inline-flex items-center gap-1 font-mono text-amber-200 hover:text-amber-100"
                            >
                              <Phone className="w-3 h-3 shrink-0" />
                              <span>{pay.mutfak_telefon}</span>
                            </a>
                          )}
                          {konumKisa && (
                            <span className="inline-flex items-center gap-1 text-gray-300">
                              <MapPin className="w-3 h-3 shrink-0 text-purple-300" />
                              <span>{konumKisa}</span>
                            </span>
                          )}
                          {!pay.mutfak_telefon && !konumKisa && (
                            <span className="text-gray-500">İletişim bilgisi kayıtlı değil</span>
                          )}
                        </div>
                        {odemesizHazirliktaMi && (
                          <div className="text-[10px] font-semibold text-rose-300 mt-1">
                            Ödeme onayı beklenirken hazırlığa alınmış — onaylayın veya &quot;Üstlenildi&quot; konumuna çekin.
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-white font-semibold align-top">
                        {pay.ustlenilen_miktar} {gosterilenBirim}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-gray-200 align-top">
                        {pay.brut_hakedis.toFixed(2)} ₺
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-rose-300 align-top">
                        -{pay.komisyon_tutari.toFixed(2)} ₺
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-emerald-300 font-bold align-top">
                        {pay.net_hakedis.toFixed(2)} ₺
                      </td>
                      <td className="py-2.5 pl-3 text-right align-top">
                        <select
                          value={pay.durum}
                          disabled={guncellenenId === pay.id}
                          onChange={(e) => void durumSecildi(pay.id, e.target.value as TopluPayDurumu)}
                          className={`bg-[#120415] border border-purple-800/70 rounded-lg px-2 py-1 text-[11px] font-bold focus:outline-none focus:border-amber-400 ${durumStili}`}
                          aria-label={`${pay.mutfak_adi} pay durumu`}
                        >
                          {TOPLU_PAY_DURUM_SECENEKLERI.map((d) => {
                            const kilitli = !odemeOnayliMi && d.id !== 'ustlenildi';
                            return (
                              <option
                                key={d.id}
                                value={d.id}
                                disabled={kilitli}
                                className="text-white bg-[#120415]"
                              >
                                {d.etiket}{kilitli ? ' (Ödeme Gerekli)' : ''}
                              </option>
                            );
                          })}
                        </select>
                      </td>
                    </tr>
                    {detayAcik && (
                      <tr className="bg-[#120415]/60">
                        <td colSpan={6} className="px-3 py-2.5 text-[11px] text-gray-300">
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                            <span>
                              <strong className="text-gray-400">Mutfak ID:</strong>{' '}
                              <span className="font-mono text-gray-200">{pay.mutfak_id || '-'}</span>
                            </span>
                            {pay.mutfak_yetkili && (
                              <span className="inline-flex items-center gap-1">
                                <UserCheck className="w-3 h-3 text-emerald-400" />
                                <strong className="text-gray-400">Yetkili:</strong> {pay.mutfak_yetkili}
                              </span>
                            )}
                            <span>
                              <strong className="text-gray-400">Birim Fiyat:</strong>{' '}
                              <span className="font-mono tabular-nums text-white">{pay.birim_fiyat.toFixed(2)} ₺</span>
                            </span>
                            {pay.standart_onaylandi_mi && (
                              <span className="text-emerald-300">Standart gramaj onaylandı</span>
                            )}
                            {pay.atayan && (
                              <span>
                                <strong className="text-gray-400">Atayan:</strong> {pay.atayan}
                              </span>
                            )}
                            {pay.olusturma_tarihi && (
                              <span className="tabular-nums">
                                <strong className="text-gray-400">Alım Zamanı:</strong>{' '}
                                {new Date(pay.olusturma_tarihi).toLocaleString('tr-TR')}
                              </span>
                            )}
                          </div>
                          {pay.mutfak_adres && (
                            <p className="mt-1.5 text-gray-300">
                              <strong className="text-gray-400">Açık Adres:</strong> {pay.mutfak_adres}
                            </p>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
