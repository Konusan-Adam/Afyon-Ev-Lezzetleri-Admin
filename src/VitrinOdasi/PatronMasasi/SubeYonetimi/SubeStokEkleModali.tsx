import React, { useState, useEffect, useMemo } from 'react';
import { X, Plus, PackagePlus, Store, UtensilsCrossed, AlertCircle, MapPin } from 'lucide-react';
import { GelAlSubesi, SubeUrunu } from '@/src/veritabani/VeriTipleri';
import { onayliMutfakVeYemekGetir } from '@/src/MalzemeCekmeceleri/Sube/onayliMutfakVeYemekGetir';

interface EkleModaliProps {
  acikMi: boolean;
  subeId: string;
  subeler?: GelAlSubesi[];
  onKapat: () => void;
  onEkle: (veri: Omit<SubeUrunu, 'id'>) => Promise<boolean>;
}

export const SubeStokEkleModali: React.FC<EkleModaliProps> = ({ subeId, subeler, onKapat, onEkle }) => {
  const { mutfaklar, yemekler, yukleniyor } = onayliMutfakVeYemekGetir();

  const gecerliSubeler = useMemo(
    () => (subeler || []).filter((s) => Boolean(s.id || s.kimlik)),
    [subeler]
  );

  const [seciliSubeId, setSeciliSubeId] = useState(subeId);
  const [seciliMutfakId, setSeciliMutfakId] = useState('');
  const [seciliYemekId, setSeciliYemekId] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [fiyat, setFiyat] = useState<number>(0);
  const [alisFiyati, setAlisFiyati] = useState<number>(0);
  const [stokAdedi, setStokAdedi] = useState<number>(10);
  const [hazirMi, setHazirMi] = useState(true);
  const [gunlukTazeMi, setGunlukTazeMi] = useState(true);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [hataMesaji, setHataMesaji] = useState('');

  useEffect(() => {
    if (subeId) {
      setSeciliSubeId(subeId);
    } else if (gecerliSubeler.length > 0) {
      setSeciliSubeId(gecerliSubeler[0].id || gecerliSubeler[0].kimlik || '');
    }
  }, [subeId, gecerliSubeler]);

  useEffect(() => {
    if (!seciliMutfakId && mutfaklar.length > 0) {
      setSeciliMutfakId(mutfaklar[0].id);
    }
  }, [mutfaklar, seciliMutfakId]);

  const mutfaginYemekleri = useMemo(
    () => yemekler.filter((y) => y.mutfak_id === seciliMutfakId),
    [yemekler, seciliMutfakId]
  );

  useEffect(() => {
    if (mutfaginYemekleri.length === 0) {
      setSeciliYemekId('');
      return;
    }
    const mevcutVarMi = mutfaginYemekleri.some((y) => y.id === seciliYemekId);
    if (!seciliYemekId || !mevcutVarMi) {
      setSeciliYemekId(mutfaginYemekleri[0].id);
    }
  }, [mutfaginYemekleri, seciliYemekId]);

  const seciliSube = gecerliSubeler.find((s) => (s.id || s.kimlik) === seciliSubeId);
  const seciliMutfak = mutfaklar.find((m) => m.id === seciliMutfakId) || null;
  const seciliYemek = mutfaginYemekleri.find((y) => y.id === seciliYemekId) || null;

  useEffect(() => {
    if (!seciliYemek) return;
    setAciklama(seciliYemek.aciklama || '');
    const yemekFiyati = Number(seciliYemek.fiyat || 0);
    setAlisFiyati(yemekFiyati);
    setFiyat(yemekFiyati);
  }, [seciliYemek?.id]);

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setHataMesaji('');

    const hedefSubeId = seciliSube?.id || seciliSube?.kimlik || seciliSubeId;
    if (!hedefSubeId) {
      setHataMesaji('Önce geçerli bir Gel-Al şubesi seçilmelidir.');
      return;
    }
    if (!seciliMutfak || !seciliYemek) {
      setHataMesaji('Onaylı tedarikçi mutfak ve yemek seçimi zorunludur.');
      return;
    }
    if (Number(fiyat) <= 0 || Number(alisFiyati) < 0 || Number(stokAdedi) < 0) {
      setHataMesaji('Satış fiyatı 0 TL’den büyük, alış fiyatı ve stok adedi geçerli olmalıdır.');
      return;
    }

    setKaydediliyor(true);
    const basarili = await onEkle({
      sube_id: hedefSubeId,
      yemek_id: seciliYemek.id,
      tedarikci_id: seciliMutfak.id,
      tedarikci_adi: seciliMutfak.ad || seciliMutfak.mutfak_adi || 'Onaylı Mutfak',
      ad: seciliYemek.baslik,
      urun_adi: seciliYemek.baslik,
      aciklama: aciklama.trim(),
      kategori: seciliYemek.kategori || 'Ev Yemekleri',
      gorsel_url: seciliYemek.gorsel_url || '',
      fiyat: Number(fiyat),
      alis_fiyati: Number(alisFiyati),
      stok_adedi: Number(stokAdedi),
      marka: 'Afyon Ev Lezzetleri',
      hazir_mi: hazirMi,
      gunluk_taze_mi: gunlukTazeMi,
      kritik_esik: 5,
      birim: seciliYemek.birim || 'Adet'
    });
    setKaydediliyor(false);

    if (!basarili) {
      setHataMesaji('Ürün şube stoklarına kaydedilemedi. Lütfen seçili şubeyi ve bağlantıyı kontrol edin.');
      return;
    }
    onKapat();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#1C0722] border border-amber-500/50 rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-purple-900/60">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <PackagePlus className="w-4 h-4 text-amber-400" />
            <span>Onaylı Mutfaktan Şubeye Ürün Ata</span>
          </h3>
          <button type="button" onClick={onKapat} className="text-purple-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {hataMesaji && (
          <div className="p-2.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{hataMesaji}</span>
          </div>
        )}

        {yukleniyor ? (
          <div className="py-8 text-center text-xs text-purple-300">Onaylı mutfaklar ve yemekler yükleniyor...</div>
        ) : mutfaklar.length === 0 ? (
          <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs">
            Onaylı mutfak bulunamadı. Şubeye ürün atamak için önce onaylı bir mutfak ekleyin.
          </div>
        ) : (
          <form onSubmit={kaydet} className="space-y-3 text-xs">
            {gecerliSubeler.length > 0 && (
              <div>
                <label className="text-gray-300 font-bold flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>Hedef Gel-Al Şubesi *</span>
                </label>
                <select
                  value={seciliSubeId}
                  onChange={(e) => setSeciliSubeId(e.target.value)}
                  required
                  className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white"
                >
                  {gecerliSubeler.map((s) => {
                    const id = s.id || s.kimlik || '';
                    return (
                      <option key={id} value={id}>
                        {s.ad} ({id})
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            <div>
              <label className="text-gray-300 font-bold flex items-center gap-1.5 mb-1">
                <Store className="w-3.5 h-3.5 text-amber-400" />
                <span>Tedarikçi Mutfak (Onaylı) *</span>
              </label>
              <select
                value={seciliMutfakId}
                onChange={(e) => setSeciliMutfakId(e.target.value)}
                required
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white"
              >
                {mutfaklar.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.ad || m.mutfak_adi || m.id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-gray-300 font-bold flex items-center gap-1.5 mb-1">
                <UtensilsCrossed className="w-3.5 h-3.5 text-amber-400" />
                <span>Onaylı Ürün *</span>
              </label>
              {mutfaginYemekleri.length === 0 ? (
                <div className="p-2.5 rounded-xl bg-[#120415] border border-purple-900/60 text-purple-300">
                  Bu mutfağa ait onaylı yemek bulunmuyor.
                </div>
              ) : (
                <select
                  value={seciliYemekId}
                  onChange={(e) => setSeciliYemekId(e.target.value)}
                  required
                  className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white"
                >
                  {mutfaginYemekleri.map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.baslik} ({y.fiyat} ₺ / {y.birim || 'Adet'})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="text-gray-300 font-bold block mb-1">Açıklama</label>
              <input
                type="text"
                value={aciklama}
                onChange={(e) => setAciklama(e.target.value)}
                placeholder="Şube tezgâh açıklaması"
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-gray-300 font-bold block mb-1">Alış Fiyatı (TL) *</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={alisFiyati}
                  onChange={(e) => setAlisFiyati(Number(e.target.value))}
                  className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-2.5 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-gray-300 font-bold block mb-1">Satış Fiyatı (TL) *</label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={fiyat}
                  onChange={(e) => setFiyat(Number(e.target.value))}
                  className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-2.5 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-gray-300 font-bold block mb-1">Stok Adedi *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={stokAdedi}
                  onChange={(e) => setStokAdedi(Number(e.target.value))}
                  className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-2.5 py-2 text-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={hazirMi} onChange={(e) => setHazirMi(e.target.checked)} className="rounded" />
                <span className="text-gray-200 font-semibold">Tezgâhta Hazır</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={gunlukTazeMi} onChange={(e) => setGunlukTazeMi(e.target.checked)} className="rounded" />
                <span className="text-gray-200 font-semibold">Günlük Taze</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-900/50">
              <button type="button" onClick={onKapat} className="px-4 py-2 rounded-xl bg-purple-900/40 text-gray-300 font-bold cursor-pointer">
                İptal
              </button>
              <button
                type="submit"
                disabled={kaydediliyor || !seciliYemek || !seciliSubeId}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-400 text-purple-950 font-black hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{kaydediliyor ? 'Ekleniyor...' : 'Şube Stoğuna Kaydet'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
