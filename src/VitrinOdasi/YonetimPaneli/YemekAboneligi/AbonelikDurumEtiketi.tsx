import React from 'react';
import type { AbonelikDurumu } from '@/src/MalzemeCekmeceleri/YemekAboneligi/yemekAboneligiTipleri';

export const ABONELIK_DURUM_BILGILERI: Record<
  AbonelikDurumu,
  { etiket: string; renkSinifi: string }
> = {
  mutfak_onayi_bekliyor: {
    etiket: 'Mutfak Onayı Bekliyor',
    renkSinifi: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  odeme_bekliyor: {
    etiket: 'Ödeme Bekliyor',
    renkSinifi: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  },
  aktif: {
    etiket: 'Aktif Abonelik',
    renkSinifi: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  },
  tamamlandi: {
    etiket: 'Tamamlandı',
    renkSinifi: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
  },
  reddedildi: {
    etiket: 'Reddedildi',
    renkSinifi: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  },
  iptal: {
    etiket: 'İptal Edildi',
    renkSinifi: 'bg-zinc-600/25 text-zinc-300 border-zinc-500/40',
  },
};

export const AbonelikDurumEtiketi: React.FC<{ durum: AbonelikDurumu }> = ({ durum }) => {
  const bilgi = ABONELIK_DURUM_BILGILERI[durum] || ABONELIK_DURUM_BILGILERI.mutfak_onayi_bekliyor;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${bilgi.renkSinifi}`}
    >
      {bilgi.etiket}
    </span>
  );
};
