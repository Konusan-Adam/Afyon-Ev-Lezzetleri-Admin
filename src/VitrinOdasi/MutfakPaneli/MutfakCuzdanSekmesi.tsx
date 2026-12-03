import React, { useState } from 'react';
import {
  Wallet,
  CreditCard,
  Building,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  Percent,
  Coins,
  ShieldCheck,
  Send
} from 'lucide-react';
import { useCanliHakedisTalepleri } from '@/src/MalzemeCekmeceleri/useCanliHakedisTalepleri';
import { HakedisCekimTalebi } from '@/src/veritabani/GercekVeriYardimcisi';
import { ibanGecerliMi, ibanFormatla, tcknVknGecerliMi } from '@/src/MalzemeCekmeceleri/Finans/ibanVeKimlikDogrulama';
import { useHakedisLimitleri } from '@/src/MalzemeCekmeceleri/Finans/hakedisLimitServisi';
import { useCanliHakedisHareketleri } from '@/src/MalzemeCekmeceleri/Finans/useCanliHakedisHareketleri';
import { useKomisyonYonetimi } from '@/src/MalzemeCekmeceleri/useKomisyonYonetimi';

interface MutfakCuzdanSekmesiProps {
  mutfakId: string;
  mutfakAdi: string;
  toplamSatisTutari: number;
}

