import React, { useState, useMemo } from 'react';
import { turkiyeTarihSaatBicimlendir } from '@/src/MalzemeCekmeceleri/Yardimcilar/turkiyeTarihYardimcisi';
import {
  PhoneCall,
  Store,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  PhoneForwarded,
  Search,
  Trash2,
  ShoppingBag,
  Copy,
  Check,
  TrendingDown,
  Layers,
  Sparkles
} from 'lucide-react';
import {
  useCanliKacirilanSiparisler,
  KacirilanSiparis,
  KacirilanSiparisDurumu
} from '@/src/MalzemeCekmeceleri/useCanliKacirilanSiparisler';

export const YonetimKacirilanSiparisler: React.FC = () => {
  const { talepler, yukleniyor, durumGuncelle, talepSil } = useCanliKacirilanSiparisler();
  const [aramaMetni, setAramaMetni] = useState('');
  const [seciliFiltre, setSeciliFiltre] = useState<'hepsi' | KacirilanSiparisDurumu>('hepsi');
  const [kopyalananTel, setKopyalananTel] = useState<string | null>(null);
  const [silinecekTalep, setSilinecekTalep] = useState<KacirilanSiparis | null>(null);

  const filtrelenmisTalepler = useMemo(() => {
    return talepler.filter((talep) => {
      if (seciliFiltre !== 'hepsi' && talep.durum !== seciliFiltre) {
        return false;
      }
      if (!aramaMetni.trim()) return true;
      const aranan = aramaMetni.toLocaleLowerCase('tr-TR');
      const ad = (talep.musteri_adi || '').toLocaleLowerCase('tr-TR');
      const tel = (talep.musteri_telefon || '').toLocaleLowerCase('tr-TR');
      const mahalle = (talep.mahalle || '').toLocaleLowerCase('tr-TR');
      const mutfak = (talep.mutfak_adi || '').toLocaleLowerCase('tr-TR');
      const sube = (talep.sube_adi || '').toLocaleLowerCase('tr-TR');
      return ad.includes(aranan) || tel.includes(aranan) || mahalle.includes(aranan) || mutfak.includes(aranan) || sube.includes(aranan);
    });
  }, [talepler, seciliFiltre, aramaMetni]);

  const istatistikler = useMemo(() => {
    const toplam = talepler.length;
    const yeni = talepler.filter((t) => t.durum === 'yeni').length;
    const incelendi = talepler.filter((t) => t.durum === 'incelendi').length;
    const donusYapildi = talepler.filter((t) => t.durum === 'donus_yapildi').length;
    const toplamCiro = talepler.reduce((top, t) => top + (Number(t.toplam_tutar) || 0), 0);
    return { toplam, yeni, incelendi, donusYapildi, toplamCiro };
  }, [talepler]);

  const telefonKopyala = (tel: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(tel);
      setKopyalananTel(tel);
      setTimeout(() => setKopyalananTel(null), 2000);
    }
  };

  const tarihFormatla = (tarihStr?: string) => {
    if (!tarihStr) return 'Tarih Yok';
    return turkiyeTarihSaatBicimlendir(
      tarihStr,
      {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      },
      tarihStr
    );
  };

  return (
    <div className="space-y-6">
      {/* Üst Bilgilendirme ve Uyarı Kutusu */}
      <div className="bg-gradient-to-r from-amber-950/40 via-[#23092A] to-purple-950/40 border border-amber-500/40 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <TrendingDown className="w-5 h-5" />
              </span>
              <h2 className="text-lg font-bold text-white tracking-wide">
                Test Modunda Kaçırılan Müşteri Siparişleri ve Sıcak Talepler
              </h2>
            </div>
            <p className="text-xs text-amber-200/80 max-w-2xl leading-relaxed">
              Bu ekran, üstteki test ve uyarı bandı açıkken sepetinde &ldquo;Siparişi Onayla&rdquo;ya basan müşterilerin
              gerçek satın alma niyetlerini anlık listeler. Müşteriyi doğrudan arayarak test aşamasında olduğunuzu bildirebilir
              veya özel ikram/ön sipariş fırsatına dönüştürebilirsiniz.
            </p>
          </div>

          <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-900/60 border border-purple-700/60 text-purple-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Canlı MariaDB Dinleniyor (8 sn)
            </span>
          </div>
        </div>

        {/* İstatistik Çubukları */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-5 pt-4 border-t border-purple-900/50">
          <div className="bg-[#120316]/80 p-3 rounded-xl border border-purple-900/40">
            <span className="text-[11px] text-gray-400 font-medium block">Toplam Talep</span>
            <span className="text-lg font-extrabold text-white">{istatistikler.toplam}</span>
          </div>
          <div className="bg-[#120316]/80 p-3 rounded-xl border border-amber-500/30">
            <span className="text-[11px] text-amber-400 font-medium block">Bekleyen / Yeni</span>
            <span className="text-lg font-extrabold text-amber-400">{istatistikler.yeni}</span>
          </div>
          <div className="bg-[#120316]/80 p-3 rounded-xl border border-sky-500/30">
            <span className="text-[11px] text-sky-400 font-medium block">İncelendi</span>
            <span className="text-lg font-extrabold text-sky-400">{istatistikler.incelendi}</span>
          </div>
          <div className="bg-[#120316]/80 p-3 rounded-xl border border-emerald-500/30">
            <span className="text-[11px] text-emerald-400 font-medium block">Dönüş Yapıldı</span>
            <span className="text-lg font-extrabold text-emerald-400">{istatistikler.donusYapildi}</span>
          </div>
          <div className="bg-[#120316]/80 p-3 rounded-xl border border-purple-500/30 col-span-2 sm:col-span-1">
            <span className="text-[11px] text-purple-300 font-medium block">Kaçırılan Sepet Tutarı</span>
            <span className="text-lg font-extrabold text-amber-300">₺{istatistikler.toplamCiro.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Arama ve Filtre Kontrolleri */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Durum Sekmeleri */}
        <div className="flex items-center gap-1.5 p-1 bg-[#180A1F] border border-purple-900/50 rounded-xl overflow-x-auto">
          <button
            type="button"
            onClick={() => setSeciliFiltre('hepsi')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              seciliFiltre === 'hepsi'
                ? 'bg-purple-700 text-white shadow'
                : 'text-gray-400 hover:text-white hover:bg-purple-900/30'
            }`}
          >
            Tümü ({istatistikler.toplam})
          </button>
          <button
            type="button"
            onClick={() => setSeciliFiltre('yeni')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              seciliFiltre === 'yeni'
                ? 'bg-amber-600 text-white shadow'
                : 'text-amber-400 hover:text-amber-300 hover:bg-amber-950/40'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            Yeni ({istatistikler.yeni})
          </button>
          <button
            type="button"
            onClick={() => setSeciliFiltre('incelendi')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              seciliFiltre === 'incelendi'
                ? 'bg-sky-600 text-white shadow'
                : 'text-sky-400 hover:text-sky-300 hover:bg-sky-950/40'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            İncelendi ({istatistikler.incelendi})
          </button>
          <button
            type="button"
            onClick={() => setSeciliFiltre('donus_yapildi')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              seciliFiltre === 'donus_yapildi'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/40'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Dönüş Yapıldı ({istatistikler.donusYapildi})
          </button>
        </div>

        {/* Canlı Arama Input */}
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="w-4 h-4 text-purple-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={aramaMetni}
            onChange={(e) => setAramaMetni(e.target.value)}
            placeholder="Müşteri adı, tel, mahalle veya mutfak..."
            className="w-full bg-[#180A1F] border border-purple-900/60 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/70"
          />
          {aramaMetni && (
            <button
              type="button"
              onClick={() => setAramaMetni('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white text-xs cursor-pointer"
            >
              Temizle
            </button>
          )}
        </div>
      </div>

      {/* Sipariş Talep Kartları Listesi */}
      {yukleniyor && talepler.length === 0 ? (
        <div className="p-12 text-center text-purple-300 bg-[#14061A] border border-purple-900/40 rounded-2xl">
          <div className="animate-spin w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-sm">Kaçırılan sipariş kayıtları yükleniyor...</p>
        </div>
      ) : filtrelenmisTalepler.length === 0 ? (
        <div className="p-12 text-center text-gray-400 bg-[#14061A] border border-purple-900/40 rounded-2xl">
          <ShoppingBag className="w-12 h-12 text-purple-500/40 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white mb-1">Kayıt Bulunamadı</h3>
          <p className="text-xs text-gray-400 max-w-md mx-auto">
            {aramaMetni || seciliFiltre !== 'hepsi'
              ? 'Arama kriterlerinize uygun kaçırılan sipariş talebi bulunamadı.'
              : 'Şu anda test modunda onay butonuna basan kayıtlı müşteri talebi bulunmamaktadır.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtrelenmisTalepler.map((talep) => {
            const telefonTemiz = (talep.musteri_telefon || '').replace(/[^\d+]/g, '');
            const aranabilirTel = telefonTemiz.startsWith('+') ? telefonTemiz : `tel:${telefonTemiz}`;

            return (
              <div
                key={talep.id}
                className={`rounded-2xl p-4 sm:p-5 border transition-all ${
                  talep.durum === 'yeni'
                    ? 'bg-gradient-to-br from-[#1C0A24] to-[#120317] border-amber-500/50 shadow-md ring-1 ring-amber-500/20'
                    : talep.durum === 'incelendi'
                    ? 'bg-[#15071C] border-sky-500/30'
                    : 'bg-[#130518] border-purple-900/50 opacity-90'
                }`}
              >
                {/* Kart Başlığı */}
                <div className="flex items-start justify-between gap-3 mb-3 pb-3 border-b border-purple-900/40">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-white tracking-wide">
                        {talep.musteri_adi || 'İsimsiz Müşteri'}
                      </h3>
                      {talep.durum === 'yeni' && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[10px] font-black uppercase tracking-wider animate-pulse">
                          YENİ TALEP
                        </span>
                      )}
                      {talep.durum === 'incelendi' && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-400 border border-sky-500/40 text-[10px] font-bold">
                          İNCELENDİ
                        </span>
                      )}
                      {talep.durum === 'donus_yapildi' && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold">
                          DÖNÜŞ YAPILDI
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-1">
                      <Clock className="w-3 h-3 text-purple-400" />
                      <span>{tarihFormatla(talep.olusturma_tarihi)}</span>
                      {talep.odeme_yontemi && (
                        <span className="text-purple-300">• Ödeme: {talep.odeme_yontemi}</span>
                      )}
                    </div>
                  </div>

                  {/* Silme Butonu */}
                  <button
                    type="button"
                    onClick={() => setSilinecekTalep(talep)}
                    className="p-1.5 text-gray-500 hover:text-rose-400 hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer"
                    title="Kaydı Sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Müşteri İletişim ve Konum Bilgileri */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                  {/* Telefon ile Arama */}
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#200A2C] border border-purple-800/60">
                    <div className="flex items-center gap-2 min-w-0">
                      <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-xs font-bold text-white truncate">
                        {talep.musteri_telefon || 'Telefon Yok'}
                      </span>
                    </div>
                    {talep.musteri_telefon && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => telefonKopyala(talep.musteri_telefon)}
                          className="p-1 text-gray-400 hover:text-amber-300 transition-colors cursor-pointer"
                          title="Telefonu Kopyala"
                        >
                          {kopyalananTel === talep.musteri_telefon ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <a
                          href={aranabilirTel}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 transition-all shadow cursor-pointer"
                        >
                          <PhoneForwarded className="w-3 h-3" />
                          Ara
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Mutfak / Şube Bilgisi */}
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#200A2C] border border-purple-800/60 min-w-0">
                    <Store className="w-4 h-4 text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-400 block">Mutfak / Şube</span>
                      <span className="text-xs font-semibold text-gray-200 truncate block">
                        {talep.sube_adi ? `[Şube: ${talep.sube_adi}] ` : ''}
                        {talep.mutfak_adi || 'Genel Mutfak'}
                      </span>
                    </div>
                  </div>

                  {/* Mahalle ve Açık Adres Bilgisi */}
                  <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#200A2C] border border-purple-800/60 col-span-1 sm:col-span-2">
                    <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div className="text-xs min-w-0">
                      <span className="font-bold text-amber-200">
                        {talep.mahalle || 'Mahalle Belirtilmedi'}
                      </span>
                      {talep.teslimat_adresi && (
                        <p className="text-[11px] text-gray-300 mt-0.5 break-words">
                          {talep.teslimat_adresi}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Ürün Listesi */}
                <div className="bg-[#100314] rounded-xl p-3 border border-purple-950 mb-4">
                  <div className="flex items-center justify-between text-xs font-bold text-gray-300 mb-2">
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-purple-400" />
                      Sepetteki Ürünler ({talep.urunler?.length || 0})
                    </span>
                    <span className="text-amber-400 font-extrabold text-sm">
                      ₺{(Number(talep.toplam_tutar) || 0).toFixed(2)}
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {talep.urunler && talep.urunler.length > 0 ? (
                      talep.urunler.map((urun, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-[#180620] border border-purple-900/30"
                        >
                          <span className="text-gray-200 font-medium">
                            <span className="text-amber-400 font-bold mr-1.5">{urun.adet}x</span>
                            {urun.baslik}
                          </span>
                          <span className="text-gray-400 font-semibold text-[11px]">
                            ₺{(Number(urun.birim_fiyat) * Number(urun.adet)).toFixed(2)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <span className="text-xs text-gray-500 italic">Ürün detay bilgisi yok</span>
                    )}
                  </div>
                </div>

                {/* Durum Güncelleme Butonları */}
                <div className="flex items-center justify-between pt-2 border-t border-purple-900/40">
                  <span className="text-[11px] text-gray-400 font-medium">Talebin Durumu:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => durumGuncelle(talep.id, 'yeni')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        talep.durum === 'yeni'
                          ? 'bg-amber-500 text-purple-950 font-black shadow'
                          : 'bg-[#220B2F] text-gray-400 hover:text-amber-300'
                      }`}
                    >
                      Yeni
                    </button>
                    <button
                      type="button"
                      onClick={() => durumGuncelle(talep.id, 'incelendi')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        talep.durum === 'incelendi'
                          ? 'bg-sky-500 text-white font-black shadow'
                          : 'bg-[#220B2F] text-gray-400 hover:text-sky-300'
                      }`}
                    >
                      İncelendi
                    </button>
                    <button
                      type="button"
                      onClick={() => durumGuncelle(talep.id, 'donus_yapildi')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        talep.durum === 'donus_yapildi'
                          ? 'bg-emerald-600 text-white font-black shadow'
                          : 'bg-[#220B2F] text-gray-400 hover:text-emerald-300'
                      }`}
                    >
                      Dönüş Yapıldı
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Silme Onay Modalı */}
      {silinecekTalep && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#1A0A1D] border border-rose-500/50 rounded-3xl w-full max-w-sm p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
              <Trash2 className="w-5 h-5" />
              <span>Kaçırılan Sipariş Kaydını Sil</span>
            </div>
            <p className="text-gray-300 leading-relaxed">
              <strong className="text-white">{silinecekTalep.musteri_adi || 'İsimsiz Müşteri'}</strong> kaydını kalıcı olarak silmek istediğinize emin misiniz?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-950">
              <button
                type="button"
                onClick={() => setSilinecekTalep(null)}
                className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = silinecekTalep.id;
                  setSilinecekTalep(null);
                  await talepSil(id);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold cursor-pointer"
              >
                Kaydı Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
