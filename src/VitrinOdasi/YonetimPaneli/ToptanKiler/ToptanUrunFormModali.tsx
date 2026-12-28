import React, { useState, useEffect, useRef } from 'react';
import { X, Save, Package, AlertTriangle, Loader2 } from 'lucide-react';
import {
  TOPTAN_KATEGORI_ONERILERI,
  TOPTAN_STOK_SECENEKLERI,
  type ToptanStokDurumu,
  type ToptanUrunFormVerisi,
  type ToptanUrunKaydi,
} from '@/src/MalzemeCekmeceleri/ToptanKiler/toptanTipleri';
import { GorselDosyaYukleyici } from '../ReklamYonetimi/GorselDosyaYukleyici';

interface ToptanUrunFormModaliProps {
  acikMi: boolean;
  duzenlenecekUrun: ToptanUrunKaydi | null;
  varsayilanSira: number;
  mevcutKategoriler: string[];
  onKapat: () => void;
  onKaydet: (form: ToptanUrunFormVerisi) => Promise<boolean>;
}

export const ToptanUrunFormModali: React.FC<ToptanUrunFormModaliProps> = ({
  acikMi,
  duzenlenecekUrun,
  varsayilanSira,
  mevcutKategoriler,
  onKapat,
  onKaydet,
}) => {
  const [ad, setAd] = useState('');
  const [kategori, setKategori] = useState('Un & Tahıl');
  const [marka, setMarka] = useState('');
  const [ambalajBirim, setAmbalajBirim] = useState('');
  const [birimAgirlik, setBirimAgirlik] = useState('');
  const [birimFiyatNotu, setBirimFiyatNotu] = useState('');
  const [fiyat, setFiyat] = useState<string>('');
  const [piyasaFiyati, setPiyasaFiyati] = useState<string>('');
  const [minAdet, setMinAdet] = useState<string>('1');
  const [stokDurumu, setStokDurumu] = useState<ToptanStokDurumu>('acik');
  const [aciklama, setAciklama] = useState('');
  const [gorselUrl, setGorselUrl] = useState('');
  const [sira, setSira] = useState<string>('1');
  const [aktifMi, setAktifMi] = useState<boolean>(true);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [hataMesaji, setHataMesaji] = useState<string | null>(null);
  const oturumRef = useRef<string | null>(null);

  useEffect(() => {
    if (!acikMi) {
      oturumRef.current = null;
      setHataMesaji(null);
      return;
    }

    const oturumAnahtari = duzenlenecekUrun?.id ? `duzenle:${duzenlenecekUrun.id}` : 'yeni';
    if (oturumRef.current === oturumAnahtari) {
      return;
    }
    oturumRef.current = oturumAnahtari;
    setHataMesaji(null);

    if (duzenlenecekUrun) {
      setAd(duzenlenecekUrun.ad);
      setKategori(duzenlenecekUrun.kategori || 'Un & Tahıl');
      setMarka(duzenlenecekUrun.marka || '');
      setAmbalajBirim(duzenlenecekUrun.ambalaj_birim || '');
      setBirimAgirlik(duzenlenecekUrun.birim_agirlik || '');
      setBirimFiyatNotu(duzenlenecekUrun.birim_fiyat_notu || '');
      setFiyat(String(duzenlenecekUrun.fiyat ?? 0));
      setPiyasaFiyati(
        duzenlenecekUrun.piyasa_fiyati && duzenlenecekUrun.piyasa_fiyati > 0
          ? String(duzenlenecekUrun.piyasa_fiyati)
          : ''
      );
      setMinAdet(String(Math.max(1, duzenlenecekUrun.min_adet ?? 1)));
      setStokDurumu(duzenlenecekUrun.stok_durumu || 'acik');
      setAciklama(duzenlenecekUrun.aciklama || '');
      setGorselUrl(duzenlenecekUrun.gorsel_url || '');
      setSira(String(duzenlenecekUrun.sira ?? varsayilanSira));
      setAktifMi(Boolean(duzenlenecekUrun.aktif_mi));
    } else {
      setAd('');
      setKategori('Un & Tahıl');
      setMarka('');
      setAmbalajBirim('');
      setBirimAgirlik('');
      setBirimFiyatNotu('');
      setFiyat('');
      setPiyasaFiyati('');
      setMinAdet('1');
      setStokDurumu('acik');
      setAciklama('');
      setGorselUrl('');
      setSira(String(varsayilanSira));
      setAktifMi(true);
    }
  }, [acikMi, duzenlenecekUrun, varsayilanSira]);

  if (!acikMi) return null;

  const tumKategoriler = Array.from(
    new Set([...TOPTAN_KATEGORI_ONERILERI, ...mevcutKategoriler.filter(Boolean)])
  );

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    const temizAd = ad.trim();
    if (!temizAd) {
      setHataMesaji('Ürün adı boş bırakılamaz.');
      return;
    }

    const fiyatSayi = Number(fiyat);
    if (!Number.isFinite(fiyatSayi) || fiyatSayi <= 0) {
      setHataMesaji('Lütfen geçerli bir liste satış fiyatı girin.');
      return;
    }

    const piyasaSayi = piyasaFiyati.trim() ? Number(piyasaFiyati) : null;
    if (piyasaSayi !== null && (!Number.isFinite(piyasaSayi) || piyasaSayi < 0)) {
      setHataMesaji('Piyasa fiyatı geçersiz.');
      return;
    }

    setHataMesaji(null);
    setKaydediliyor(true);
    try {
      const basarili = await onKaydet({
        id: duzenlenecekUrun?.id,
        ad: temizAd,
        kategori: kategori.trim() || 'Un & Tahıl',
        marka: marka.trim(),
        ambalaj_birim: ambalajBirim.trim(),
        birim_agirlik: birimAgirlik.trim(),
        birim_fiyat_notu: birimFiyatNotu.trim(),
        fiyat: fiyatSayi,
        piyasa_fiyati: piyasaSayi && piyasaSayi > 0 ? piyasaSayi : null,
        min_adet: Math.max(1, Math.round(Number(minAdet) || 1)),
        stok_durumu: stokDurumu,
        aciklama: aciklama.trim(),
        gorsel_url: gorselUrl.trim(),
        sira: Math.max(0, Math.round(Number(sira) || 1)),
        aktif_mi: aktifMi,
      });
      if (basarili) {
        onKapat();
      } else {
        setHataMesaji('Ürün sunucuya kaydedilemedi. Lütfen bağlantıyı kontrol edip tekrar deneyin.');
      }
    } finally {
      setKaydediliyor(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
      <form
        onSubmit={gonder}
        className="bg-[#180A1F] border border-amber-500/40 rounded-3xl w-full max-w-2xl p-5 sm:p-6 space-y-4 shadow-2xl text-xs my-auto"
      >
        <div className="flex items-center justify-between border-b border-purple-950 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-white">
                {duzenlenecekUrun ? 'Toptan Ürünü Düzenle' : 'Yeni Toptan Kiler Ürünü Ekle'}
              </h4>
              <p className="text-[11px] text-purple-300">
                `toptan_urunler` koleksiyonuna kaydedilir ve `/toptan` sayfasında gösterilir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onKapat}
            className="w-8 h-8 rounded-full bg-purple-950 text-gray-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="text-gray-300 font-semibold block mb-1">
              Ürün Adı <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={ad}
              onChange={(e) => setAd(e.target.value)}
              placeholder="Örn: Böreklik Özel Amaçlı Un"
              className="w-full bg-[#120614] border border-purple-800/80 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="text-gray-300 font-semibold block mb-1">Kategori</label>
            <input
              type="text"
              list="toptan-kategori-listesi"
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              placeholder="Örn: Un & Tahıl"
              className="w-full bg-[#120614] border border-purple-800/80 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
            />
            <datalist id="toptan-kategori-listesi">
              {tumKategoriler.map((k) => (
                <option key={k} value={k} />
              ))}
            </datalist>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {TOPTAN_KATEGORI_ONERILERI.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKategori(k)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer border ${
                    kategori === k
                      ? 'bg-amber-500 text-purple-950 border-amber-400'
                      : 'bg-purple-950/60 text-purple-300 border-purple-800/60 hover:text-white'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-gray-300 font-semibold block mb-1">Marka</label>
            <input
              type="text"
              value={marka}
              onChange={(e) => setMarka(e.target.value)}
              placeholder="Örn: Sinangil, Yudum, Torku"
              className="w-full bg-[#120614] border border-purple-800/80 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="text-gray-300 font-semibold block mb-1">Ambalaj / Birim</label>
            <input
              type="text"
              value={ambalajBirim}
              onChange={(e) => setAmbalajBirim(e.target.value)}
              placeholder="Örn: 25 Kg Çuval, 18 Lt Teneke"
              className="w-full bg-[#120614] border border-purple-800/80 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="text-gray-300 font-semibold block mb-1">Birim Ağırlık</label>
            <input
              type="text"
              value={birimAgirlik}
              onChange={(e) => setBirimAgirlik(e.target.value)}
              placeholder="Örn: 25 kg"
              className="w-full bg-[#120614] border border-purple-800/80 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="text-gray-300 font-semibold block mb-1">
              Liste Satış Fiyatı (TL) <span className="text-rose-400">*</span>
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              required
              value={fiyat}
              onChange={(e) => setFiyat(e.target.value)}
              placeholder="Örn: 590"
              className="w-full bg-[#120614] border border-amber-500/50 rounded-xl px-3 py-2 text-amber-300 font-mono font-bold outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="text-gray-300 font-semibold block mb-1">
              Piyasa Fiyatı (Üstü Çizili, Opsiyonel)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={piyasaFiyati}
              onChange={(e) => setPiyasaFiyati(e.target.value)}
              placeholder="Örn: 720"
              className="w-full bg-[#120614] border border-purple-800/80 rounded-xl px-3 py-2 text-white font-mono outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="text-gray-300 font-semibold block mb-1">Birim Fiyat Notu</label>
            <input
              type="text"
              value={birimFiyatNotu}
              onChange={(e) => setBirimFiyatNotu(e.target.value)}
              placeholder="Örn: Kg başı 23,60 ₺"
              className="w-full bg-[#120614] border border-purple-800/80 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-gray-300 font-semibold block mb-1">En Az Adet</label>
              <input
                type="number"
                min={1}
                required
                value={minAdet}
                onChange={(e) => setMinAdet(e.target.value)}
                className="w-full bg-[#120614] border border-purple-800/80 rounded-xl px-3 py-2 text-white font-mono outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="text-gray-300 font-semibold block mb-1">Sıra No</label>
              <input
                type="number"
                min={0}
                value={sira}
                onChange={(e) => setSira(e.target.value)}
                className="w-full bg-[#120614] border border-purple-800/80 rounded-xl px-3 py-2 text-white font-mono outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="text-gray-300 font-semibold block mb-1">Stok Durumu</label>
            <select
              value={stokDurumu}
              onChange={(e) => setStokDurumu(e.target.value as ToptanStokDurumu)}
              className="w-full bg-[#120614] border border-purple-800/80 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
            >
              {TOPTAN_STOK_SECENEKLERI.map((s) => (
                <option key={s.deger} value={s.deger}>
                  {s.etiket}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <label className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#120614] border border-purple-800/80 cursor-pointer">
              <span className="font-bold text-white">Vitrinde Göster (Aktif)</span>
              <input
                type="checkbox"
                checked={aktifMi}
                onChange={(e) => setAktifMi(e.target.checked)}
                className="w-4 h-4 accent-amber-500 cursor-pointer"
              />
            </label>
          </div>

          <div className="sm:col-span-2">
            <label className="text-gray-300 font-semibold block mb-1">Ürün Açıklaması</label>
            <textarea
              rows={2}
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
              placeholder="Börek, bükme, baklava veya ev mutfaklarına uygunluk notu..."
              className="w-full bg-[#120614] border border-purple-800/80 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400 resize-none"
            />
          </div>
        </div>

        {/* Görsel Yükleyici + Direkt URL */}
        <div className="space-y-2.5 p-3.5 rounded-2xl bg-[#120614] border border-purple-900/60">
          <GorselDosyaYukleyici
            seciliGorsel={gorselUrl}
            onGorselSecildi={(url) => setGorselUrl(url)}
            klasorTipi="yemekler"
          />
          <div>
            <label className="text-gray-400 font-semibold block mb-1 text-[11px]">
              Görsel URL (CDN / Sunucu veya Harici Görsel Adresi)
            </label>
            <input
              type="text"
              value={gorselUrl}
              onChange={(e) => setGorselUrl(e.target.value)}
              placeholder="https://..."
              className="w-full bg-[#180A1F] border border-purple-800/70 rounded-xl px-3 py-2 text-white font-mono text-[11px] outline-none focus:border-amber-400"
            />
          </div>
        </div>

        {hataMesaji && (
          <div className="p-3 rounded-xl bg-rose-950/90 border border-rose-500/70 text-rose-200 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{hataMesaji}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-950">
          <button
            type="button"
            onClick={onKapat}
            className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            disabled={kaydediliyor}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-purple-950 font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {kaydediliyor ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{kaydediliyor ? 'Kaydediliyor...' : duzenlenecekUrun ? 'Değişiklikleri Kaydet' : 'Ürünü Kaydet'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
