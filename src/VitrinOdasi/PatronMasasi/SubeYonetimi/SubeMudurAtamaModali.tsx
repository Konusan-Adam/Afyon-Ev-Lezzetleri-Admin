import React, { useState, useEffect } from 'react';
import { X, UserCheck, ShieldCheck, Trash2, AlertCircle, Store } from 'lucide-react';
import { GelAlSubesi } from '@/src/veritabani/VeriTipleri';
import { subeyeMudurAta, subedenMudurKaldir, subeMudurKullanicisiGetir } from '@/src/MalzemeCekmeceleri/Sube/subeYetkiliServisi';
import { SubeMudurFormGirdileri } from './SubeMudurFormGirdileri';
import { epostaGecerliMi } from '@/src/MalzemeCekmeceleri/Eposta/epostaTipleri';

interface MudurModaliProps {
  sube: GelAlSubesi;
  subeler?: GelAlSubesi[];
  onKapat: () => void;
  onBasarili: (subeId: string, ad: string, telefon: string) => void;
  onKaldirildi?: (subeId: string) => void;
}

export const SubeMudurAtamaModali: React.FC<MudurModaliProps> = ({
  sube,
  subeler,
  onKapat,
  onBasarili,
  onKaldirildi
}) => {
  const gecerliSubeler = (subeler && subeler.length > 0 ? subeler : [sube]).filter(
    (s) => Boolean(s.id || s.kimlik)
  );
  const [secilenSubeId, setSecilenSubeId] = useState(sube?.id || sube?.kimlik || '');
  const aktifSube = gecerliSubeler.find((s) => (s.id || s.kimlik) === secilenSubeId) || sube;
  const mudurVarMi = Boolean(aktifSube?.yetkili_telefon);

  const [adSoyad, setAdSoyad] = useState(aktifSube?.yetkili_adi || '');
  const [telefon, setTelefon] = useState(aktifSube?.yetkili_telefon || '');
  const [eposta, setEposta] = useState(aktifSube?.yetkili_eposta || aktifSube?.eposta || '');
  const [sifre, setSifre] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);
  const [silmeOnayModu, setSilmeOnayModu] = useState(false);
  const [hataMesaji, setHataMesaji] = useState('');

  useEffect(() => {
    setAdSoyad(aktifSube?.yetkili_adi || '');
    setTelefon(aktifSube?.yetkili_telefon || '');
    setEposta(aktifSube?.yetkili_eposta || aktifSube?.eposta || '');
    setSifre('');
    if (aktifSube?.yetkili_telefon) {
      subeMudurKullanicisiGetir(aktifSube.yetkili_telefon).then((k) => {
        if (k?.sifre) setSifre(k.sifre);
        if (k?.eposta) setEposta(k.eposta);
      });
    }
  }, [secilenSubeId, aktifSube?.yetkili_telefon]);

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setHataMesaji('');
    const gercekSubeId = aktifSube?.id || aktifSube?.kimlik || secilenSubeId;
    if (!gercekSubeId) {
      setHataMesaji('Geçerli bir şube seçilmelidir.');
      return;
    }
    if (!adSoyad.trim() || !telefon.trim() || !epostaGecerliMi(eposta) || sifre.trim().length < 4) {
      setHataMesaji('Ad soyad, geçerli telefon, geçerli e-posta ve en az 4 karakterli şifre zorunludur.');
      return;
    }

    setYukleniyor(true);
    const basarili = await subeyeMudurAta({
      sube_id: gercekSubeId,
      sube_adi: aktifSube?.ad,
      ad_soyad: adSoyad,
      telefon,
      eposta: eposta.trim().toLowerCase(),
      sifre,
      eski_telefon: aktifSube?.yetkili_telefon
    });
    setYukleniyor(false);

    if (!basarili) {
      setHataMesaji('Şube müdürü kaydedilemedi. Seçilen şubenin veritabanı kaydını ve bilgileri kontrol edin.');
      return;
    }
    onBasarili(gercekSubeId, adSoyad, telefon);
    onKapat();
  };

  const mudurSil = async () => {
    const gercekSubeId = aktifSube?.id || aktifSube?.kimlik || secilenSubeId;
    if (!gercekSubeId) return;
    setYukleniyor(true);
    const basarili = await subedenMudurKaldir(gercekSubeId, aktifSube?.yetkili_telefon);
    setYukleniyor(false);
    if (basarili) {
      onKaldirildi?.(gercekSubeId);
      onKapat();
    } else {
      setHataMesaji('Yetki kaldırılırken hata oluştu.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#1C0722] border border-blue-500/50 rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-purple-900/60">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-blue-400" />
            <h3 className="text-sm font-black text-white">
              {mudurVarMi ? 'Müdür Bilgilerini Düzenle' : 'Şube Müdürü Yetkilendir'}
            </h3>
          </div>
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

        <form onSubmit={kaydet} className="space-y-4">
          <div className="text-xs space-y-1">
            <label className="text-gray-300 font-bold flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-amber-400" />
              <span>Atanacak Gerçek Şube *</span>
            </label>
            <select
              value={secilenSubeId}
              onChange={(e) => setSecilenSubeId(e.target.value)}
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

          <SubeMudurFormGirdileri
            adSoyad={adSoyad}
            telefon={telefon}
            eposta={eposta}
            sifre={sifre}
            onAdChange={setAdSoyad}
            onTelefonChange={setTelefon}
            onEpostaChange={setEposta}
            onSifreChange={setSifre}
          />

          <div className="flex items-center justify-between pt-3 border-t border-purple-900/50 gap-2">
            {mudurVarMi ? (
              silmeOnayModu ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={mudurSil}
                    disabled={yukleniyor}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-600 text-white font-black text-xs hover:bg-red-700 cursor-pointer shadow-lg animate-pulse"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{yukleniyor ? 'Siliniyor...' : 'Eminim, Sil'}</span>
                  </button>
                  <button type="button" onClick={() => setSilmeOnayModu(false)} className="px-2 py-1.5 text-xs text-gray-400 hover:text-white cursor-pointer">
                    Vazgeç
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSilmeOnayModu(true)}
                  disabled={yukleniyor}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl bg-red-950/60 text-red-400 hover:bg-red-900/70 border border-red-500/30 font-bold text-xs cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Yetkiyi Kaldır</span>
                </button>
              )
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button type="button" onClick={onKapat} className="px-3.5 py-2 rounded-xl bg-purple-900/40 text-gray-300 font-bold text-xs cursor-pointer">
                İptal
              </button>
              <button
                type="submit"
                disabled={yukleniyor || !secilenSubeId}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-500 text-white font-black text-xs hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{yukleniyor ? 'Kaydediliyor...' : mudurVarMi ? 'Güncelle' : 'Şube Müdürü Yap'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
