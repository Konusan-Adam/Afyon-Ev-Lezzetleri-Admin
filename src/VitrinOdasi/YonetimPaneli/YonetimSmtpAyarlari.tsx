import React, { useEffect, useState } from 'react';
import {
  Mail,
  Save,
  Send,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Server,
} from 'lucide-react';
import {
  smtpAyarlariniGetir,
  smtpAyarlariniKaydet,
  smtpTestMailiGonder,
} from '@/src/MalzemeCekmeceleri/Eposta/epostaServisi';
import {
  SmtpGuvenlikTipi,
  epostaGecerliMi,
} from '@/src/MalzemeCekmeceleri/Eposta/epostaTipleri';

export const YonetimSmtpAyarlari: React.FC = () => {
  const [yukleniyor, setYukleniyor] = useState(true);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [testGonderiliyor, setTestGonderiliyor] = useState(false);

  const [aktifMi, setAktifMi] = useState(true);
  const [sunucu, setSunucu] = useState('');
  const [port, setPort] = useState(465);
  const [guvenlik, setGuvenlik] = useState<SmtpGuvenlikTipi>('ssl');
  const [kullanici, setKullanici] = useState('');
  const [sifre, setSifre] = useState('');
  const [sifreTanimliMi, setSifreTanimliMi] = useState(false);
  const [gonderenAdi, setGonderenAdi] = useState('Afyon Ev Lezzetleri');
  const [gonderenEposta, setGonderenEposta] = useState('');
  const [hazirMi, setHazirMi] = useState(false);

  const [testEposta, setTestEposta] = useState('');
  const [bilgi, setBilgi] = useState<{ tip: 'basari' | 'hata'; mesaj: string } | null>(null);

  useEffect(() => {
    let aktif = true;
    smtpAyarlariniGetir().then(({ ayarlar }) => {
      if (!aktif) return;
      setAktifMi(ayarlar.aktif_mi);
      setSunucu(ayarlar.sunucu || '');
      setPort(ayarlar.port || 465);
      setGuvenlik(ayarlar.guvenlik || 'ssl');
      setKullanici(ayarlar.kullanici || '');
      setGonderenAdi(ayarlar.gonderen_adi || 'Afyon Ev Lezzetleri');
      setGonderenEposta(ayarlar.gonderen_eposta || '');
      setSifreTanimliMi(Boolean(ayarlar.sifre_tanimli_mi));
      setHazirMi(Boolean(ayarlar.hazir_mi));
      setYukleniyor(false);
    });
    return () => {
      aktif = false;
    };
  }, []);

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setBilgi(null);
    const sonGonderen = (gonderenEposta.trim() || kullanici.trim());
    if (!epostaGecerliMi(sonGonderen)) {
      setBilgi({ tip: 'hata', mesaj: 'Lütfen geçerli bir gönderen e-posta adresi giriniz.' });
      return;
    }

    setKaydediliyor(true);
    const sonuc = await smtpAyarlariniKaydet({
      aktif_mi: aktifMi,
      sunucu: sunucu.trim(),
      port: Number(port) || 465,
      guvenlik,
      kullanici: kullanici.trim(),
      sifre: sifre || undefined,
      gonderen_adi: gonderenAdi.trim() || 'Afyon Ev Lezzetleri',
      gonderen_eposta: sonGonderen,
    });
    setKaydediliyor(false);

    if (sonuc.basarili) {
      setSifre('');
      if (sonuc.ayarlar) {
        setSifreTanimliMi(Boolean(sonuc.ayarlar.sifre_tanimli_mi));
        setHazirMi(Boolean(sonuc.ayarlar.hazir_mi));
        setGonderenEposta(sonuc.ayarlar.gonderen_eposta);
      }
      setBilgi({ tip: 'basari', mesaj: sonuc.mesaj });
    } else {
      setBilgi({ tip: 'hata', mesaj: sonuc.mesaj });
    }
  };

  const testGonder = async (e: React.FormEvent) => {
    e.preventDefault();
    setBilgi(null);
    setTestGonderiliyor(true);
    const sonuc = await smtpTestMailiGonder(testEposta);
    setTestGonderiliyor(false);
    setBilgi({ tip: sonuc.basarili ? 'basari' : 'hata', mesaj: sonuc.mesaj });
  };

  if (yukleniyor) {
    return (
      <div className="p-6 rounded-2xl bg-[#1C0722] border border-purple-900/60 text-xs text-purple-300">
        E-posta (SMTP) ayarları yükleniyor...
      </div>
    );
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-purple-900/40">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Mail className="w-5 h-5 text-amber-400" />
            <span>E-posta (DirectAdmin SMTP) Kontrol Merkezi</span>
          </h2>
          <p className="text-xs text-purple-300">
            Şifre sıfırlama, hoş geldiniz, sipariş özeti, hakediş ödeme dekontu ve hesap onay mailleri bu ayarlarla sunucudan güvenle gönderilir.
          </p>
        </div>
        <div
          className={`px-3 py-1.5 rounded-xl border font-bold inline-flex items-center gap-1.5 shrink-0 ${
            hazirMi && aktifMi
              ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
              : 'bg-amber-950/60 border-amber-500/50 text-amber-300'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{hazirMi && aktifMi ? 'SMTP Hazır' : 'Ayar Bekleniyor'}</span>
        </div>
      </div>

      {bilgi && (
        <div
          className={`p-3.5 rounded-2xl border flex items-start gap-2.5 ${
            bilgi.tip === 'basari'
              ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
              : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
          }`}
        >
          {bilgi.tip === 'basari' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          )}
          <span>{bilgi.mesaj}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={kaydet}
          className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-purple-950 text-sm font-black text-white">
            <Server className="w-4 h-4 text-amber-400" />
            <span>Sunucu Bağlantı Bilgileri</span>
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-[#120415] border border-purple-900/60 cursor-pointer">
            <div>
              <div className="font-bold text-white">Otomatik E-posta Gönderimi Aktif</div>
              <div className="text-[11px] text-gray-400">
                Kapatılırsa sipariş, onay ve dekont mailleri geçici olarak durdurulur.
              </div>
            </div>
            <input
              type="checkbox"
              checked={aktifMi}
              onChange={(e) => setAktifMi(e.target.checked)}
              className="w-4 h-4 accent-amber-500"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-gray-300 font-bold mb-1">SMTP Sunucu</label>
              <input
                type="text"
                required
                value={sunucu}
                onChange={(e) => setSunucu(e.target.value)}
                placeholder="mail.afyonevlezzetleri.com.tr"
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-gray-300 font-bold mb-1">Port</label>
              <input
                type="number"
                required
                min={1}
                max={65535}
                value={port}
                onChange={(e) => setPort(Number(e.target.value) || 465)}
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-300 font-bold mb-1">Bağlantı Güvenliği</label>
            <select
              value={guvenlik}
              onChange={(e) => {
                const secim = e.target.value as SmtpGuvenlikTipi;
                setGuvenlik(secim);
                if (secim === 'ssl') setPort(465);
                if (secim === 'tls') setPort(587);
              }}
              className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white"
            >
              <option value="ssl">SSL / TLS (Port 465 — Önerilen)</option>
              <option value="tls">STARTTLS (Port 587)</option>
              <option value="yok">Şifresiz (Önerilmez)</option>
            </select>
          </div>

          <div>
            <label className="block text-gray-300 font-bold mb-1">SMTP Kullanıcı Adı (E-posta)</label>
            <input
              type="email"
              required
              value={kullanici}
              onChange={(e) => setKullanici(e.target.value)}
              placeholder="bilgi@afyonevlezzetleri.com.tr"
              className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-gray-300 font-bold mb-1">
              SMTP Şifresi {sifreTanimliMi ? '(Kayıtlı — boş bırakırsanız değişmez)' : '*'}
            </label>
            <input
              type="password"
              value={sifre}
              required={!sifreTanimliMi}
              onChange={(e) => setSifre(e.target.value)}
              placeholder={sifreTanimliMi ? '•••••••• (değiştirmek için yeni şifre girin)' : 'E-posta hesabı şifresi'}
              className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-300 font-bold mb-1">Gönderen Adı</label>
              <input
                type="text"
                value={gonderenAdi}
                onChange={(e) => setGonderenAdi(e.target.value)}
                placeholder="Afyon Ev Lezzetleri"
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-gray-300 font-bold mb-1">Gönderen E-posta</label>
              <input
                type="email"
                value={gonderenEposta}
                onChange={(e) => setGonderenEposta(e.target.value)}
                placeholder="bilgi@afyonevlezzetleri.com.tr"
                className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={kaydediliyor}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-purple-950 font-black flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{kaydediliyor ? 'Kaydediliyor...' : 'SMTP Ayarlarını Kaydet'}</span>
          </button>
        </form>

        <div className="space-y-4">
          <form
            onSubmit={testGonder}
            className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2 pb-3 border-b border-purple-950 text-sm font-black text-white">
              <Send className="w-4 h-4 text-emerald-400" />
              <span>Test E-postası Gönder</span>
            </div>
            <p className="text-[11px] text-purple-300">
              Ayarları kaydettikten sonra kendi adresinize deneme maili göndererek DirectAdmin SMTP bağlantısını doğrulayabilirsiniz.
            </p>
            <input
              type="email"
              required
              value={testEposta}
              onChange={(e) => setTestEposta(e.target.value)}
              placeholder="ornek@gmail.com"
              className="w-full bg-[#120415] border border-purple-900/80 rounded-xl px-3 py-2 text-white"
            />
            <button
              type="submit"
              disabled={testGonderiliyor}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{testGonderiliyor ? 'Gönderiliyor...' : 'Test Maili Gönder'}</span>
            </button>
          </form>

          <div className="bg-[#180A1F] border border-purple-900/50 rounded-2xl p-5 space-y-2 text-[11px] text-gray-300">
            <div className="font-black text-amber-300 text-xs">DirectAdmin Kurulum Özeti</div>
            <p>1. DirectAdmin → <strong>E-posta Hesapları</strong> bölümünden <code>bilgi@alanadiniz.com</code> açın.</p>
            <p>2. <strong>E-posta → SPF / DKIM</strong> kayıtlarının aktif olduğunu kontrol edin (spama düşmemesi için).</p>
            <p>3. Şifre sunucu veritabanında gizli tutulur; tarayıcıya hiçbir zaman geri gönderilmez.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
