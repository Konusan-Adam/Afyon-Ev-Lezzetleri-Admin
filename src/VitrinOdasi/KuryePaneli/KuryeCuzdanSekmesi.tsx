import React, { useState } from 'react';
import {
  Wallet,
  CreditCard,
  Building,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  Coins,
  ShieldCheck,
  Send,
  Bike,
  Award
} from 'lucide-react';
import { useCanliHakedisTalepleri } from '@/src/MalzemeCekmeceleri/useCanliHakedisTalepleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeKaydet } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { ibanGecerliMi, ibanFormatla, tcknVknGecerliMi } from '@/src/MalzemeCekmeceleri/Finans/ibanVeKimlikDogrulama';
import { useHakedisLimitleri } from '@/src/MalzemeCekmeceleri/Finans/hakedisLimitServisi';
import { useCanliHakedisHareketleri } from '@/src/MalzemeCekmeceleri/Finans/useCanliHakedisHareketleri';
import { siparisKuryeUcretiBul } from '@/src/MalzemeCekmeceleri/Finans/hakedisDefteriTipleri';

interface KuryeCuzdanSekmesiProps {
  kuryeId?: string;
  kuryeAdi?: string;
  aktifKullanici?: any;
  teslimEdilenler?: any[];
}

export const KuryeCuzdanSekmesi: React.FC<KuryeCuzdanSekmesiProps> = ({
  kuryeId = 'kurye-1',
  kuryeAdi = 'Kurye',
  aktifKullanici,
  teslimEdilenler = []
}) => {
  const { talepler, yeniTalepOlustur } = useCanliHakedisTalepleri();
  const { limitler } = useHakedisLimitleri();
  const { hareketler, bakiyeOzeti, tabanKuryeUcreti } = useCanliHakedisHareketleri(kuryeId, 'kurye');
  const kuryeAltLimit = limitler.kuryeAltLimit;
  const [sagSekme, setSagSekme] = useState<'talepler' | 'defter'>('talepler');

  // IBAN & Kimlik Bilgileri (Kuryenin kendi profili veya boş)
  const [hesapSahibi, setHesapSahibi] = useState(aktifKullanici?.ad_soyad || kuryeAdi || '');
  const [tcknVkn, setTcknVkn] = useState(aktifKullanici?.tckn_vkn || '');
  const [bankaAdi, setBankaAdi] = useState(aktifKullanici?.banka_adi || 'Ziraat Bankası');
  const [iban, setIban] = useState(aktifKullanici?.iban || '');
  const [ibanDuzenlemeModu, setIbanDuzenlemeModu] = useState(!aktifKullanici?.iban || !aktifKullanici?.tckn_vkn);

  // Çekim Talebi Formu
  const [cekimTutari, setCekimTutari] = useState<number | ''>('');
  const [islemBasarili, setIslemBasarili] = useState(false);
  const [hataMesaji, setHataMesaji] = useState('');
  const [, setGuncellemeSayaci] = useState(0);

  const tamamlananTeslimatSayisi = (teslimEdilenler && teslimEdilenler.length > 0)
    ? teslimEdilenler.length
    : (aktifKullanici?.tamamlanan_siparis || aktifKullanici?.toplam_teslimat || hareketler.filter((h) => h.hareket_tipi === 'siparis_hakedis').length);

  const teslimatlardanHesaplanan = (teslimEdilenler || []).reduce(
    (acc, s) => acc + siparisKuryeUcretiBul(s, tabanKuryeUcreti),
    0
  );

  const bugunKazanc =
    bakiyeOzeti.netHakEdilen > 0
      ? Math.round(bakiyeOzeti.netHakEdilen)
      : teslimatlardanHesaplanan > 0
      ? Math.round(teslimatlardanHesaplanan)
      : Math.round(tamamlananTeslimatSayisi * tabanKuryeUcreti);

  const toplamHakEdilen =
    bakiyeOzeti.netHakEdilen > 0
      ? Math.round(bakiyeOzeti.netHakEdilen)
      : typeof aktifKullanici?.bakiye === 'number' && aktifKullanici.bakiye > 0
      ? Math.round(aktifKullanici.bakiye)
      : bugunKazanc;

  // Canlı Kurye Çekim Talepleri
  const kuryeTalepleri = talepler.filter(
    (t) => t.kurye_id === kuryeId || (t.rol_tipi === 'kurye' && t.kurye_adi === kuryeAdi)
  );

  const talepOdenenToplam = kuryeTalepleri
    .filter((t) => t.durum === 'odendi')
    .reduce((acc, t) => acc + t.tutar, 0);

  const odenenToplam = Math.max(Math.round(bakiyeOzeti.odenenCikis), talepOdenenToplam);

  const bekleyenToplam = kuryeTalepleri
    .filter((t) => t.durum === 'beklemede')
    .reduce((acc, t) => acc + t.tutar, 0);

  // Çekilebilir net bakiye (Yeni kuryede teslimatı yoksa kesinlikle 0 TL)
  const cekilebilirNetBakiye = Math.max(0, toplamHakEdilen - odenenToplam - bekleyenToplam);

  const ibanKaydet = async () => {
    setHataMesaji('');
    const ibanSonuc = ibanGecerliMi(iban);
    if (!ibanSonuc.gecerli) {
      setHataMesaji(ibanSonuc.hata || 'Geçersiz IBAN formatı.');
      return;
    }
    const kimlikSonuc = tcknVknGecerliMi(tcknVkn);
    if (!kimlikSonuc.gecerli) {
      setHataMesaji(kimlikSonuc.hata || 'Geçersiz TCKN/VKN.');
      return;
    }
    setIbanDuzenlemeModu(false);
    if (kuryeId && canliFirebaseAktifMi()) {
      try {
        await belgeKaydet('kullanicilar', kuryeId, {
          iban: ibanFormatla(iban),
          banka_adi: bankaAdi.trim(),
          hesap_sahibi: hesapSahibi.trim(),
          tckn_vkn: tcknVkn.replace(/\D/g, '')
        });
      } catch (err) {
        console.warn('IBAN kaydetme hatası:', err);
      }
    }
  };

  const talepGonder = async (e: React.FormEvent) => {
    e.preventDefault();
    setHataMesaji('');

    if (!cekimTutari || Number(cekimTutari) <= 0) {
      setHataMesaji('Lütfen geçerli bir çekim tutarı yazınız.');
      return;
    }
    if (Number(cekimTutari) < kuryeAltLimit) {
      setHataMesaji(`Minimum kurye prim çekim tutarı ${kuryeAltLimit} ₺'dir.`);
      return;
    }
    if (Number(cekimTutari) > cekilebilirNetBakiye) {
      setHataMesaji(`Çekilebilir bakiyenizden (${cekilebilirNetBakiye} ₺) fazla tutar talep edemezsiniz.`);
      return;
    }
    if (!iban.trim() || !hesapSahibi.trim()) {
      setHataMesaji('Lütfen geçerli bir IBAN ve Hesap Sahibi adı giriniz.');
      return;
    }
    const ibanSonuc = ibanGecerliMi(iban);
    if (!ibanSonuc.gecerli) {
      setHataMesaji(ibanSonuc.hata || 'Geçersiz IBAN formatı.');
      return;
    }
    const kimlikSonuc = tcknVknGecerliMi(tcknVkn);
    if (!kimlikSonuc.gecerli) {
      setHataMesaji(`Banka EFT ve resmi makbuz için geçerli TCKN/VKN giriniz: ${kimlikSonuc.hata}`);
      return;
    }

    const yeniTalepId = `hak-kurye-${Date.now()}`;
    await yeniTalepOlustur({
      id: yeniTalepId,
      rol_tipi: 'kurye',
      kurye_id: kuryeId,
      kurye_adi: kuryeAdi,
      mutfak_id: '',
      mutfak_adi: kuryeAdi,
      tutar: Number(cekimTutari),
      iban: ibanFormatla(iban),
      hesap_sahibi: hesapSahibi.trim(),
      tckn_vkn: tcknVkn.replace(/\D/g, ''),
      banka_adi: bankaAdi.trim(),
      talep_tarihi: new Date().toLocaleString('tr-TR'),
      durum: 'beklemede'
    });

    setCekimTutari('');
    setIslemBasarili(true);
    setGuncellemeSayaci((s) => s + 1);
    setTimeout(() => setIslemBasarili(false), 4000);
  };

  return (
    <div className="space-y-6 animate-fadeIn text-white">
      
      {/* 4 Ana Finansal Gösterge Kartı */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Çekilebilir Bakiye */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-[#180A1F] to-[#120614] border border-emerald-500/40 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-200">Çekilebilir Kurye Bakiyesi</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-400 mt-2">
            {cekilebilirNetBakiye.toLocaleString('tr-TR')} ₺
          </div>
          <p className="text-[10px] text-emerald-200/70 mt-1 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            <span>
              Alt Limit: <strong className="text-white">{kuryeAltLimit.toLocaleString('tr-TR')} ₺</strong>
              {cekilebilirNetBakiye < kuryeAltLimit
                ? ` • Kalan ${(kuryeAltLimit - cekilebilirNetBakiye).toLocaleString('tr-TR')} ₺`
                : ' • Sınıra ulaşıldı'}
            </span>
          </p>
        </div>

        {/* Bugün Teslim Edilen & Kazanç */}
        <div className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-300">Teslimat Kazancı</span>
            <div className="w-8 h-8 rounded-xl bg-purple-900/40 text-purple-300 flex items-center justify-center">
              <Bike className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white mt-2">
            {bugunKazanc.toLocaleString('tr-TR')} ₺
          </div>
          <p className="text-[10px] text-gray-400 mt-1">
            {tamamlananTeslimatSayisi} Paket Teslim Edildi (Taban {tabanKuryeUcreti} ₺ / Paket)
          </p>
        </div>

        {/* Toplam Kazanılan Prim */}
        <div className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-300">Toplam Kazanılan Prim</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-400 mt-2">
            {toplamHakEdilen.toLocaleString('tr-TR')} ₺
          </div>
          <p className="text-[10px] text-gray-400 mt-1">{tamamlananTeslimatSayisi} Paket teslimatı yapıldı</p>
        </div>

        {/* Bugüne Kadar Ödenen */}
        <div className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-300">Hesabıma Yatan Toplam</span>
            <div className="w-8 h-8 rounded-xl bg-purple-900/40 text-purple-300 flex items-center justify-center">
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-200 mt-2">
            {odenenToplam.toLocaleString('tr-TR')} ₺
          </div>
          <p className="text-[10px] text-gray-400 mt-1">
            Bekleyen: <strong className="text-amber-300">{bekleyenToplam.toLocaleString('tr-TR')} ₺</strong>
          </p>
        </div>
      </div>

      {/* Sol = IBAN & Çekim Formu, Sağ = Çekim Geçmişi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Sol Kolon (5 Kolon) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Kayıtlı Banka & IBAN Kartı */}
          <div className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-400" />
                <h4 className="text-xs font-bold text-white">Kayıtlı Banka & IBAN Bilgim</h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (ibanDuzenlemeModu) {
                    ibanKaydet();
                  } else {
                    setIbanDuzenlemeModu(true);
                  }
                }}
                className="text-[11px] text-amber-400 hover:underline font-bold cursor-pointer"
              >
                {ibanDuzenlemeModu ? 'Kaydet' : 'Değiştir'}
              </button>
            </div>

            {ibanDuzenlemeModu ? (
              <div className="space-y-2.5 pt-1 text-xs">
                <div>
                  <label className="text-gray-400 block text-[10px] mb-1">Hesap Sahibi (Ad Soyad)</label>
                  <input
                    type="text"
                    value={hesapSahibi}
                    onChange={(e) => setHesapSahibi(e.target.value)}
                    className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-gray-400 block text-[10px] mb-1">Banka Adı</label>
                    <input
                      type="text"
                      value={bankaAdi}
                      onChange={(e) => setBankaAdi(e.target.value)}
                      placeholder="Örn: İş Bankası"
                      className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 block text-[10px] mb-1">Şube</label>
                    <input
                      type="text"
                      defaultValue="Afyon Anıt Şubesi"
                      className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-gray-400 block text-[10px] mb-1">TCKN / Vergi No (Banka & Makbuz için Zorunlu) *</label>
                  <input
                    type="text"
                    maxLength={11}
                    value={tcknVkn}
                    onChange={(e) => setTcknVkn(e.target.value.replace(/\D/g, ''))}
                    placeholder="11 haneli TC veya 10 haneli VKN"
                    className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2 font-mono text-white outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="text-gray-400 block text-[10px] mb-1">IBAN Numarası</label>
                  <input
                    type="text"
                    value={iban}
                    onChange={(e) => setIban(e.target.value)}
                    placeholder="TR00 0000 0000..."
                    className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2 font-mono text-emerald-300 font-bold outline-none focus:border-emerald-400"
                  />
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#140616] border border-purple-900/50 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">Hesap Sahibi:</span>
                  <span className="font-bold text-white">{hesapSahibi}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">TCKN / VKN:</span>
                  <span className={`font-mono font-bold ${tcknVkn ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {tcknVkn || 'Girilmedi'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">Banka:</span>
                  <span className="font-semibold text-purple-200">{bankaAdi}</span>
                </div>
                <div className="pt-1 border-t border-purple-900/40 flex items-center justify-between text-xs">
                  <span className="text-gray-400">IBAN:</span>
                  <span className="font-mono text-emerald-400 font-bold tracking-wider">{iban}</span>
                </div>
              </div>
            )}
          </div>

          {/* Çekim Talebi Gönderme Formu */}
          <form onSubmit={talepGonder} className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
                <h4 className="text-xs font-bold text-white">Primimi Banka Hesabıma Çek</h4>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                Alt Sınır: {kuryeAltLimit.toLocaleString('tr-TR')} ₺
              </span>
            </div>

            {islemBasarili && (
              <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500 text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Kurye çekim talebiniz muhasebeye iletildi. Gün içinde hesabınıza aktarılacaktır.</span>
              </div>
            )}

            {hataMesaji && (
              <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500 text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{hataMesaji}</span>
              </div>
            )}

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] text-gray-300 font-semibold">Çekilecek Tutar (₺)</label>
                <button
                  type="button"
                  onClick={() => setCekimTutari(cekilebilirNetBakiye)}
                  className="text-[10px] text-emerald-400 font-bold hover:underline cursor-pointer"
                >
                  Tüm Bakiyeyi Çek ({cekilebilirNetBakiye} ₺)
                </button>
              </div>
              <div className="relative">
                <input
                  type="number"
                  min={kuryeAltLimit}
                  max={cekilebilirNetBakiye}
                  value={cekimTutari}
                  onChange={(e) => {
                    setCekimTutari(e.target.value ? Number(e.target.value) : '');
                    setHataMesaji('');
                  }}
                  placeholder={`Min. ${kuryeAltLimit} ₺`}
                  className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2.5 text-white font-bold text-sm outline-none focus:border-emerald-400 pl-8"
                />
                <span className="absolute left-3 top-2.5 text-emerald-400 font-bold">₺</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={cekilebilirNetBakiye <= 0 || cekilebilirNetBakiye < kuryeAltLimit}
              className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg ${
                cekilebilirNetBakiye > 0 && cekilebilirNetBakiye >= kuryeAltLimit
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-purple-950 shadow-emerald-500/20'
                  : 'bg-rose-950/60 text-rose-300 cursor-not-allowed border border-rose-700/60'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {cekilebilirNetBakiye < kuryeAltLimit
                  ? `Minimum Çekim Tutarı ${kuryeAltLimit.toLocaleString('tr-TR')} ₺`
                  : cekilebilirNetBakiye <= 0
                  ? 'Çekilebilir Bakiye Bulunmuyor'
                  : 'Kurye Hakediş Çekim Talebi Ver'}
              </span>
            </button>
          </form>
        </div>

        {/* Sağ Kolon: Hakediş & Çekim Geçmişi (7 Kolon) */}
        <div className="lg:col-span-7">
          <div className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646] h-full flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-purple-300" />
                <h4 className="text-xs font-bold text-white">Hakediş & Çekim Hareketleri</h4>
              </div>
              <div className="flex items-center gap-1 bg-[#120614] p-1 rounded-xl border border-purple-900/60 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setSagSekme('talepler')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${sagSekme === 'talepler' ? 'bg-emerald-500 text-purple-950' : 'text-gray-400 hover:text-white'}`}
                >
                  Talepler ({kuryeTalepleri.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSagSekme('defter')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${sagSekme === 'defter' ? 'bg-emerald-500 text-purple-950' : 'text-gray-400 hover:text-white'}`}
                >
                  Defter ({hareketler.length})
                </button>
              </div>
            </div>

            {sagSekme === 'defter' ? (
              hareketler.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-gray-400">
                  <Wallet className="w-10 h-10 text-purple-800 mb-2" />
                  <p className="text-xs font-bold text-white">Henüz hakediş defteri kaydınız bulunmuyor.</p>
                  <p className="text-[11px] mt-0.5">PIN ile teslimat onaylandıkça kazançlarınız otomatik buraya işlenir.</p>
                </div>
              ) : (
                <div className="space-y-2.5 overflow-y-auto max-h-[380px] pr-1">
                  {hareketler.map((h) => (
                    <div key={h.id} className="p-3 rounded-xl bg-[#140616] border border-purple-900/60 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{h.aciklama}</div>
                        <div className="text-[10px] text-gray-400 mt-0.5">
                          {h.hareket_tipi === 'siparis_hakedis' ? 'Teslimat Hakedişi' : h.hareket_tipi === 'odeme_cikisi' ? 'Banka Ödeme Çıkışı' : 'İptal Kesintisi'}
                        </div>
                      </div>
                      <span className={`font-black text-sm shrink-0 ${h.yon === 'giris' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {h.yon === 'giris' ? '+' : '-'}{Number(h.net_tutar).toLocaleString('tr-TR')} ₺
                      </span>
                    </div>
                  ))}
                </div>
              )
            ) : kuryeTalepleri.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-gray-400">
                <Wallet className="w-10 h-10 text-purple-800 mb-2" />
                <p className="text-xs font-bold text-white">Henüz çekim talebi oluşturmadınız.</p>
                <p className="text-[11px] mt-0.5">Bakiyeniz {kuryeAltLimit} ₺'ye ulaştığında banka hesabınıza çekim yapabilirsiniz.</p>
              </div>
            ) : (
              <div className="space-y-2.5 overflow-y-auto max-h-[380px] pr-1">
                {kuryeTalepleri.map((talep) => (
                  <div
                    key={talep.id}
                    className="p-3 rounded-xl bg-[#140616] border border-purple-900/60 hover:border-purple-700 transition-all flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-white text-sm">
                          {talep.tutar.toLocaleString('tr-TR')} ₺
                        </span>
                        {talep.durum === 'odendi' && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Ödendi / Hesaba Geçti</span>
                          </span>
                        )}
                        {talep.durum === 'beklemede' && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>Onay Bekliyor</span>
                          </span>
                        )}
                        {talep.durum === 'reddedildi' && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-bold flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            <span>Reddedildi</span>
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-gray-400 truncate">
                        {talep.banka_adi} • <span className="font-mono text-gray-300">{talep.iban.slice(0, 14)}...</span>
                      </div>

                      {talep.dekont_notu && (
                        <div className="text-[10px] text-emerald-300/90 bg-emerald-950/40 px-2 py-1 rounded-lg border border-emerald-900/40">
                          {talep.dekont_notu}
                        </div>
                      )}
                    </div>

                    <div className="text-right text-[10px] text-gray-400 shrink-0">
                      <div>Talep: {talep.talep_tarihi}</div>
                      {talep.odeme_tarihi && (
                        <div className="text-emerald-400 font-semibold mt-0.5">Ödeme: {talep.odeme_tarihi}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
