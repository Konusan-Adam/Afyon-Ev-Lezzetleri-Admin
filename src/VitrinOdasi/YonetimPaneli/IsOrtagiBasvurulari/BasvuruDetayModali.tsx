import React, { useState, useEffect } from 'react';
import {
  X,
  Phone,
  MessageCircle,
  Store,
  MapPin,
  ChefHat,
  Save,
  Loader2,
  FileText,
  Mail,
  Award,
  Home,
  Building2,
} from 'lucide-react';
import {
  type IsOrtagiBasvurusu,
  type BasvuruDurumu,
  whatsAppLinkiOlustur,
  aramaLinkiOlustur,
} from '@/src/MalzemeCekmeceleri/IsOrtagiBasvurulari/isOrtagiBasvuruTipleri';
import { BasvuruDurumRozeti } from './BasvuruDurumRozeti';
import { turkiyeTarihSaatBicimlendir } from '@/src/MalzemeCekmeceleri/Yardimcilar/turkiyeTarihYardimcisi';

interface BasvuruDetayModaliProps {
  basvuru: IsOrtagiBasvurusu | null;
  onKapat: () => void;
  onDurumGuncelle: (
    basvuruKodu: string,
    durum: BasvuruDurumu,
    adminNotu: string,
    belgeId?: string
  ) => Promise<{ basarili: boolean; mesaj: string }>;
  guncelleniyor: boolean;
}

