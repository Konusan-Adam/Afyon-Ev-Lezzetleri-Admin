import React, { useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  MapPin,
  Phone,
  Store,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import type {
  AbonelikProgrami,
  PatronMudahaleDurumu,
} from '@/src/MalzemeCekmeceleri/YemekAboneligi/yemekAboneligiTipleri';
import { AbonelikDurumEtiketi } from './AbonelikDurumEtiketi';

interface AbonelikProgramKartiProps {
  program: AbonelikProgrami;
  islemde: boolean;
  onDurumGuncelle: (
    programId: string,
    durum: PatronMudahaleDurumu,
    mutfakNotu: string
  ) => Promise<{ basarili: boolean; mesaj: string }>;
}

const MUDAHALE_DURUMLARI: {
  deger: PatronMudahaleDurumu;
  etiket: string;
  renkSinifi: string;
}[] = [
  {
    deger: 'odeme_bekliyor',
    etiket: 'Onayla (Ödeme Bekliyor)',
    renkSinifi: 'bg-sky-600/20 hover:bg-sky-600/35 border-sky-500/50 text-sky-200',
  },
  {
    deger: 'aktif',
    etiket: 'Aktif Yap',
    renkSinifi: 'bg-emerald-600/20 hover:bg-emerald-600/35 border-emerald-500/50 text-emerald-200',
  },
  {
    deger: 'tamamlandi',
    etiket: 'Tamamlandı',
    renkSinifi: 'bg-purple-600/20 hover:bg-purple-600/35 border-purple-400/50 text-purple-200',
  },
  {
    deger: 'reddedildi',
    etiket: 'Reddet',
    renkSinifi: 'bg-rose-600/20 hover:bg-rose-600/35 border-rose-500/50 text-rose-200',
  },
  {
    deger: 'iptal',
    etiket: 'İptal Et',
    renkSinifi: 'bg-zinc-600/25 hover:bg-zinc-600/40 border-zinc-500/50 text-zinc-200',
  },
];

export const AbonelikProgramKarti: React.FC<AbonelikProgramKartiProps> = ({
  program,
  islemde,
  onDurumGuncelle,
}) => {
  const [gunlerAcik, setGunlerAcik] = useState(false);
  const [mutfakNotu, setMutfakNotu] = useState(program.mutfak_notu || '');
  const [sonucMesaji, setSonucMesaji] = useState<{ basarili: boolean; metin: string } | null>(null);

  const durumDegistir = async (hedefDurum: PatronMudahaleDurumu) => {
    setSonucMesaji(null);
    const yanit = await onDurumGuncelle(program.id, hedefDurum, mutfakNotu);
    setSonucMesaji({ basarili: yanit.basarili, metin: yanit.mesaj });
  };

  return (
    <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-black text-amber-300 bg-[#120415] px-2 py-0.5 rounded-lg border border-purple-900/70">
              #{program.program_kodu || program.id}
            </span>
            <AbonelikDurumEtiketi durum={program.durum} />
            {program.indirim_orani > 0 && (
              <span className="text-[11px] font-bold text-emerald-300 bg-emerald-950/50 border border-emerald-700/40 px-2 py-0.5 rounded-full">
                %{program.indirim_orani} İndirimli
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-200">
            <span className="inline-flex items-center gap-1 font-bold text-white">
              <User className="w-3.5 h-3.5 text-amber-400" />
              {program.musteri_adi}
            </span>
            {program.musteri_telefon && (
              <span className="inline-flex items-center gap-1 text-purple-200">
                <Phone className="w-3 h-3 text-purple-400" />
                {program.musteri_telefon}
              </span>
            )}
            <span className="inline-flex items-center gap-1 font-semibold text-amber-200">
              <Store className="w-3.5 h-3.5 text-amber-400" />
              {program.mutfak_adi}
            </span>
          </div>

          {program.teslimat_adresi && (
            <div className="flex items-start gap-1.5 text-[11px] text-gray-400">
              <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
              <span>{program.teslimat_adresi}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0 bg-[#120415] border border-purple-900/60 rounded-xl px-3.5 py-2">
          <div className="text-right">
            <div className="text-[10px] text-purple-300 font-semibold">Toplam Öğün</div>
            <div className="text-sm font-black text-white">{program.toplam_ogun} Gün/Öğün</div>
          </div>
          <div className="w-px h-7 bg-purple-900/60" />
          <div className="text-right">
            <div className="text-[10px] text-purple-300 font-semibold">Program Tutarı</div>
            <div className="text-sm font-black text-emerald-400">
              {program.toplam_tutar.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
            </div>
          </div>
        </div>
      </div>

      {/* Günler Takvimi Aç/Kapa */}
      <div>
        <button
          type="button"
          onClick={() => setGunlerAcik((v) => !v)}
          className="w-full px-3.5 py-2 rounded-xl bg-[#120415] hover:bg-[#23092A] border border-purple-900/60 text-xs font-bold text-purple-200 flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <span>Seçilen Günler & Menüler ({program.gunler.length})</span>
          </span>
          {gunlerAcik ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {gunlerAcik && (
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {program.gunler.length === 0 ? (
              <div className="col-span-full text-xs text-gray-400 p-3 bg-[#120415] rounded-xl">
                Bu programa ait gün detayı bulunamadı.
              </div>
            ) : (
              program.gunler.map((gun, idx) => (
                <div
                  key={gun.id || idx}
                  className={`p-2.5 rounded-xl border text-xs space-y-1 ${
                    gun.donduruldu_mu
                      ? 'bg-sky-950/30 border-sky-700/40'
                      : 'bg-[#120415] border-purple-900/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-amber-300">
                      {gun.tarih || `Gün ${idx + 1}`}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-950 text-purple-200 font-semibold">
                      {gun.donduruldu_mu ? 'Donduruldu' : gun.durum}
                    </span>
                  </div>
                  <div className="font-bold text-white flex items-center gap-1 truncate">
                    <UtensilsCrossed className="w-3 h-3 text-amber-400 shrink-0" />
                    <span className="truncate">{gun.yemek_adi}</span>
                  </div>
                  <div className="text-[11px] text-gray-400 flex items-center justify-between">
                    <span>
                      {gun.adet} Adet {gun.teslim_saati ? `• ${gun.teslim_saati}` : ''}
                    </span>
                    {gun.birim_fiyat > 0 && (
                      <span className="text-emerald-300 font-semibold">
                        {(gun.birim_fiyat * gun.adet).toLocaleString('tr-TR')} ₺
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Patron Durum Müdahalesi ve Mutfak Notu */}
      <div className="pt-2 border-t border-purple-900/50 space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={mutfakNotu}
            onChange={(e) => setMutfakNotu(e.target.value)}
            placeholder="Mutfak / Patron notu ekleyin (isteğe bağlı)..."
            className="flex-1 px-3 py-2 rounded-xl bg-[#120415] border border-purple-800/70 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {MUDAHALE_DURUMLARI.map((secenek) => (
            <button
              key={secenek.deger}
              type="button"
              disabled={islemde || program.durum === secenek.deger}
              onClick={() => durumDegistir(secenek.deger)}
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${secenek.renkSinifi}`}
            >
              {secenek.etiket}
            </button>
          ))}
        </div>

        {sonucMesaji && (
          <div
            className={`text-[11px] font-bold px-3 py-1.5 rounded-lg ${
              sonucMesaji.basarili
                ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/50'
                : 'bg-rose-950/60 text-rose-300 border border-rose-700/50'
            }`}
          >
            {sonucMesaji.metin}
          </div>
        )}
      </div>
    </div>
  );
};
