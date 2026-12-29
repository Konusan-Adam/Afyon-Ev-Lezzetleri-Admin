import React, { useState, useMemo } from 'react';
import {
  Package,
  Settings2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Boxes,
} from 'lucide-react';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { patronGirisOnayliMi } from '@/src/VitrinOdasi/Bilesenler/GuvenlikZirhi/PatronGuvenlikKapisi';
import { useToptanUrunler } from '@/src/MalzemeCekmeceleri/ToptanKiler/useToptanUrunler';
import { useToptanAyarlari } from '@/src/MalzemeCekmeceleri/ToptanKiler/useToptanAyarlari';
import { ToptanUrunListesi } from './ToptanUrunListesi';
import { ToptanAyarKarti } from './ToptanAyarKarti';

type ToptanAltSekme = 'urunler' | 'ayarlar';

export const ToptanYonetimPaneli: React.FC = () => {
  const { aktifKullanici } = kullaniciHafizasiKullan();
  const [altSekme, setAltSekme] = useState<ToptanAltSekme>('urunler');
  const { ayar, yenile: ayarlariYenile } = useToptanAyarlari();
  const {
    urunler,
    yukleniyor,
    islemdekiId,
    hata,
    bildirim,
    listeyiYenile,
    urunKaydet,
    urunSil,
    aktiflikDegistir,
    stokDurumuDegistir,
  } = useToptanUrunler();

  const istatistik = useMemo(() => {
    const aktif = urunler.filter((u) => u.aktif_mi).length;
    const sinirli = urunler.filter((u) => u.stok_durumu === 'sinirli').length;
    const tukendi = urunler.filter((u) => u.stok_durumu === 'tukendi').length;
    return {
      toplam: urunler.length,
      aktif,
      pasif: urunler.length - aktif,
      sinirli,
      tukendi,
    };
  }, [urunler]);

  if (!patronGirisOnayliMi(aktifKullanici)) {
    return (
      <div className="p-8 rounded-3xl bg-rose-950/50 border border-rose-500/60 text-rose-200 text-center space-y-2">
        <ShieldAlert className="w-8 h-8 text-rose-400 mx-auto" />
        <h3 className="text-sm font-black text-white">Yetkisiz Erişim</h3>
        <p className="text-xs">
          Toptan Kiler Yönetimi yalnızca Süper Patron / Admin yetkisiyle görüntülenebilir.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Üst Başlık */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[#34113B]">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-400/35 text-amber-300 shadow-md">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2 flex-wrap">
              <span>Toptan Kiler Yönetimi (/toptan)</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                  ayar.aktif_mi
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}
              >
                {ayar.aktif_mi ? 'Modül Yayında' : 'Modül Kapalı'}
              </span>
            </h2>
            <p className="text-xs text-purple-300">
              Un, sıvı yağ, şeker ve temel kiler toptan ürün kataloğu, header şerit ayarları ve WhatsApp sipariş hattı.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            void listeyiYenile();
            void ayarlariYenile();
          }}
          disabled={yukleniyor}
          className="px-4 py-2.5 rounded-xl bg-[#200B29] hover:bg-[#2C0E38] border border-purple-800/50 text-gray-200 text-xs font-bold inline-flex items-center gap-2 cursor-pointer self-start lg:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${yukleniyor ? 'animate-spin' : ''}`} />
          <span>{yukleniyor ? 'Yenileniyor...' : 'Verileri Yenile'}</span>
        </button>
      </div>

      {/* Özet Kartları */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-[#180A1F] border border-[#3E1646]">
          <div className="text-[11px] text-purple-300 font-semibold">Toplam Toptan Ürün</div>
          <div className="text-xl font-black text-white mt-0.5 tabular-nums">
            {istatistik.toplam}
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#180A1F] border border-emerald-700/40">
          <div className="text-[11px] text-emerald-300 font-semibold">Vitrinde Aktif</div>
          <div className="text-xl font-black text-emerald-400 mt-0.5 tabular-nums">
            {istatistik.aktif}
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#180A1F] border border-amber-700/40">
          <div className="text-[11px] text-amber-300 font-semibold">Sınırlı Stok</div>
          <div className="text-xl font-black text-amber-400 mt-0.5 tabular-nums">
            {istatistik.sinirli}
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#180A1F] border border-rose-700/40">
          <div className="text-[11px] text-rose-300 font-semibold">Tükendi / Gizli</div>
          <div className="text-xl font-black text-rose-400 mt-0.5 tabular-nums">
            {istatistik.tukendi} / {istatistik.pasif}
          </div>
        </div>
      </div>

      {/* Alt Sekmeler */}
      <div className="grid grid-cols-1 sm:inline-flex items-stretch sm:items-center gap-1.5 p-1.5 rounded-2xl bg-[#180A1F] border border-[#3E1646] w-full sm:w-fit max-w-full">
        <button
          type="button"
          onClick={() => setAltSekme('urunler')}
          className={`px-3.5 py-2.5 sm:py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all min-w-0 ${
            altSekme === 'urunler'
              ? 'bg-amber-500 text-purple-950 font-black shadow'
              : 'text-gray-400 hover:text-white hover:bg-purple-950/60'
          }`}
        >
          <Boxes className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Toptan Ürün Listesi ({istatistik.toplam})</span>
        </button>

        <button
          type="button"
          onClick={() => setAltSekme('ayarlar')}
          className={`px-3.5 py-2.5 sm:py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all min-w-0 ${
            altSekme === 'ayarlar'
              ? 'bg-amber-500 text-purple-950 font-black shadow'
              : 'text-gray-400 hover:text-white hover:bg-purple-950/60'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Genel Ayarlar, Şerit & WhatsApp</span>
        </button>
      </div>

      {hata && (
        <div className="p-3.5 rounded-2xl bg-rose-950/80 border border-rose-600/50 text-rose-200 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{hata}</span>
        </div>
      )}

      {bildirim && (
        <div
          className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
            bildirim.tur === 'hata'
              ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
              : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
          }`}
        >
          {bildirim.tur === 'hata' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{bildirim.metin}</span>
        </div>
      )}

      {altSekme === 'urunler' && (
        <ToptanUrunListesi
          urunler={urunler}
          yukleniyor={yukleniyor}
          islemdekiId={islemdekiId}
          onKaydet={urunKaydet}
          onSil={urunSil}
          onAktiflikDegistir={aktiflikDegistir}
          onStokDegistir={stokDurumuDegistir}
        />
      )}

      {altSekme === 'ayarlar' && <ToptanAyarKarti />}
    </div>
  );
};
