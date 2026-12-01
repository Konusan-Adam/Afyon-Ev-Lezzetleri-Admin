import React, { useState, useEffect } from 'react';
import { X, Calendar, ShieldCheck } from 'lucide-react';
import { ozelOzelliklerHafizasiKullan } from '@/src/OrtakHavuz/OzelOzelliklerHafizasi';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeKaydet, koleksiyonGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';

interface AbonelikPaketi {
  id: string;
  baslik: string;
  alt_baslik?: string;
  fiyat?: number;
  birim?: string;
}

export const YemekAboneligiPenceresi: React.FC = () => {
  const { aktifPencere, pencereKapat } = ozelOzelliklerHafizasiKullan();
  const [paketler, setPaketler] = useState<AbonelikPaketi[]>([]);
  const [seciliPaketId, setSeciliPaketId] = useState<string>('');
  const [telefon, setTelefon] = useState('');
  const [notMetni, setNotMetni] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [basarili, setBasarili] = useState<boolean>(false);

  useEffect(() => {
    if (aktifPencere !== 'abonelik' || !canliFirebaseAktifMi()) return;
    koleksiyonGetir<AbonelikPaketi>('abonelik_paketleri')
      .then((liste) => {
        const gecerliler = (liste || []).filter((p) => p && p.baslik);
        setPaketler(gecerliler);
        if (gecerliler[0]) setSeciliPaketId(gecerliler[0].id);
      })
      .catch(() => setPaketler([]));
  }, [aktifPencere]);

  if (aktifPencere !== 'abonelik') return null;

  const talepGonder = async () => {
    if (!telefon.trim()) return;
    setGonderiliyor(true);
    try {
      if (canliFirebaseAktifMi()) {
        await belgeKaydet('abonelik_talepleri', `abn_${Date.now()}`, {
          paket_id: seciliPaketId || 'ozel_talep',
          telefon: telefon.trim(),
          not: notMetni.trim(),
          olusturma_tarihi: new Date().toISOString(),
        });
      }
      setBasarili(true);
    } finally {
      setGonderiliyor(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#180A1F] border border-[#521E5C] text-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-[#3E1646] bg-[#1A0A1D] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#FFB703]" />
            <h3 className="font-bold text-base text-white">Kurumsal & Bireysel Yemek Aboneliği</h3>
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
          {basarili ? (
            <div className="py-8 text-center space-y-3">
              <ShieldCheck className="w-12 h-12 text-green-400 mx-auto" />
              <h4 className="font-bold text-lg text-white">Abonelik Talebiniz Kaydedildi!</h4>
              <p className="text-gray-300">
                Yemek planlama ekibimiz en kısa sürede sizinle iletişime geçecektir.
              </p>
              <button
                type="button"
                onClick={pencereKapat}
                className="mt-4 bg-[#6D237A] hover:bg-[#852C94] text-white px-6 py-2.5 rounded-xl font-bold border border-[#9633A7] cursor-pointer"
              >
                Tamam
              </button>
            </div>
          ) : (
            <>
              {paketler.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  {paketler.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setSeciliPaketId(p.id)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                        seciliPaketId === p.id
                          ? 'bg-[#3D1843] border-[#FFB703] shadow-md'
                          : 'bg-[#2A102E]/60 border-[#521E5C]'
                      }`}
                    >
                      <div className="font-bold text-white text-xs">{p.baslik}</div>
                      {p.alt_baslik && <div className="text-[10px] text-[#A872B5] mt-0.5">{p.alt_baslik}</div>}
                      {p.fiyat !== undefined && (
                        <div className="text-lg font-extrabold text-[#FFB703] mt-2">
                          {p.fiyat} ₺ {p.birim && <span className="text-[10px] text-gray-400 font-normal">/ {p.birim}</span>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-purple-200 mb-1">İletişim Telefonunuz</label>
                  <input
                    type="tel"
                    value={telefon}
                    onChange={(e) => setTelefon(e.target.value)}
                    placeholder="05XX XXX XX XX"
                    className="w-full bg-[#120415] border border-[#521E5C] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFB703]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-purple-200 mb-1">Haftalık Öğün / Kişi Tercihiniz</label>
                  <textarea
                    rows={2}
                    value={notMetni}
                    onChange={(e) => setNotMetni(e.target.value)}
                    placeholder="Kaç kişilik ve hangi saatler için yemek planlamak istediğinizi yazabilirsiniz..."
                    className="w-full bg-[#120415] border border-[#521E5C] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFB703]"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={gonderiliyor || !telefon.trim()}
                onClick={talepGonder}
                className="w-full mt-2 bg-[#6D237A] hover:bg-[#852C94] disabled:opacity-50 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 border border-[#9633A7] cursor-pointer"
              >
                <span>{gonderiliyor ? 'Gönderiliyor...' : 'Abonelik Teklifi Talep Et'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
