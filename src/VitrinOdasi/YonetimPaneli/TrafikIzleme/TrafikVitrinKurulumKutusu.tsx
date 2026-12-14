import React, { useState } from 'react';
import { Link2, Copy, Check, Terminal } from 'lucide-react';
import { apkSunucuAdresiniAl } from '@/src/MalzemeCekmeceleri/Kimlik/yonetimOturumHafizasi';

export const TrafikVitrinKurulumKutusu: React.FC = () => {
  const [acik, setAcik] = useState(false);
  const [urlKopyalandi, setUrlKopyalandi] = useState(false);
  const [komutKopyalandi, setKomutKopyalandi] = useState(false);

  const tabanUrl =
    apkSunucuAdresiniAl() ||
    (typeof window !== 'undefined' ? window.location.origin : '');
  const hedefUcu = `${tabanUrl}/api/trafik/bildir`;

  const vitrinKomutu = `Ana Vitrin projesine telefon ve masaüstü ziyaretçilerinin hangi sayfaya girdiğini ve nereye tıkladığını Admin "Canlı Ziyaretçi & Bot" masasına kota dostu şekilde gönderecek takip kancası ekle:
1. Uç Noktalar: Trafik bildirimlerini doğrudan MariaDB cPanel api.php (${tabanUrl ? tabanUrl + '/api/trafik/bildir' : 'api.php'}) ve/veya ${hedefUcu} adresine POST olarak gönder. Firestore "canli_trafik" koleksiyonu kota tüketimini sıfırlamak için tamamen devre dışı bırakılmıştır.
2. Tüm sayfa geçişlerini, tıklanan buton/kart/mutfak/yemek isimlerini, sepete ekleme ve arama (şifre/telefon alanları hariç) işlemlerini hafızada biriktirip toplu gönder; sekme gizliyken (document.visibilityState === 'hidden') nabız atma.
3. Gönderilecek alanlar (undefined gönderme):
   - oturumId ("vit_" + timestamp + random, yalnızca [a-zA-Z0-9_-])
   - kaynak: "vitrin", tur: "musteri" | "bot" | "supheli_bot", durum: "aktif" | "cikti"
   - cihaz ("Mobil" | "Tablet" | "Masaüstü" | "Bot"), tarayici, isletimSistemi, ekran, dil, userAgent
   - sonSayfa, gezilenSayfalar (max 10), geldigiYer, kullaniciEtiketi (giriş yaptıysa ad/maskeli tel)
   - sonEtkilesim (en son işlem özeti, örn: "Buton: Sepete Ekle - Afyon Mantısı")
   - sonEtkilesimler (max 25 adet, her öğe "timestampMs|tip|sayfa|hedef" biçiminde düz metin; tip: "giris" | "sayfa" | "tiklama" | "arama" | "sepet" | "cikis")
   - tiklamaSayisi, sayfaSayisi, istekSayisi, ilkGirisMs, sonGorulmeMs, cikisMs (yalnızca cikis anında).`;

  const kopyala = (metin: string, ayarla: (v: boolean) => void) => {
    try {
      navigator.clipboard?.writeText(metin);
      ayarla(true);
      setTimeout(() => ayarla(false), 2000);
    } catch {}
  };

  return (
    <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link2 className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <p className="text-xs font-bold text-white">Ana Vitrin & Mobil Detaylı Takip Bağlantısı</p>
            <p className="text-[11px] text-purple-300/80">
              Müşteri Vitrini&apos;ndeki tıklama, arama, sepet ve sayfa geçmişini de aynı zaman çizelgesinde görmek için güncel komutu Vitrin&apos;e verin.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAcik((o) => !o)}
          className="px-3 py-1.5 rounded-xl bg-purple-900/50 hover:bg-purple-800/70 text-amber-300 text-xs font-bold border border-purple-700/50 cursor-pointer"
        >
          {acik ? 'Kurulumu Gizle' : 'Vitrin URL & Komutu Göster'}
        </button>
      </div>

      {acik && (
        <div className="mt-3 pt-3 border-t border-purple-900/50 space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <code className="flex-1 bg-[#110516] border border-purple-900/70 rounded-xl px-3 py-2 text-[11px] text-emerald-300 font-mono break-all">
              {hedefUcu}
            </code>
            <button
              type="button"
              onClick={() => kopyala(hedefUcu, setUrlKopyalandi)}
              className="px-3 py-2 rounded-xl bg-amber-500 text-purple-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              {urlKopyalandi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{urlKopyalandi ? 'URL Kopyalandı' : 'URL Kopyala'}</span>
            </button>
          </div>

          <div className="bg-[#110516] border border-purple-900/70 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" />
                Ana Vitrin AI / Geliştirici İçin Detaylı Takip Komutu
              </span>
              <button
                type="button"
                onClick={() => kopyala(vitrinKomutu, setKomutKopyalandi)}
                className="px-2.5 py-1 rounded-lg bg-purple-800/70 hover:bg-purple-700 text-purple-100 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                {komutKopyalandi ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{komutKopyalandi ? 'Kopyalandı' : 'Komutu Kopyala'}</span>
              </button>
            </div>
            <pre className="text-[10px] text-gray-300 whitespace-pre-wrap font-mono leading-relaxed">
              {vitrinKomutu}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
