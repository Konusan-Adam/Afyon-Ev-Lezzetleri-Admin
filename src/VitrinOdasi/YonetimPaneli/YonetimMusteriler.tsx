import React, { useState, useEffect } from 'react';
import { Users, Search, Wallet, Phone, Mail, Plus, Trash2, Edit3, AlertTriangle, X } from 'lucide-react';
import { TestMusteri } from '@/src/veritabani/GercekVeriYardimcisi';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import {
  koleksiyonuCanliDinle,
  belgeKaydet,
  belgeSil,
} from '@/src/veritabani/VeritabaniServisi';
import { hosgeldinEpostasiGonder } from '@/src/MalzemeCekmeceleri/Eposta/epostaServisi';
import { epostaGecerliMi } from '@/src/MalzemeCekmeceleri/Eposta/epostaTipleri';

type MusteriKaydi = TestMusteri & { askida_mi?: boolean };

export const YonetimMusteriler: React.FC = () => {
  const [musteriler, setMusteriler] = useState<MusteriKaydi[]>([]);
  const [aramaMetni, setAramaMetni] = useState<string>('');
  const [yeniModalAcik, setYeniModalAcik] = useState<boolean>(false);
  const [cuzdanModalMusteri, setCuzdanModalMusteri] = useState<MusteriKaydi | null>(null);
  const [cuzdanBakiyeGirdisi, setCuzdanBakiyeGirdisi] = useState<string>('0');
  const [silinecekMusteri, setSilinecekMusteri] = useState<MusteriKaydi | null>(null);
  const [islemSuruyor, setIslemSuruyor] = useState<boolean>(false);
  const [islemHatasi, setIslemHatasi] = useState<string | null>(null);

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setMusteriler([]);
      return;
    }

    const durdur = koleksiyonuCanliDinle<any>('kullanicilar', (tumKullanicilar) => {
      const fbMusteriler: MusteriKaydi[] = (tumKullanicilar || [])
        .filter((k) => !k.rol || k.rol === 'musteri')
        .map((k) => ({
          id: k.id || k.kimlik,
          ad_soyad: k.ad_soyad || 'İsimsiz Müşteri',
          telefon: k.telefon || '',
          eposta: k.eposta || '',
          cuzdan_bakiyesi: Number(k.cuzdan_bakiyesi ?? 0),
          varsayilan_adres_id: k.varsayilan_adres_id || 'adr-1',
          kayit_tarihi: k.olusturma_tarihi ? String(k.olusturma_tarihi).split('T')[0] : 'Bugün',
          askida_mi: k.askida_mi === true || k.onayli_mi === false,
        }));
      setMusteriler(fbMusteriler);
    });

    return () => durdur();
  }, []);

  // Yeni müşteri formu
  const [adSoyad, setAdSoyad] = useState('');
  const [telefon, setTelefon] = useState('');
  const [eposta, setEposta] = useState('');
  const [bakiye, setBakiye] = useState('100');

  const musteriEkle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adSoyad.trim() || !telefon.trim() || islemSuruyor) return;
    if (!epostaGecerliMi(eposta)) {
      setIslemHatasi('Lütfen geçerli bir e-posta adresi giriniz (zorunludur).');
      return;
    }

    setIslemHatasi(null);
    setIslemSuruyor(true);
    const yeniId = `musteri_${Date.now()}`;
    const simdiIso = new Date().toISOString();
    const sayisalBakiye = Math.max(0, parseFloat(bakiye) || 0);

    const yeniMusteri: MusteriKaydi = {
      id: yeniId,
      ad_soyad: adSoyad.trim(),
      telefon: telefon.trim(),
      eposta: eposta.trim() || '',
      cuzdan_bakiyesi: sayisalBakiye,
      varsayilan_adres_id: 'adr-1',
      kayit_tarihi: simdiIso.split('T')[0],
      askida_mi: false,
    };

    try {
      if (canliFirebaseAktifMi()) {
        const basarili = await belgeKaydet('kullanicilar', yeniId, {
          id: yeniId,
          kimlik: yeniId,
          rol: 'musteri',
          ad_soyad: yeniMusteri.ad_soyad,
          telefon: yeniMusteri.telefon,
          eposta: yeniMusteri.eposta,
          cuzdan_bakiyesi: sayisalBakiye,
          varsayilan_adres_id: 'adr-1',
          onayli_mi: true,
          askida_mi: false,
          olusturma_tarihi: simdiIso,
        });
        if (!basarili) {
          setIslemHatasi('Yeni müşteri veritabanına kaydedilemedi.');
          return;
        }
      }

      void hosgeldinEpostasiGonder({
        aliciEposta: yeniMusteri.eposta,
        adSoyad: yeniMusteri.ad_soyad,
        rolEtiketi: 'Müşteri',
      });
      setMusteriler((onceki) => [yeniMusteri, ...onceki]);
      setAdSoyad('');
      setTelefon('');
      setEposta('');
      setBakiye('100');
      setYeniModalAcik(false);
    } finally {
      setIslemSuruyor(false);
    }
  };

  const musteriSilOnayla = async () => {
    if (!silinecekMusteri || islemSuruyor) return;
    const hedefId = silinecekMusteri.id;
    const oncekiler = musteriler;

    setIslemHatasi(null);
    setIslemSuruyor(true);
    setMusteriler((onceki) => onceki.filter((m) => m.id !== hedefId));

    try {
      if (canliFirebaseAktifMi()) {
        const basarili = await belgeSil('kullanicilar', hedefId);
        if (!basarili) {
          setMusteriler(oncekiler);
          setIslemHatasi(`"${silinecekMusteri.ad_soyad}" veritabanından silinemedi.`);
          return;
        }
      }
      setSilinecekMusteri(null);
    } finally {
      setIslemSuruyor(false);
    }
  };

  const askiyaAlDegistir = async (id: string) => {
    const hedef = musteriler.find((m) => m.id === id);
    if (!hedef || islemSuruyor) return;
    const yeniAskida = !hedef.askida_mi;
    const oncekiler = musteriler;

    setIslemHatasi(null);
    setMusteriler((onceki) =>
      onceki.map((m) => (m.id === id ? { ...m, askida_mi: yeniAskida } : m))
    );

    if (canliFirebaseAktifMi()) {
      const basarili = await belgeKaydet('kullanicilar', id, {
        askida_mi: yeniAskida,
        onayli_mi: !yeniAskida,
        guncellenme_tarihi: new Date().toISOString(),
      });
      if (!basarili) {
        setMusteriler(oncekiler);
        setIslemHatasi(`"${hedef.ad_soyad}" hesap durumu güncellenemedi.`);
      }
    }
  };

  const cuzdanModaliniAc = (musteri: MusteriKaydi) => {
    setCuzdanModalMusteri(musteri);
    setCuzdanBakiyeGirdisi(String(musteri.cuzdan_bakiyesi ?? 0));
  };

  const cuzdanGuncelleKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cuzdanModalMusteri || islemSuruyor) return;
    const yeniBakiye = Number(parseFloat(cuzdanBakiyeGirdisi).toFixed(2));
    if (!Number.isFinite(yeniBakiye) || yeniBakiye < 0) {
      setIslemHatasi('Lütfen 0 veya daha büyük geçerli bir bakiye girin.');
      return;
    }

    const hedefId = cuzdanModalMusteri.id;
    const oncekiler = musteriler;
    setIslemHatasi(null);
    setIslemSuruyor(true);
    setMusteriler((onceki) =>
      onceki.map((item) => (item.id === hedefId ? { ...item, cuzdan_bakiyesi: yeniBakiye } : item))
    );

    try {
      if (canliFirebaseAktifMi()) {
        const basarili = await belgeKaydet('kullanicilar', hedefId, {
          cuzdan_bakiyesi: yeniBakiye,
          guncellenme_tarihi: new Date().toISOString(),
        });
        if (!basarili) {
          setMusteriler(oncekiler);
          setIslemHatasi(`"${cuzdanModalMusteri.ad_soyad}" cüzdan bakiyesi güncellenemedi.`);
          return;
        }
      }
      setCuzdanModalMusteri(null);
    } finally {
      setIslemSuruyor(false);
    }
  };

  const filtrelenmisMusteriler = musteriler.filter(
    (m) =>
      m.ad_soyad.toLowerCase().includes(aramaMetni.toLowerCase()) ||
      m.telefon.includes(aramaMetni) ||
      m.eposta.toLowerCase().includes(aramaMetni.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Üst Bilgi & Arama & Ekleme */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-[#1A0A1D] p-5 rounded-2xl border border-[#3E1646]">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-[#DDAF53]" />
            Müşteri Yönetimi & Tam Kontrol (CRUD, Askıya Al & Sil)
          </h2>
          <p className="text-xs text-[#9866A3] mt-1">
            Kayıtlı müşterileri ekleyin, cüzdanlarını düzenleyin, askıya alın veya kalıcı olarak silin.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="İsim veya telefon ara..."
              value={aramaMetni}
              onChange={(e) => setAramaMetni(e.target.value)}
              className="w-full sm:w-60 bg-[#130713] border border-[#4D1857] rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#DDAF53]"
            />
          </div>
          <button
            type="button"
            onClick={() => setYeniModalAcik(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-[#130713] font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:brightness-110 shadow-md shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Müşteri Ekle</span>
          </button>
        </div>
      </div>

      {islemHatasi && (
        <div className="p-3.5 rounded-2xl bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs font-bold flex items-center justify-between gap-2">
          <span>{islemHatasi}</span>
          <button
            type="button"
            onClick={() => setIslemHatasi(null)}
            className="text-rose-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Müşteri Listesi Tablosu */}
      <div className="bg-[#1A0A1D] rounded-2xl border border-[#3E1646] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#140618] text-[#DDAF53] text-xs uppercase border-b border-[#3E1646]">
              <tr>
                <th className="px-5 py-3.5">Müşteri Bilgisi</th>
                <th className="px-5 py-3.5">İletişim</th>
                <th className="px-5 py-3.5">Cüzdan Bakiyesi</th>
                <th className="px-5 py-3.5">Hesap Durumu</th>
                <th className="px-5 py-3.5 text-right">Tam Kontrol (İşlemler)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3E1646] text-gray-300">
              {filtrelenmisMusteriler.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-gray-500">
                    Arama kriterine uygun müşteri bulunamadı.
                  </td>
                </tr>
              ) : (
                filtrelenmisMusteriler.map((musteri) => {
                  const askida = musteri.askida_mi;
                  return (
                    <tr key={musteri.id} className={`hover:bg-[#200C25] transition-colors ${askida ? 'bg-rose-950/20' : ''}`}>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-white flex items-center gap-2">
                          <span>{musteri.ad_soyad}</span>
                          {askida && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800">
                              Askıda
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#9866A3]">ID: {musteri.id}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5 text-xs text-gray-300">
                          <Phone className="w-3.5 h-3.5 text-[#DDAF53]" />
                          {musteri.telefon}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-0.5">
                          <Mail className="w-3.5 h-3.5 text-purple-400" />
                          {musteri.eposta || '—'}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-bold text-emerald-400">
                        <div className="flex items-center gap-1">
                          <Wallet className="w-4 h-4 text-emerald-500" />
                          {musteri.cuzdan_bakiyesi.toFixed(2)} ₺
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                          askida ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        }`}>
                          {askida ? '🔒 Askıda / Kısıtlı' : '🟢 Aktif Hesap'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => cuzdanModaliniAc(musteri)}
                          className="px-3 py-1.5 rounded-xl bg-purple-900/40 border border-purple-800 text-purple-200 hover:bg-purple-800 text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Cüzdan
                        </button>
                        <button
                          type="button"
                          onClick={() => askiyaAlDegistir(musteri.id)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                            askida ? 'bg-emerald-950/80 border-emerald-800 text-emerald-300 hover:bg-emerald-900' : 'bg-amber-950/80 border-amber-800 text-amber-300 hover:bg-amber-900'
                          }`}
                        >
                          {askida ? 'Aktif Et' : 'Askıya Al'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSilinecekMusteri(musteri)}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-950/60 border border-rose-900 text-rose-300 hover:bg-rose-900 text-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                          title="Müşteriyi Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Yeni Müşteri Modal */}
      {yeniModalAcik && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#1A0A1D] border border-amber-500/50 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-400" />
              Yeni Müşteri Kaydı Ekle
            </h3>
            <form onSubmit={musteriEkle} className="space-y-3">
              <div>
                <label className="text-gray-400 block mb-1">Ad Soyad</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Ayşe Yılmaz"
                  value={adSoyad}
                  onChange={(e) => setAdSoyad(e.target.value)}
                  className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Telefon</label>
                <input
                  type="text"
                  required
                  placeholder="05XX XXX XX XX"
                  value={telefon}
                  onChange={(e) => setTelefon(e.target.value)}
                  className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">E-posta *</label>
                <input
                  type="email"
                  required
                  placeholder="ornek@eposta.com"
                  value={eposta}
                  onChange={(e) => setEposta(e.target.value)}
                  className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Başlangıç Cüzdan Bakiyesi (TL)</label>
                <input
                  type="number"
                  value={bakiye}
                  onChange={(e) => setBakiye(e.target.value)}
                  className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-purple-950">
                <button
                  type="button"
                  onClick={() => setYeniModalAcik(false)}
                  className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={islemSuruyor}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-gray-950 font-extrabold cursor-pointer hover:brightness-110 disabled:opacity-50"
                >
                  {islemSuruyor ? 'Kaydediliyor...' : 'Müşteriyi Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cüzdan Bakiyesi Güncelleme Modalı */}
      {cuzdanModalMusteri && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#1A0A1D] border border-purple-500/50 rounded-3xl w-full max-w-sm p-6 space-y-4 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Wallet className="w-5 h-5 text-emerald-400" />
              Cüzdan Bakiyesi Düzenle
            </h3>
            <p className="text-purple-200">
              <strong className="text-white">{cuzdanModalMusteri.ad_soyad}</strong> için güncel cüzdan bakiyesini (₺) girin:
            </p>
            <form onSubmit={cuzdanGuncelleKaydet} className="space-y-4">
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={cuzdanBakiyeGirdisi}
                onChange={(e) => setCuzdanBakiyeGirdisi(e.target.value)}
                className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2.5 text-white text-sm font-bold focus:outline-none focus:border-emerald-400"
              />
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-950">
                <button
                  type="button"
                  onClick={() => setCuzdanModalMusteri(null)}
                  className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={islemSuruyor}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {islemSuruyor ? 'Kaydediliyor...' : 'Bakiyeyi Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Müşteri Silme Onay Modalı */}
      {silinecekMusteri && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#1A0A1D] border border-rose-500/50 rounded-3xl w-full max-w-sm p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
              <AlertTriangle className="w-5 h-5" />
              <span>Müşteriyi Kalıcı Olarak Sil</span>
            </div>
            <p className="text-gray-300 leading-relaxed">
              <strong className="text-white">{silinecekMusteri.ad_soyad}</strong> ({silinecekMusteri.telefon}) hesabını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-950">
              <button
                type="button"
                onClick={() => setSilinecekMusteri(null)}
                className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={islemSuruyor}
                onClick={musteriSilOnayla}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold cursor-pointer disabled:opacity-50"
              >
                {islemSuruyor ? 'Siliniyor...' : 'Evet, Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
