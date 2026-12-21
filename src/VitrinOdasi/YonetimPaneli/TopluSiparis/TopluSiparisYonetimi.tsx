import React, { useEffect, useMemo, useState } from 'react';
import { Layers, SlidersHorizontal } from 'lucide-react';
import type { TopluSiparisDurumu } from '@/src/MalzemeCekmeceleri/TopluSiparis/topluSiparisTipleri';
import { useCanliTopluSiparisAyarlari } from '@/src/MalzemeCekmeceleri/TopluSiparis/useCanliTopluSiparisAyarlari';
import { useCanliTopluSiparisler } from '@/src/MalzemeCekmeceleri/TopluSiparis/useCanliTopluSiparisler';
import { TopluSiparisAyarlarEkrani } from './TopluSiparisAyarlarEkrani';
import { TopluSiparisOzetCubugu } from './TopluSiparisOzetCubugu';
import { TopluTalepKarti } from './TopluTalepKarti';

export interface TopluSiparisYonlendirmeBilgisi {
  talepIpucu?: string;
  anahtar: number;
}

interface TopluSiparisYonetimiProps {
  yonlendirme?: TopluSiparisYonlendirmeBilgisi | null;
}

export const TopluSiparisYonetimi: React.FC<TopluSiparisYonetimiProps> = ({ yonlendirme }) => {
  const {
    ayarlar,
    yukleniyor: ayarlarYukleniyor,
    kaydediliyor: ayarlarKaydediliyor,
    hata: ayarlarHata,
    kayitVarMi: ayarKayitVarMi,
    ayarlariYenile,
    ayarlariKaydet,
  } = useCanliTopluSiparisAyarlari(true);

  const {
    talepler,
    paylarHaritasi,
    atanabilirMutfaklar,
    kuryeler,
    yukleniyor,
    hata,
    yenile,
    eksikMiktariAta,
    odemeOnayiDegistir,
    talepBilgisiGuncelle,
    payDurumuGuncelle,
    kuryeAta,
    teslimiTamamla,
  } = useCanliTopluSiparisler(ayarlar.komisyonOrani);

  const [altSekme, setAltSekme] = useState<'talepler' | 'ayarlar'>('talepler');
  const [durumFiltresi, setDurumFiltresi] = useState<'tumu' | TopluSiparisDurumu>('tumu');
  const [aramaMetni, setAramaMetni] = useState('');

  useEffect(() => {
    if (!yonlendirme?.talepIpucu) return;
    setAltSekme('talepler');
    setDurumFiltresi('tumu');
    const ipucu = yonlendirme.talepIpucu;
    const eslesen = talepler.find(
      (t) =>
        t.id === ipucu ||
        t.talep_kodu === ipucu ||
        (t.talep_kodu && ipucu.includes(t.talep_kodu)) ||
        ipucu.includes(t.id)
    );
    const hedefEl =
      document.getElementById(`toplu-talep-${eslesen?.talep_kodu || eslesen?.id || ipucu}`) ||
      document.querySelector(`[data-talep-id="${eslesen?.id || ipucu}"]`);
    hedefEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [yonlendirme, talepler]);

  const filtrelenmis = useMemo(() => {
    const aranan = aramaMetni.trim().toLocaleLowerCase('tr-TR');
    return talepler.filter((t) => {
      if (durumFiltresi !== 'tumu' && t.durum !== durumFiltresi) return false;
      if (!aranan) return true;
      return `${t.id} ${t.talep_kodu || ''} ${t.baslik} ${t.musteri_adi} ${t.teslimat_adresi} ${t.kilitli_olcu}`
        .toLocaleLowerCase('tr-TR')
        .includes(aranan);
    });
  }, [talepler, durumFiltresi, aramaMetni]);

  const talepVurguluMu = (talepId: string, talepKodu?: string) => {
    const ipucu = yonlendirme?.talepIpucu;
    if (!ipucu) return false;
    return (
      ipucu === talepId ||
      (Boolean(talepKodu) && (ipucu === talepKodu || ipucu.includes(talepKodu!))) ||
      ipucu.includes(talepId)
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#180A1F] border border-[#3E1646] rounded-xl">
          <button
            type="button"
            onClick={() => setAltSekme('talepler')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors ${
              altSekme === 'talepler' ? 'bg-amber-500 text-purple-950' : 'text-gray-300 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Canlı Talepler & Kotalar</span>
          </button>
          <button
            type="button"
            onClick={() => setAltSekme('ayarlar')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors ${
              altSekme === 'ayarlar' ? 'bg-amber-500 text-purple-950' : 'text-gray-300 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Noktasına Kadar Ayarlar</span>
          </button>
        </div>

        <div className="text-xs font-semibold text-gray-400">
          Vitrin durumu:{' '}
          <span className={ayarlar.aktif_mi ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
            {ayarlar.aktif_mi ? 'Aktif' : 'Kapalı'}
          </span>
          <span className="mx-2" aria-hidden="true">·</span>
          Komisyon: <span className="font-mono text-amber-300">%{ayarlar.komisyonOrani}</span>
        </div>
      </div>

      {altSekme === 'ayarlar' ? (
        <TopluSiparisAyarlarEkrani
          ayarlar={ayarlar}
          yukleniyor={ayarlarYukleniyor}
          kaydediliyor={ayarlarKaydediliyor}
          hata={ayarlarHata}
          kayitVarMi={ayarKayitVarMi}
          onKaydet={ayarlariKaydet}
          onYenile={() => void ayarlariYenile()}
        />
      ) : (
        <div className="space-y-6">
          <TopluSiparisOzetCubugu
            talepler={talepler}
            durumFiltresi={durumFiltresi}
            aramaMetni={aramaMetni}
            yukleniyor={yukleniyor}
            onDurumSec={setDurumFiltresi}
            onAramaDegistir={setAramaMetni}
            onYenile={() => void yenile()}
          />

          {hata && (
            <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 font-semibold">
              {hata}
            </div>
          )}

          {yukleniyor && talepler.length === 0 ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-44 rounded-2xl bg-[#180A1F] border border-[#3E1646] animate-pulse" />
              ))}
            </div>
          ) : filtrelenmis.length === 0 ? (
            <div className="py-16 text-center bg-[#180A1F] border border-[#3E1646] rounded-2xl space-y-2">
              <Layers className="w-8 h-8 text-amber-400 mx-auto opacity-80" />
              <p className="text-sm font-bold text-white">Gösterilecek toplu sipariş talebi bulunamadı</p>
              <p className="text-xs text-gray-400">Yeni ihale talepleri açıldığında burada otomatik listelenir.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filtrelenmis.map((talep) => (
                <TopluTalepKarti
                  key={talep.id}
                  talep={talep}
                  paylar={paylarHaritasi.get(talep.id) || []}
                  atanabilirMutfaklar={atanabilirMutfaklar}
                  kuryeler={kuryeler}
                  vurguluMu={talepVurguluMu(talep.id, talep.talep_kodu)}
                  onAta={eksikMiktariAta}
                  onOdemeOnayiDegistir={odemeOnayiDegistir}
                  onGuncelle={talepBilgisiGuncelle}
                  onPayDurumuDegistir={payDurumuGuncelle}
                  onKuryeAta={kuryeAta}
                  onTeslimTamamla={teslimiTamamla}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