export const BasvuruDetayModali: React.FC<BasvuruDetayModaliProps> = ({
  basvuru,
  onKapat,
  onDurumGuncelle,
  guncelleniyor,
}) => {
  const [seciliDurum, setSeciliDurum] = useState<BasvuruDurumu>(basvuru?.durum || 'bekliyor');
  const [adminNotu, setAdminNotu] = useState<string>(basvuru?.admin_notu || '');
  const [bildirim, setBildirim] = useState<{ tip: 'basarili' | 'hata'; metin: string } | null>(
    null
  );

  useEffect(() => {
    if (!basvuru) return;
    setSeciliDurum(basvuru.durum);
    setAdminNotu(basvuru.admin_notu || '');
    setBildirim(null);
  }, [basvuru?.id, basvuru?.basvuru_kodu]);

  if (!basvuru) return null;

  const kaydet = async () => {
    setBildirim(null);
    const sonuc = await onDurumGuncelle(
      basvuru.basvuru_kodu,
      seciliDurum,
      adminNotu,
      basvuru.id
    );

    if (sonuc.basarili) {
      setBildirim({ tip: 'basarili', metin: sonuc.mesaj });
      setTimeout(() => {
        onKapat();
      }, 1200);
    } else {
      setBildirim({ tip: 'hata', metin: sonuc.mesaj });
    }
  };

  const tarihMetni = basvuru.olusturma_tarihi
    ? turkiyeTarihSaatBicimlendir(
        basvuru.olusturma_tarihi,
        { dateStyle: 'medium', timeStyle: 'short' },
        'Bilinmiyor'
      )
    : 'Bilinmiyor';

  const waLink = whatsAppLinkiOlustur(basvuru);
  const telLink = aramaLinkiOlustur(basvuru.telefon);

  const durumSecenekleri: { id: BasvuruDurumu; etiket: string; renk: string }[] = [
    { id: 'bekliyor', etiket: 'Bekliyor', renk: 'hover:border-amber-500' },
    { id: 'iletisime_gecildi', etiket: 'İletişime Geçildi', renk: 'hover:border-sky-500' },
    { id: 'onaylandi', etiket: 'Onaylandı', renk: 'hover:border-emerald-500' },
    { id: 'reddedildi', etiket: 'Reddedildi', renk: 'hover:border-rose-500' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
    >
      <div className="relative w-full max-w-2xl bg-[#180A1F] border border-[#3E1646] rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Üst Başlık */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[#34113B] bg-[#14061A]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
              <ChefHat className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white truncate">
                  {basvuru.ad_soyad}
                </h3>
                <BasvuruDurumRozeti durum={basvuru.durum} />
              </div>
              <p className="text-[11px] text-purple-300 font-mono truncate">
                Başvuru Kodu: {basvuru.basvuru_kodu} • {tarihMetni}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onKapat}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-purple-900/40 transition-colors cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* İçerik */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Hızlı İletişim Butonları */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {telLink ? (
              <a
                href={telLink}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-600/50 text-emerald-300 font-bold text-xs transition-all active:scale-98 shadow-md"
              >
                <Phone className="w-4 h-4 text-emerald-400" />
                <span>Tek Tıkla Ara ({basvuru.telefon})</span>
              </a>
            ) : (
              <span className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gray-900/60 border border-gray-700/50 text-gray-500 font-bold text-xs cursor-not-allowed">
                <Phone className="w-4 h-4" />
                <span>Geçerli Telefon Yok</span>
              </span>
            )}

            {waLink ? (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-green-950/70 hover:bg-green-900 border border-green-600/50 text-green-300 font-bold text-xs transition-all active:scale-98 shadow-md"
              >
                <MessageCircle className="w-4 h-4 text-green-400" />
                <span>WhatsApp'tan Mesaj Yaz</span>
              </a>
            ) : (
              <span className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gray-900/60 border border-gray-700/50 text-gray-500 font-bold text-xs cursor-not-allowed">
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Uygun Değil</span>
              </span>
            )}
          </div>

          {/* Başvuru Bilgileri Izgarası */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-[#1F0A27] border border-[#3E1646] text-xs">
            <div className="flex items-center gap-2.5 text-gray-300">
              <Store className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-[10px] text-purple-300/80 block">İşletme / Mutfak Adı</span>
                <span className="font-semibold text-white">
                  {basvuru.isletme_adi || 'Bireysel Ev Mutfağı'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-gray-300">
              <ChefHat className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-[10px] text-purple-300/80 block">Mutfak & İş Tipi</span>
                <span className="font-semibold text-white">
                  {basvuru.mutfak_tipi || basvuru.basvuru_turu || 'Ev Mutfağı'}
                  {basvuru.basvuru_turu &&
                  basvuru.mutfak_tipi &&
                  basvuru.basvuru_turu !== basvuru.mutfak_tipi
                    ? ` (${basvuru.basvuru_turu})`
                    : ''}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-gray-300">
              <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-[10px] text-purple-300/80 block">İlçe / Mahalle</span>
                <span className="font-semibold text-white">
                  {basvuru.ilce || 'Belirtilmedi'}
                  {basvuru.mahalle ? ` / ${basvuru.mahalle}` : ' • Mahalle belirtilmedi'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-gray-300">
              <Mail className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-[10px] text-purple-300/80 block">E-Posta</span>
                <span className="font-semibold text-white">
                  {basvuru.eposta || 'E-posta belirtilmedi'}
                </span>
              </div>
            </div>

            {basvuru.uzmanlik_alani && (
              <div className="sm:col-span-2 flex items-start gap-2.5 text-gray-300 pt-2 border-t border-[#34113B]">
                <Award className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="text-[10px] text-purple-300/80 block">Uzmanlık Alanları / Menü</span>
                  {Array.isArray(basvuru.uzmanlik_alanlari) && basvuru.uzmanlik_alanlari.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {basvuru.uzmanlik_alanlari.map((alan, idx) => (
                        <span
                          key={`${alan}_${idx}`}
                          className="px-2 py-0.5 rounded-lg bg-[#14061A] border border-amber-500/30 text-amber-200 font-semibold text-[11px]"
                        >
                          {String(alan)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="font-semibold text-white">{basvuru.uzmanlik_alani}</span>
                  )}
                </div>
              </div>
            )}

            {basvuru.ikametgah_adresi && (
              <div className="sm:col-span-2 flex items-start gap-2.5 text-gray-300 pt-2 border-t border-[#34113B]">
                <Home className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="text-[10px] text-purple-300/80 block">İkametgah Adresi</span>
                  <span className="text-gray-200 whitespace-pre-wrap break-words">
                    {basvuru.ikametgah_adresi}
                  </span>
                </div>
              </div>
            )}

            {basvuru.isyeri_adresi && (
              <div className="sm:col-span-2 flex items-start gap-2.5 text-gray-300 pt-2 border-t border-[#34113B]">
                <Building2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="text-[10px] text-purple-300/80 block">İşyeri / Mutfak Adresi</span>
                  <span className="text-gray-200 whitespace-pre-wrap break-words">
                    {basvuru.isyeri_adresi}
                  </span>
                </div>
              </div>
            )}

            {basvuru.adres &&
              basvuru.adres !== basvuru.ikametgah_adresi &&
              basvuru.adres !== basvuru.isyeri_adresi && (
                <div className="sm:col-span-2 flex items-start gap-2.5 text-gray-300 pt-2 border-t border-[#34113B]">
                  <MapPin className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-purple-300/80 block">Açık Adres</span>
                    <span className="text-gray-200 whitespace-pre-wrap break-words">
                      {basvuru.adres}
                    </span>
                  </div>
                </div>
              )}

            {basvuru.aciklama && basvuru.aciklama !== basvuru.notlar && (
              <div className="sm:col-span-2 p-3 rounded-xl bg-[#14061A] border border-purple-900/40 text-purple-100">
                <span className="text-[10px] text-amber-400 font-bold block mb-1">
                  Başvuru Sahibi Açıklaması:
                </span>
                <p className="leading-relaxed whitespace-pre-wrap">{basvuru.aciklama}</p>
              </div>
            )}

            <div className="sm:col-span-2 p-3 rounded-xl bg-[#14061A] border border-sky-900/50 text-sky-100">
              <span className="text-[10px] text-sky-300 font-bold block mb-1">
                Başvuru Notları:
              </span>
              <p className="leading-relaxed whitespace-pre-wrap">
                {basvuru.notlar || 'Başvuru sahibi tarafından ek not girilmedi.'}
              </p>
            </div>
          </div>

          {/* Patron Değerlendirme & Durum Güncelleme */}
          <div className="p-4 rounded-2xl bg-[#1F0A27] border border-[#551461] space-y-3">
            <h4 className="text-xs font-black text-amber-300 flex items-center gap-2">
              <FileText className="w-3.5 h-3.5" />
              <span>Patron Durum & Not Değerlendirmesi</span>
            </h4>

            <div>
              <label className="text-[11px] font-bold text-gray-300 block mb-1.5">
                Başvuru Durumu
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {durumSecenekleri.map((opt) => {
                  const secildi = seciliDurum === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSeciliDurum(opt.id)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                        secildi
                          ? 'bg-amber-500 text-purple-950 border-amber-400 shadow-md font-black'
                          : `bg-[#14061A] text-gray-300 border-[#34113B] ${opt.renk}`
                      }`}
                    >
                      {opt.etiket}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-gray-300 block mb-1.5">
                Patron / Yönetici Değerlendirme Notu (Dahili)
              </label>
              <textarea
                value={adminNotu}
                onChange={(e) => setAdminNotu(e.target.value)}
                placeholder="Örn: Telefonla görüşüldü, mutfak fotoğrafları istendi, hijyen belgesi onaylandı..."
                rows={3}
                className="w-full rounded-xl bg-[#14061A] border border-[#3E1646] p-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            {bildirim && (
              <div
                className={`p-2.5 rounded-xl text-xs font-bold ${
                  bildirim.tip === 'basarili'
                    ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-600/50'
                    : 'bg-rose-950/80 text-rose-300 border border-rose-600/50'
                }`}
              >
                {bildirim.metin}
              </div>
            )}
          </div>
        </div>

        {/* Alt Butonlar */}
        <div className="p-4 sm:p-5 border-t border-[#34113B] bg-[#14061A] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onKapat}
            disabled={guncelleniyor}
            className="px-4 py-2.5 rounded-xl border border-gray-700 text-gray-300 hover:text-white hover:bg-gray-800 text-xs font-bold transition-colors cursor-pointer"
          >
            Vazgeç
          </button>

          <button
            type="button"
            onClick={kaydet}
            disabled={guncelleniyor}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-purple-950 font-black text-xs shadow-lg hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
          >
            {guncelleniyor ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Kaydediliyor...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Durumu ve Notu Kaydet</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
