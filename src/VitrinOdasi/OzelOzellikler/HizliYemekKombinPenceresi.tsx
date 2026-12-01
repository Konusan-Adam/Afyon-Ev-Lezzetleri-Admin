import React, { useState, useEffect } from 'react';
import { X, Zap, Sparkles, PlusCircle } from 'lucide-react';
import { ozelOzelliklerHafizasiKullan } from '@/src/OrtakHavuz/OzelOzelliklerHafizasi';
import { sepetHafizasiKullan } from '@/src/OrtakHavuz';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { Yemek } from '@/src/veritabani/VeriTipleri';

export const HizliYemekKombinPenceresi: React.FC = () => {
  const { aktifPencere, pencereKapat } = ozelOzelliklerHafizasiKullan();
  const { sepeteEkle, sepetPaneliAc } = sepetHafizasiKullan();

  const [seciliKombin, setSeciliKombin] = useState<number>(0);
  const [canliYemekler, setCanliYemekler] = useState<Yemek[]>([]);
  const [yukleniyor, setYukleniyor] = useState(false);

  useEffect(() => {
    if (aktifPencere !== 'hizli_kombin' || !canliFirebaseAktifMi()) return;
    setYukleniyor(true);
    koleksiyonGetir<Yemek>('yemekler')
      .then((liste) => {
        const uygun = (liste || []).filter(
          (y: any) =>
            y.stokta_var_mi !== false &&
            y.tukendi_mi !== true &&
            y.onayli_mi !== false &&
            y.onay_durumu !== 'beklemede' &&
            y.onay_durumu !== 'reddedildi' &&
            Number(y.fiyat) > 0
        );
        setCanliYemekler(uygun.slice(0, 4));
      })
      .catch(() => setCanliYemekler([]))
      .finally(() => setYukleniyor(false));
  }, [aktifPencere]);

  if (aktifPencere !== 'hizli_kombin') return null;

  const sepeteEkleVeKapat = (yemek: Yemek) => {
    if (!yemek.mutfak_id) return;
    sepeteEkle(yemek.mutfak_id, yemek.id, 1, Number(yemek.fiyat) || 0);
    pencereKapat();
    sepetPaneliAc();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#180A1F] border border-[#521E5C] text-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
        {/* Üst Bar */}
        <div className="p-4 border-b border-[#3E1646] bg-[#1A0A1D] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#FFB703]" />
            <h3 className="font-bold text-base text-white">Hızlı Yemek — Öne Çıkan Canlı Menüler</h3>
          </div>
          <button
            type="button"
            onClick={pencereKapat}
            className="w-8 h-8 rounded-full bg-[#2A102E] hover:bg-[#4D1857] text-[#CFA353] flex items-center justify-center cursor-pointer border border-[#521E5C]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 text-xs space-y-4">
          {yukleniyor ? (
            <p className="text-gray-300 text-center py-6">Canlı mutfak lezzetleri yükleniyor...</p>
          ) : canliYemekler.length === 0 ? (
            <p className="text-gray-300 text-center py-6">
              Şu anda aktif mutfaklardan hızlı menü kaydı bulunmuyor.
            </p>
          ) : (
            <div className="space-y-3">
              {canliYemekler.map((y, idx) => (
                <div
                  key={y.id}
                  onClick={() => setSeciliKombin(idx)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    seciliKombin === idx
                      ? 'bg-[#3D1843] border-[#FFB703] shadow-lg'
                      : 'bg-[#2A102E]/60 border-[#521E5C]'
                  }`}
                >
                  <div>
                    <div className="font-bold text-white text-xs flex items-center gap-1.5">
                      <span>{y.baslik}</span>
                      <Sparkles className="w-3.5 h-3.5 text-[#FFB703]" />
                    </div>
                    <div className="text-[10px] text-[#A872B5] mt-0.5 line-clamp-2">{y.aciklama}</div>
                    <div className="text-[10px] text-gray-400 mt-1">{y.kategori}</div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-extrabold text-[#FFB703] text-sm">{y.fiyat} ₺</div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        sepeteEkleVeKapat(y);
                      }}
                      className="mt-1 bg-[#6D237A] hover:bg-[#852C94] text-white px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 border border-[#9633A7] cursor-pointer"
                    >
                      <PlusCircle className="w-3 h-3 text-[#FFB703]" />
                      <span>Sepete Ekle</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