export const MutfakCuzdanSekmesi: React.FC<MutfakCuzdanSekmesiProps> = ({
  mutfakId,
  mutfakAdi,
  toplamSatisTutari,
}) => {
  const { talepler, yeniTalepOlustur } = useCanliHakedisTalepleri();
  const { limitler } = useHakedisLimitleri();
  const { hareketler, bakiyeOzeti } = useCanliHakedisHareketleri(mutfakId, 'mutfak');
  const { ayarlar, komisyonHesapla, girisUcretiBilgisi } = useKomisyonYonetimi();
  const mutfakAltLimit = limitler.mutfakAltLimit;
  const [sagSekme, setSagSekme] = useState<'talepler' | 'defter'>('talepler');

  // IBAN & Kimlik Bilgileri (Aşçı ilk defa girdiğinde saklanır)
  const [hesapSahibi, setHesapSahibi] = useState('Zehra Çelik');
  const [tcknVkn, setTcknVkn] = useState('');
  const [bankaAdi, setBankaAdi] = useState('Ziraat Bankası');
  const [iban, setIban] = useState('TR32 0001 0001 2345 6789 0000 01');
  const [ibanDuzenlemeModu, setIbanDuzenlemeModu] = useState(false);

  // Çekim Talebi Formu
  const [cekimTutari, setCekimTutari] = useState<number | ''>('');
  const [islemBasarili, setIslemBasarili] = useState(false);
  const [hataMesaji, setHataMesaji] = useState('');
  const [guncellemeSayaci, setGuncellemeSayaci] = useState(0);

  // Kalıcı Hakediş Defterinden (veya mevcut sipariş cirosundan) gerçek hesaplama
  const defterGirisleri = hareketler.filter((h) => h.hareket_tipi === 'siparis_hakedis');
  const defterBrut = defterGirisleri.reduce((acc, h) => acc + Number(h.brut_tutar || 0), 0);
  const defterKomisyon = defterGirisleri.reduce((acc, h) => acc + Number(h.komisyon_tutari || 0), 0);

  const aktifKural =
    ayarlar.find((a) => a.tip === 'mutfak' && a.hedefId === mutfakId && a.aktif_mi) ||
    ayarlar.find((a) => a.tip === 'genel' && a.aktif_mi);
  const gecerliKomisyonOrani = aktifKural ? aktifKural.oran : 10;
  const girisUcretiDetay = girisUcretiBilgisi(mutfakId);

  const brutSatis = defterBrut > 0 ? Math.round(defterBrut) : Math.max(0, Math.round(toplamSatisTutari || 0));
  const hesaplananTahmini = komisyonHesapla(mutfakId, brutSatis);
  const platformKomisyonu =
    defterGirisleri.length > 0
      ? Math.round(defterKomisyon)
      : aktifKural
      ? Math.round(hesaplananTahmini.komisyonTutari + hesaplananTahmini.platformBedeli)
      : Math.round((brutSatis * gecerliKomisyonOrani) / 100);
  const toplamHakEdilenNet = bakiyeOzeti.netHakEdilen > 0 ? Math.round(bakiyeOzeti.netHakEdilen) : Math.max(0, brutSatis - platformKomisyonu);

  // Mutfak talepleri
  const mutfakTalepleri = talepler.filter(t => t.mutfak_id === mutfakId);
  const talepOdenenToplam = mutfakTalepleri
    .filter(t => t.durum === 'odendi')
    .reduce((acc, t) => acc + t.tutar, 0);
  const odenenToplam = Math.max(Math.round(bakiyeOzeti.odenenCikis), talepOdenenToplam);
  const bekleyenToplam = mutfakTalepleri
    .filter(t => t.durum === 'beklemede')
    .reduce((acc, t) => acc + t.tutar, 0);

  const cekilebilirNetBakiye = Math.max(0, toplamHakEdilenNet - girisUcretiDetay.kesilecekTutar - odenenToplam - bekleyenToplam);

  const talepGonder = async (e: React.FormEvent) => {
    e.preventDefault();
    setHataMesaji('');

    if (!cekimTutari || Number(cekimTutari) <= 0) {
      setHataMesaji('Lütfen geçerli bir çekim tutarı yazınız.');
      return;
    }
    if (Number(cekimTutari) < mutfakAltLimit) {
      setHataMesaji(`Minimum para çekim tutarı ${mutfakAltLimit} ₺'dir.`);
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
      setHataMesaji(`Resmi pusula ve banka EFT için geçerli TCKN/VKN giriniz: ${kimlikSonuc.hata}`);
      return;
    }

    await yeniTalepOlustur({
      id: `hak-${Date.now()}`,
      rol_tipi: 'mutfak',
      mutfak_id: mutfakId,
      mutfak_adi: mutfakAdi,
      tutar: Number(cekimTutari),
      iban: ibanFormatla(iban),
      hesap_sahibi: hesapSahibi.trim(),
      tckn_vkn: tcknVkn.replace(/\D/g, ''),
      banka_adi: bankaAdi.trim(),
      durum: 'beklemede',
      talep_tarihi: new Date().toLocaleString('tr-TR'),
      aciklama: `${mutfakAdi} çekim talebi`
    });

    setCekimTutari('');
    setIslemBasarili(true);
    setGuncellemeSayaci(s => s + 1);
    setTimeout(() => setIslemBasarili(false), 4000);
  };

  return (
    <div className="space-y-6 animate-fadeIn text-white">
      {/* 4 Ana Finansal Özet Kartı */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Çekilebilir Bakiye */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/20 via-[#260C2B] to-[#180A1F] border border-amber-500/40 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-200">Çekilebilir Net Bakiye</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-400 mt-2">
            {cekilebilirNetBakiye.toLocaleString('tr-TR')} ₺
          </div>
          <p className="text-[10px] text-amber-200/70 mt-1 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            <span>
              Çekim Alt Limiti: <strong className="text-white">{mutfakAltLimit.toLocaleString('tr-TR')} ₺</strong>
              {cekilebilirNetBakiye < mutfakAltLimit
                ? ` • Kalan ${(mutfakAltLimit - cekilebilirNetBakiye).toLocaleString('tr-TR')} ₺`
                : ' • Sınıra ulaşıldı'}
            </span>
          </p>
        </div>

        {/* Toplam Brüt Satış */}
        <div className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-300">Toplam Brüt Ciro</span>
            <div className="w-8 h-8 rounded-xl bg-purple-900/40 text-purple-300 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white mt-2">
            {brutSatis.toLocaleString('tr-TR')} ₺
          </div>
          <p className="text-[10px] text-gray-400 mt-1">Siparişlerden oluşan toplam ciro</p>
        </div>

        {/* Platform Komisyonu */}
        <div className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-300">Platform Hizmet Bedeli (%{gecerliKomisyonOrani})</span>
            <div className="w-8 h-8 rounded-xl bg-purple-900/40 text-purple-300 flex items-center justify-center">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-300 mt-2">
            -{platformKomisyonu.toLocaleString('tr-TR')} ₺
          </div>
          <p className="text-[10px] text-gray-400 mt-1">
            {girisUcretiDetay.girisUcreti > 0
              ? `Giriş Ücreti: ${girisUcretiDetay.girisUcreti.toLocaleString('tr-TR')} ₺ (${
                  girisUcretiDetay.durum === 'odendi'
                    ? 'Ödendi'
                    : girisUcretiDetay.durum === 'muaf'
                    ? 'Muaf'
                    : 'Hakedişten Kesilecek'
                })`
              : 'Sunucu, kurye & müşteri hizmetleri'}
          </p>
        </div>

        {/* Bugüne Kadar Ödenen */}
        <div className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-300">Ödenen Toplam</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-400 mt-2">
            {odenenToplam.toLocaleString('tr-TR')} ₺
          </div>
          <p className="text-[10px] text-gray-400 mt-1">
            Bekleyen: <strong className="text-amber-300">{bekleyenToplam.toLocaleString('tr-TR')} ₺</strong>
          </p>
        </div>
      </div>

      {/* İki Kolonlu Alt Düzen: Sol = Para Çekme & IBAN, Sağ = Çekim Geçmişi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Sol Alan: IBAN & Çekim Talebi Formu (5 Kolon) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Kayıtlı Banka & IBAN Kartı */}
          <div className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-bold text-white">Kayıtlı Banka & IBAN Bilgisi</h4>
              </div>
              <button
                type="button"
                onClick={() => setIbanDuzenlemeModu(!ibanDuzenlemeModu)}
                className="text-[11px] text-amber-400 hover:underline font-bold cursor-pointer"
              >
                {ibanDuzenlemeModu ? 'Tamam' : 'Değiştir'}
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
                    className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-gray-400 block text-[10px] mb-1">Banka Adı</label>
                    <input
                      type="text"
                      value={bankaAdi}
                      onChange={(e) => setBankaAdi(e.target.value)}
                      placeholder="Örn: Ziraat Bankası"
                      className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 block text-[10px] mb-1">Şube / İl</label>
                    <input
                      type="text"
                      defaultValue="Afyonkarahisar Merkez"
                      className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-gray-400 block text-[10px] mb-1">TCKN / Vergi No (Banka & Pusula için Zorunlu) *</label>
                  <input
                    type="text"
                    maxLength={11}
                    value={tcknVkn}
                    onChange={(e) => setTcknVkn(e.target.value.replace(/\D/g, ''))}
                    placeholder="11 haneli TC veya 10 haneli VKN"
                    className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2 font-mono text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="text-gray-400 block text-[10px] mb-1">IBAN Numarası</label>
                  <input
                    type="text"
                    value={iban}
                    onChange={(e) => setIban(e.target.value)}
                    placeholder="TR00 0000 0000..."
                    className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2 font-mono text-amber-300 font-bold outline-none focus:border-amber-400"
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
                    {tcknVkn || 'Girilmedi (Değiştir ile ekleyin)'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">Banka:</span>
                  <span className="font-semibold text-purple-200">{bankaAdi}</span>
                </div>
                <div className="pt-1 border-t border-purple-900/40 flex items-center justify-between text-xs">
                  <span className="text-gray-400">IBAN:</span>
                  <span className="font-mono text-amber-400 font-bold tracking-wider">{iban}</span>
                </div>
              </div>
            )}
          </div>

          {/* Çekim Talebi Oluşturma Formu */}
          <form onSubmit={talepGonder} className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
                <h4 className="text-xs font-bold text-white">Banka Hesabıma Para Aktar</h4>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[10px] font-bold text-amber-300">
                Alt Sınır: {mutfakAltLimit.toLocaleString('tr-TR')} ₺
              </span>
            </div>

            {islemBasarili && (
              <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500 text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Çekim talebiniz Afyon muhasebe masasına iletildi. 24 saat içinde hesabınıza aktarılacaktır.</span>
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
                  className="text-[10px] text-amber-400 font-bold hover:underline cursor-pointer"
                >
                  Tüm Bakiyeyi Çek ({cekilebilirNetBakiye} ₺)
                </button>
              </div>
              <div className="relative">
                <input
                  type="number"
                  min={mutfakAltLimit}
                  max={cekilebilirNetBakiye}
                  value={cekimTutari}
                  onChange={(e) => {
                    setCekimTutari(e.target.value ? Number(e.target.value) : '');
                    setHataMesaji('');
                  }}
                  placeholder={`Min. ${mutfakAltLimit} ₺`}
                  className="w-full bg-[#120614] border border-purple-900 rounded-xl px-3 py-2.5 text-white font-bold text-sm outline-none focus:border-amber-400 pl-8"
                />
                <span className="absolute left-3 top-2.5 text-amber-400 font-bold">₺</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={cekilebilirNetBakiye <= 0 || cekilebilirNetBakiye < mutfakAltLimit}
              className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg ${
                cekilebilirNetBakiye > 0 && cekilebilirNetBakiye >= mutfakAltLimit
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-purple-950 shadow-emerald-500/20'
                  : 'bg-rose-950/60 text-rose-300 cursor-not-allowed border border-rose-700/60'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {cekilebilirNetBakiye < mutfakAltLimit
                  ? `Minimum Çekim Tutarı ${mutfakAltLimit.toLocaleString('tr-TR')} ₺`
                  : cekilebilirNetBakiye <= 0
                  ? 'Çekilebilir Bakiye Bulunmuyor'
                  : 'Hakediş Çekim Talebi Oluştur'}
              </span>
            </button>
          </form>
        </div>

        {/* Sağ Alan: Geçmiş Hakediş ve Ödeme Listesi (7 Kolon) */}
        <div className="lg:col-span-7">
          <div className="p-4 rounded-2xl bg-[#1D0A20] border border-[#3E1646] h-full flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-purple-300" />
                <h4 className="text-xs font-bold text-white">Hakediş & Çekim Geçmişi</h4>
              </div>
              <div className="flex items-center gap-1 bg-[#120614] p-1 rounded-xl border border-purple-900/60 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setSagSekme('talepler')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${sagSekme === 'talepler' ? 'bg-amber-500 text-purple-950' : 'text-gray-400 hover:text-white'}`}
                >
                  Talepler ({mutfakTalepleri.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSagSekme('defter')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${sagSekme === 'defter' ? 'bg-amber-500 text-purple-950' : 'text-gray-400 hover:text-white'}`}
                >
                  Defter ({hareketler.length})
                </button>
              </div>
            </div>

            {sagSekme === 'defter' ? (
              hareketler.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-gray-400">
                  <Wallet className="w-10 h-10 text-purple-800 mb-2" />
                  <p className="text-xs font-bold text-white">Henüz kalıcı hakediş hareketi yok.</p>
                  <p className="text-[11px] mt-0.5">Siparişler teslim edildikçe veya ödeme yapıldıkça burada listelenir.</p>
                </div>
              ) : (
                <div className="space-y-2.5 overflow-y-auto max-h-[380px] pr-1">
                  {hareketler.map((h) => (
                    <div key={h.id} className="p-3 rounded-xl bg-[#140616] border border-purple-900/60 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{h.aciklama}</div>
                        <div className="text-[10px] text-gray-400 mt-0.5">
                          {h.hareket_tipi === 'siparis_hakedis' ? `Brüt ${h.brut_tutar} ₺ • Komisyon -${h.komisyon_tutari || 0} ₺` : h.hareket_tipi === 'odeme_cikisi' ? 'Banka Ödeme Çıkışı' : 'İptal Kesintisi'}
                        </div>
                      </div>
                      <span className={`font-black text-sm shrink-0 ${h.yon === 'giris' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {h.yon === 'giris' ? '+' : '-'}{Number(h.net_tutar).toLocaleString('tr-TR')} ₺
                      </span>
                    </div>
                  ))}
                </div>
              )
            ) : mutfakTalepleri.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-gray-400">
                <Wallet className="w-10 h-10 text-purple-800 mb-2" />
                <p className="text-xs font-bold text-white">Henüz çekim talebi oluşturulmadı.</p>
                <p className="text-[11px] mt-0.5">Bakiyeniz {mutfakAltLimit} ₺'ye ulaştığında banka hesabınıza çekim yapabilirsiniz.</p>
              </div>
            ) : (
              <div className="space-y-2.5 overflow-y-auto max-h-[380px] pr-1">
                {mutfakTalepleri.map((talep) => (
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
