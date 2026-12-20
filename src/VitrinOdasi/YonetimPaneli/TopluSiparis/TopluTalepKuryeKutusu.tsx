import React, { useEffect, useState } from 'react';
import { Bike, CheckCircle2 } from 'lucide-react';
import type {
  KuryeSecenegi,
  TopluSiparisPayi,
  TopluSiparisTalebi,
} from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisTipleri';

interface TopluTalepKuryeKutusuProps {
  talep: TopluSiparisTalebi;
  paylar: TopluSiparisPayi[];
  kalanMiktar: number;
  kuryeler: KuryeSecenegi[];
  onKuryeAta: (talepId: string, kurye: KuryeSecenegi) => Promise<boolean>;
  onTeslimTamamla: (talepId: string) => Promise<boolean>;
}

export const TopluTalepKuryeKutusu: React.FC<TopluTalepKuryeKutusuProps> = ({
  talep,
  paylar,
  kalanMiktar,
  kuryeler,
  onKuryeAta,
  onTeslimTamamla,
}) => {
  const [secilenKuryeId, setSecilenKuryeId] = useState<string>(talep.kurye_id || kuryeler[0]?.id || '');
  const [islemde, setIslemde] = useState(false);
  const [mesaj, setMesaj] = useState<{ tur: 'basarili' | 'hata'; metin: string } | null>(null);

  useEffect(() => {
    if (talep.kurye_id) {
      setSecilenKuryeId(talep.kurye_id);
    } else if (!secilenKuryeId && kuryeler[0]?.id) {
      setSecilenKuryeId(kuryeler[0].id);
    }
  }, [talep.kurye_id, kuryeler, secilenKuryeId]);

  const tumPaylarHazirMi =
    paylar.length > 0 &&
    kalanMiktar === 0 &&
    paylar.every((p) => p.durum === 'teslime_hazir' || p.durum === 'teslim_edildi');

  if (talep.durum === 'iptal') return null;

  if (talep.durum === 'teslim_edildi') {
    return (
      <div className="pt-3 border-t border-purple-950/70 flex items-center gap-2 text-xs text-emerald-300 font-semibold">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>
          Tek noktadan teslim tamamlandı
          {talep.kurye_adi ? ` · Kurye: ${talep.kurye_adi}` : ''}
        </span>
      </div>
    );
  }

  if (!tumPaylarHazirMi && !talep.kurye_id) return null;

  const kuryeAtamayiKaydet = async () => {
    const hedef = kuryeler.find((k) => k.id === secilenKuryeId);
    if (!hedef) {
      setMesaj({ tur: 'hata', metin: 'Lütfen atanacak kuryeyi seçin.' });
      return;
    }
    setIslemde(true);
    setMesaj(null);
    const ok = await onKuryeAta(talep.id, hedef);
    setIslemde(false);
    setMesaj(
      ok
        ? { tur: 'basarili', metin: `${hedef.ad_soyad} tek nokta teslimat için atandı.` }
        : { tur: 'hata', metin: 'Kurye ataması kaydedilemedi.' }
    );
  };

  const teslimiKapat = async () => {
    setIslemde(true);
    setMesaj(null);
    const ok = await onTeslimTamamla(talep.id);
    setIslemde(false);
    setMesaj(
      ok
        ? { tur: 'basarili', metin: 'Talep ve tüm mutfak payları teslim edildi olarak kapatıldı.' }
        : { tur: 'hata', metin: 'Teslim tamamlama işlemi başarısız oldu.' }
    );
  };

  return (
    <div className="pt-3 border-t border-cyan-500/30 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex items-center gap-1.5 font-bold text-cyan-300">
          <Bike className="w-4 h-4" />
          <span>
            {tumPaylarHazirMi
              ? 'Tüm paylar teslime hazır — tek noktadan kurye atayıp teslim edebilirsiniz'
              : `Atanan Kurye: ${talep.kurye_adi || 'Seçilmedi'}`}
          </span>
        </div>
        {talep.kurye_telefon && (
          <span className="font-mono text-gray-300">{talep.kurye_telefon}</span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <select
          value={secilenKuryeId}
          onChange={(e) => setSecilenKuryeId(e.target.value)}
          className="flex-1 bg-[#120415] border border-cyan-700/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
          aria-label="Teslimat kuryesi"
        >
          {kuryeler.length === 0 && <option value="">Sistemde kayıtlı kurye bulunamadı</option>}
          {kuryeler.map((k) => (
            <option key={k.id} value={k.id}>
              {k.ad_soyad} · {k.arac_tipi || 'Motosiklet'}{k.telefon ? ` (${k.telefon})` : ''}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={islemde || kuryeler.length === 0}
          onClick={() => void kuryeAtamayiKaydet()}
          className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-purple-950 text-xs font-black whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          Kurye Ata
        </button>

        {tumPaylarHazirMi && (
          <button
            type="button"
            disabled={islemde}
            onClick={() => void teslimiKapat()}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-purple-950 text-xs font-black flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Teslim Edildi Kapat</span>
          </button>
        )}
      </div>

      {mesaj && (
        <p className={`text-[11px] font-semibold ${mesaj.tur === 'basarili' ? 'text-emerald-400' : 'text-rose-400'}`}>
          {mesaj.metin}
        </p>
      )}
    </div>
  );
};
