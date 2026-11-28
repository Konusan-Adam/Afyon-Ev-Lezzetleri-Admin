import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, CreditCard, Search, Store, XCircle } from 'lucide-react';
import { TedarikciHakedisi } from '@/src/MalzemeCekmeceleri/Finans/tedarikciHakedisServisi';

interface TedarikciHakedisListesiProps {
  kayitlar: TedarikciHakedisi[];
  yukleniyor: boolean;
  yetkiHatasi: boolean;
  arama: string;
  onAramaDegistir: (deger: string) => void;
  onOnayla: (id: string) => Promise<boolean>;
  onOde: (id: string, not?: string) => Promise<boolean>;
  onReddet: (id: string, gerekce: string) => Promise<boolean>;
  onBilgiMesaji: (mesaj: string) => void;
}

export const TedarikciHakedisListesi: React.FC<TedarikciHakedisListesiProps> = ({
  kayitlar,
  yukleniyor,
  yetkiHatasi,
  arama,
  onAramaDegistir,
  onOnayla,
  onOde,
  onReddet,
  onBilgiMesaji
}) => {
  const [durumFiltre, setDurumFiltre] = useState<'hepsi' | 'beklemede' | 'onaylandi' | 'odendi' | 'reddedildi'>('hepsi');
  const [islenenId, setIslenenId] = useState<string | null>(null);

  const filtrelenmis = kayitlar.filter((k) => {
    const metin = `${k.sube_adi || ''} ${k.tedarikci_adi || ''} ${k.yemek_adi || ''} ${k.iban || ''}`.toLowerCase();
    return metin.includes(arama.toLowerCase()) && (durumFiltre === 'hepsi' || k.durum === durumFiltre);
  });

  const islemYap = async (id: string, aksiyon: () => Promise<boolean>, basariMesaji: string) => {
    setIslenenId(id);
    const ok = await aksiyon();
    setIslenenId(null);
    onBilgiMesaji(ok ? basariMesaji : 'Firestore yetki veya bağlantı hatası nedeniyle işlem kaydedilemedi.');
  };

  return (
    <div className="space-y-4">
      {yetkiHatasi && (
        <div className="p-4 rounded-2xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-black text-rose-300">Firestore Erişim İzni Gerekli (`tedarikci_hakedisleri`)</div>
            <p>
              Canlı Firestore veritabanı şu anda <code>tedarikci_hakedisleri</code> koleksiyonu için{' '}
              <strong>permission-denied</strong> hatası döndürüyor. <code>firestore.rules</code> dosyasında bu
              koleksiyon için okuma/yazma kuralı tanımlanmadan canlı kayıtlar görüntülenemez ve onaylanamaz.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-[#180A1F] border border-[#3E1646]">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={arama}
            onChange={(e) => onAramaDegistir(e.target.value)}
            placeholder="Şube, tedarikçi veya ürün ara..."
            className="w-full bg-[#120614] border border-purple-900 rounded-xl pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-amber-400"
          />
        </div>
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
          {(['hepsi', 'beklemede', 'onaylandi', 'odendi', 'reddedildi'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDurumFiltre(d)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                durumFiltre === d ? 'bg-amber-500 text-purple-950' : 'bg-[#120614] text-gray-400 border border-purple-900/60'
              }`}
            >
              {d === 'hepsi' ? 'Tümü' : d === 'beklemede' ? 'Bekleyenler' : d === 'onaylandi' ? 'Onaylananlar' : d === 'odendi' ? 'Ödenenler' : 'Reddedilenler'}
            </button>
          ))}
        </div>
      </div>

      {yukleniyor ? (
        <div className="p-8 rounded-2xl bg-[#180A1F] border border-[#3E1646] text-center text-xs text-purple-300">
          Şube tedarikçi hakedişleri yükleniyor...
        </div>
      ) : filtrelenmis.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#180A1F] border border-[#3E1646] text-center text-xs text-gray-400">
          Şube müdürleri tarafından gönderilmiş tedarikçi hakediş kaydı bulunamadı.
        </div>
      ) : (
        <div className="space-y-3">
          {filtrelenmis.map((k) => {
            const tutar = Number(k.toplam_tutar ?? k.tutar ?? 0);
            const mesgul = islenenId === k.id;
            return (
              <div key={k.id} className="p-4 rounded-2xl bg-[#180A1F] border border-[#3E1646] flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-amber-400 text-base">{tutar.toLocaleString('tr-TR')} ₺</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      k.durum === 'beklemede' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' :
                      k.durum === 'onaylandi' ? 'bg-sky-500/20 text-sky-300 border-sky-500/40' :
                      k.durum === 'odendi' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
                      'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}>
                      {k.durum === 'beklemede' ? 'Onay Bekliyor' : k.durum === 'onaylandi' ? 'Onaylandı (Ödeme Bekliyor)' : k.durum === 'odendi' ? 'Ödendi ✓' : 'Reddedildi ✕'}
                    </span>
                    {k.sube_adi && (
                      <span className="px-2 py-0.5 rounded bg-purple-950/70 text-purple-200 border border-purple-800/60 flex items-center gap-1 text-[10px]">
                        <Store className="w-3 h-3 text-amber-400" /> {k.sube_adi}
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-white text-sm">
                    {k.tedarikci_adi || 'Tedarikçi Mutfak'}
                    {k.yemek_adi ? ` • ${k.yemek_adi}${k.adet ? ` (${k.adet} adet)` : ''}` : ''}
                  </div>
                  {k.iban && (
                    <div className="text-gray-300 font-mono text-[11px]">
                      {k.banka_adi ? `${k.banka_adi} • ` : ''}{k.iban}
                    </div>
                  )}
                  <div className="text-[11px] text-gray-500">
                    {k.gonderen_mudur_adi ? `Şube Müdürü: ${k.gonderen_mudur_adi} • ` : ''}
                    {k.talep_tarihi || k.olusturma_tarihi || ''}
                    {k.odeme_tarihi ? ` • Ödeme: ${k.odeme_tarihi}` : ''}
                    {k.dekont_notu ? ` • Not: ${k.dekont_notu}` : ''}
                  </div>
                </div>

                {(k.durum === 'beklemede' || k.durum === 'onaylandi') && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {k.durum === 'beklemede' && (
                      <button
                        type="button"
                        disabled={mesgul}
                        onClick={() => islemYap(k.id, () => onOnayla(k.id), 'Tedarikçi hakedişi onaylandı.')}
                        className="px-3 py-2 rounded-xl bg-sky-500/20 border border-sky-500/40 text-sky-200 font-bold hover:bg-sky-500/30 cursor-pointer flex items-center gap-1 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Onayla</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={mesgul}
                      onClick={() => islemYap(k.id, () => onOde(k.id), 'Tedarikçi hakedişi ödendi ve gider pusulası kesildi.')}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-[#130713] font-extrabold cursor-pointer hover:brightness-110 flex items-center gap-1 disabled:opacity-50"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Öde & Pusula Kes</span>
                    </button>
                    <button
                      type="button"
                      disabled={mesgul}
                      onClick={() => islemYap(k.id, () => onReddet(k.id, 'Yönetici tarafından reddedildi.'), 'Tedarikçi hakedişi reddedildi.')}
                      className="px-3 py-2 rounded-xl bg-rose-950/60 border border-rose-900 text-rose-300 hover:bg-rose-900 cursor-pointer font-semibold flex items-center gap-1 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reddet</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
