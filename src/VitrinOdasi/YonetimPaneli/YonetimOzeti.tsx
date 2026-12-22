import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Store,
  UtensilsCrossed,
  ShoppingBag,
  DollarSign,
  Users,
  CheckCircle2,
  X
} from 'lucide-react';
import { VeritabaniBaglantiPaneli } from './VeritabaniBaglantiPaneli';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import { koleksiyonuCanliDinle, belgeKaydet } from '@/src/veritabani/VeritabaniServisi';
import { tumSiparisleriCanliDinle, siparisUrunTutariBul } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/tumSiparisleriBirlestir';

export const YonetimOzeti: React.FC = () => {
  const [mutfakSayisi, setMutfakSayisi] = useState(0);
  const [bekleyenMutfaklar, setBekleyenMutfaklar] = useState<any[]>([]);
  const [yemekSayisi, setYemekSayisi] = useState(0);
  const [siparisSayisi, setSiparisSayisi] = useState(0);
  const [toplamCiro, setToplamCiro] = useState(0);
  const [sonSiparisler, setSonSiparisler] = useState<any[]>([]);
  const [onaylananId, setOnaylananId] = useState<string | null>(null);
  const [islemHatasi, setIslemHatasi] = useState<string | null>(null);

  useEffect(() => {
    if (!canliFirebaseAktifMi()) return;

    const mutfakDurdur = koleksiyonuCanliDinle<any>('mutfaklar', (liste) => {
      const tumu = liste || [];
      const onaylilar = tumu.filter(
        (m) => m.onayli_mi !== false && m.onay_durumu !== 'beklemede' && m.onay_durumu !== 'reddedildi'
      );
      const bekleyenler = tumu.filter(
        (m) => m.onayli_mi === false || m.onay_durumu === 'beklemede'
      );
      setMutfakSayisi(onaylilar.length || tumu.length);
      setBekleyenMutfaklar(bekleyenler);
    });

    const yemekDurdur = koleksiyonuCanliDinle<any>('yemekler', (liste) => {
      setYemekSayisi((liste || []).length);
    });

    const siparisDurdur = tumSiparisleriCanliDinle((s) => {
      const liste = s || [];
      setSiparisSayisi(liste.length);
      setSonSiparisler(liste.slice(0, 4));
      const ciro = liste
        .filter((item: any) => item.durum !== 'iptal' && item.durum !== 'iptal_edildi' && item.durum !== 'iade')
        .reduce((acc: number, item: any) => acc + siparisUrunTutariBul(item), 0);
      setToplamCiro(Math.round(ciro));
    });

    return () => {
      mutfakDurdur();
      yemekDurdur();
      siparisDurdur();
    };
  }, []);

  const mutfagiOnayla = async (mutfak: any) => {
    const id = String(mutfak?.id || mutfak?.kimlik || '');
    if (!id || onaylananId) return;
    setIslemHatasi(null);
    setOnaylananId(id);

    try {
      const simdiIso = new Date().toISOString();
      const mutfakOk = await belgeKaydet('mutfaklar', id, {
        onayli_mi: true,
        onay_durumu: 'onaylandi',
        askida_mi: false,
        guncellenme_tarihi: simdiIso,
      });

      if (!mutfakOk) {
        setIslemHatasi(`"${mutfak.ad || 'Mutfak'}" onaylanırken veritabanı hatası oluştu.`);
        return;
      }

      const kullaniciId = String(mutfak?.kullanici_id || mutfak?.sahip_id || '');
      if (kullaniciId) {
        await belgeKaydet('kullanicilar', kullaniciId, {
          onayli_mi: true,
          askida_mi: false,
          guncellenme_tarihi: simdiIso,
        });
      }
    } finally {
      setOnaylananId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Canlı MySQL Veritabanı Teşhis ve Kontrol Paneli */}
      <VeritabaniBaglantiPaneli />

      {islemHatasi && (
        <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs font-bold flex items-center justify-between gap-2">
          <span>{islemHatasi}</span>
          <button type="button" onClick={() => setIslemHatasi(null)} className="text-rose-300 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 Ana Sayaç Kartı */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#1C0922] border border-amber-500/30 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-amber-300 font-semibold">Bugünkü Ürün Cirosu</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">{toplamCiro.toLocaleString('tr-TR')} ₺</div>
          <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1 font-medium">
            <TrendingUp className="w-3 h-3" />
            <span>İptaller ve teslimat ücreti hariç ürün cirosu</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#1C0922] border border-purple-800/40 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-purple-300 font-semibold">Aktif Yöresel Mutfaklar</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400">
              <Store className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">{mutfakSayisi} Mutfak</div>
          <div className="text-[11px] text-purple-400 mt-1">Onaylı ve kayıtlı mutfaklar</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#1C0922] border border-emerald-800/40 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-emerald-300 font-semibold">Bugünkü Siparişler</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">{siparisSayisi} Adet</div>
          <div className="text-[11px] text-emerald-400 mt-1">Canlı sipariş akışı</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#1C0922] border border-rose-800/40 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-rose-300 font-semibold">Menüdeki Lezzetler</span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-400">
              <UtensilsCrossed className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">{yemekSayisi} Çeşit</div>
          <div className="text-[11px] text-rose-400 mt-1">%100 onaylı anne lezzeti</div>
        </div>
      </div>

      {/* İki Kolonlu Canlı Akış Paneli */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Canlı Sipariş Akışı */}
        <div className="p-5 rounded-2xl bg-[#180A1F] border border-[#3E1646] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-purple-950">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              Canlı Fırın & Kurye Akışı
            </h4>
            <span className="text-[11px] text-purple-300">Anlık Güncel</span>
          </div>

          <div className="space-y-3">
            {sonSiparisler.length === 0 ? (
              <div className="py-8 text-center text-xs text-purple-300">
                Henüz canlı sipariş akışı bulunmuyor.
              </div>
            ) : (
              sonSiparisler.map((s: any) => {
                const durum = s.durum || s.asama || 'hazirlaniyor';
                const durumEtiketi =
                  durum === 'teslim_edildi' ? 'Teslim Edildi' :
                  durum === 'kuryede' || durum === 'yolda' ? 'Kuryede Yolda' :
                  durum === 'iptal' || durum === 'iptal_edildi' ? 'İptal Edildi' : 'Fırında Pişiyor';
                const renkSinifi =
                  durum === 'teslim_edildi' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
                  durum === 'kuryede' || durum === 'yolda' ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' :
                  durum === 'iptal' || durum === 'iptal_edildi' ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' :
                  'bg-amber-500/20 text-amber-300 border-amber-500/30';

                return (
                  <div key={s.id} className="p-3 rounded-xl bg-[#240E2A] border border-purple-900/40 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-white text-xs truncate">
                        #{s.id} — {Array.isArray(s.elemanlar) ? s.elemanlar.map((e: any) => `${e.yemek_baslik || e.baslik || 'Ürün'} (${e.adet}x)`).join(', ') : (s.urunler || 'Ev Lezzetleri Menü')}
                      </div>
                      <div className="text-[11px] text-purple-300 truncate">
                        {s.mutfak_adi || s.mutfak || 'Afyon Ev Lezzetleri'} → {s.teslimat_adresi_metni || s.adres || 'Merkez'}
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${renkSinifi}`}>
                      {durumEtiketi}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Onay Bekleyen Mutfak Başvuruları (Canlı) */}
        <div className="p-5 rounded-2xl bg-[#180A1F] border border-[#3E1646] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-purple-950">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-400" />
              Onay Bekleyen Mutfak Başvuruları
            </h4>
            <span className="text-[11px] text-amber-400 font-semibold">
              {bekleyenMutfaklar.length} Bekleyen
            </span>
          </div>

          <div className="space-y-3">
            {bekleyenMutfaklar.length === 0 ? (
              <div className="py-8 text-center text-xs text-purple-300 flex flex-col items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-emerald-400/70" />
                <span>Şu anda onay bekleyen yeni mutfak başvurusu yok.</span>
              </div>
            ) : (
              bekleyenMutfaklar.map((m) => {
                const mid = String(m.id || m.kimlik);
                return (
                  <div key={mid} className="p-3 rounded-xl bg-[#240E2A] border border-purple-900/40 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-white text-xs truncate">
                        {m.ad || m.mutfak_adi || 'İsimsiz Mutfak'}
                      </div>
                      <div className="text-[11px] text-gray-400 truncate">
                        {m.mahalle || m.ilce || 'Afyon Merkez'} • {m.mutfak_tipi === 'ticari_restoran' ? 'Ticari İşletme / Belgeli Mutfak' : 'Şube Altı Üretici / Şef'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={onaylananId === mid}
                      onClick={() => mutfagiOnayla(m)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      {onaylananId === mid ? 'Onaylanıyor...' : 'Onayla'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
