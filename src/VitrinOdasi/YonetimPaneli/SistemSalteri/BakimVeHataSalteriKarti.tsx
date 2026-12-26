import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Wrench,
  Power,
  Save,
  CheckCircle2,
  Eye,
  Trash2,
  BellRing,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { useCanliSistemDurumu } from '@/src/MalzemeCekmeceleri/HataSalteri/useCanliSistemDurumu';
import { sistemHatasiBildir } from '@/src/MalzemeCekmeceleri/HataSalteri/hataBildirimServisi';
import { BakimVeHataEkrani } from '@/src/VitrinOdasi/Bilesenler/BakimVeHataEkrani';

export const BakimVeHataSalteriKarti: React.FC = () => {
  const { ayar, yukleniyor, ayariKaydet, sonHatayiTemizle } = useCanliSistemDurumu();
  const [baslik, setBaslik] = useState(ayar.baslik);
  const [mesaj, setMesaj] = useState(ayar.mesaj);
  const [tahminiSure, setTahminiSure] = useState(ayar.tahmini_sure);
  const [otomatikBildirim, setOtomatikBildirim] = useState(ayar.otomatik_hata_bildirimi);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [bilgiMesaji, setBilgiMesaji] = useState<string>('');
  const [hataMesaji, setHataMesaji] = useState<string>('');
  const [onizlemeAcik, setOnizlemeAcik] = useState(false);

  useEffect(() => {
    setBaslik(ayar.baslik);
    setMesaj(ayar.mesaj);
    setTahminiSure(ayar.tahmini_sure);
    setOtomatikBildirim(ayar.otomatik_hata_bildirimi);
  }, [ayar]);

  const bildirimGoster = (metin: string) => {
    setBilgiMesaji(metin);
    setHataMesaji('');
    setTimeout(() => setBilgiMesaji(''), 3500);
  };

  const salterDegistir = async (yeniDurum: boolean) => {
    if (kaydediliyor) return;
    setKaydediliyor(true);
    setHataMesaji('');
    const ok = await ayariKaydet({
      bakim_modu_aktif: yeniDurum,
      baslik,
      mesaj,
      tahmini_sure: tahminiSure,
      otomatik_hata_bildirimi: otomatikBildirim,
    });
    setKaydediliyor(false);
    if (ok) {
      bildirimGoster(yeniDurum ? 'Bakım modu açıldı. Patron paneli çalışmaya devam eder.' : 'Bakım modu kapatıldı. Sistem normal akışta.');
    } else {
      setHataMesaji('Şalter durumu veritabanına kaydedilemedi.');
    }
  };

  const metinleriKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setKaydediliyor(true);
    setHataMesaji('');
    const ok = await ayariKaydet({
      baslik,
      mesaj,
      tahmini_sure: tahminiSure,
      otomatik_hata_bildirimi: otomatikBildirim,
    });
    setKaydediliyor(false);
    if (ok) bildirimGoster('Bakım ve hata şalteri ayarları kaydedildi.');
    else setHataMesaji('Ayarlar kaydedilirken bağlantı hatası oluştu.');
  };

  const testHatasiGonder = async () => {
    setKaydediliyor(true);
    const kod = await sistemHatasiBildir({
      mesaj: 'Yönetim panelinden gönderilen deneme hata uyarısı.',
      kaynak: '/admin > bakim_salteri',
      tur: 'test',
    });
    setKaydediliyor(false);
    bildirimGoster(`Test bildirimi gönderildi (${kod}).`);
  };

  const temizle = async () => {
    setKaydediliyor(true);
    const ok = await sonHatayiTemizle();
    setKaydediliyor(false);
    if (ok) bildirimGoster('Son hata kaydı temizlendi.');
  };

  const sonHataTarihi = ayar.son_hata_zamani
    ? new Date(ayar.son_hata_zamani).toLocaleString('tr-TR')
    : '';

  return (
    <div className="space-y-4">
      <div
        className={`rounded-2xl p-4 sm:p-5 border-2 transition-colors shadow-xl ${
          ayar.bakim_modu_aktif
            ? 'bg-rose-950/40 border-rose-500/60'
            : 'bg-[#200A25] border-amber-500/35'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-purple-900/60">
          <div className="flex items-start gap-3">
            <span
              className={`p-2.5 rounded-xl border shrink-0 ${
                ayar.bakim_modu_aktif
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                  : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
              }`}
            >
              {ayar.bakim_modu_aktif ? <Wrench className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex flex-wrap items-center gap-2">
                <span>Bakım Modu & Hata Şalteri</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase ${
                    ayar.bakim_modu_aktif
                      ? 'bg-rose-500 text-white'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  }`}
                >
                  {ayar.bakim_modu_aktif ? 'Bakımda (Kapalı)' : 'Yayında (Açık)'}
                </span>
              </h3>
              <p className="text-xs text-purple-200/80 mt-0.5">
                Açıldığında müşteri vitrini, şube ve mutfak panelleri <span className="font-mono text-amber-300">genel_ayarlar/sistem_durumu</span> üzerinden bakım ekranına geçer. Patron paneli her zaman açık kalır.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={kaydediliyor || yukleniyor}
            onClick={() => salterDegistir(!ayar.bakim_modu_aktif)}
            className={`px-5 py-3 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0 disabled:opacity-50 ${
              ayar.bakim_modu_aktif
                ? 'bg-emerald-500 hover:bg-emerald-400 text-purple-950'
                : 'bg-rose-600 hover:bg-rose-500 text-white'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{ayar.bakim_modu_aktif ? 'Bakımdan Çıkar (Sistemi Aç)' : 'Bakım Modunu Aç'}</span>
          </button>
        </div>

        {(bilgiMesaji || hataMesaji) && (
          <div
            className={`mt-4 p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
              hataMesaji
                ? 'bg-rose-950/70 border-rose-500/50 text-rose-200'
                : 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200'
            }`}
          >
            {hataMesaji ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{hataMesaji || bilgiMesaji}</span>
          </div>
        )}

        <form onSubmit={metinleriKaydet} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-purple-200">Bakım Başlığı</span>
              <input
                type="text"
                value={baslik}
                onChange={(e) => setBaslik(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#120415] border border-purple-800/70 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-purple-200 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                Tahmini Süre
              </span>
              <input
                type="text"
                value={tahminiSure}
                onChange={(e) => setTahminiSure(e.target.value)}
                placeholder="Örn: 15 dakika"
                className="w-full px-3 py-2.5 rounded-xl bg-[#120415] border border-purple-800/70 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-purple-200">Müşteriye Gösterilecek Mesaj</span>
            <textarea
              rows={2}
              value={mesaj}
              onChange={(e) => setMesaj(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#120415] border border-purple-800/70 text-sm text-white focus:outline-none focus:border-amber-400 resize-none"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-purple-100 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={otomatikBildirim}
                onChange={(e) => setOtomatikBildirim(e.target.checked)}
                className="w-4 h-4 accent-amber-500 rounded"
              />
              <span>Kritik hata yakalandığında patrona otomatik bildirim gönder</span>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOnizlemeAcik((v) => !v)}
                className="px-3 py-2 rounded-xl bg-purple-950 hover:bg-purple-900 border border-purple-700/70 text-purple-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{onizlemeAcik ? 'Önizlemeyi Gizle' : 'Ekranı Önizle'}</span>
              </button>
              <button
                type="submit"
                disabled={kaydediliyor}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-purple-950 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Ayarları Kaydet</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {onizlemeAcik && (
        <BakimVeHataEkrani
          mod="bakim"
          baslik={baslik}
          mesaj={mesaj}
          tahminiSure={tahminiSure}
          onizlemeMi
        />
      )}

      <div className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-black text-white flex items-center gap-2">
            <BellRing className="w-4 h-4 text-amber-400" />
            <span>Son Yakalanan Sistem Hatası</span>
          </h4>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={kaydediliyor}
              onClick={testHatasiGonder}
              className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              Test Hata Gönder
            </button>
            {ayar.son_hata_ozeti && (
              <button
                type="button"
                disabled={kaydediliyor}
                onClick={temizle}
                className="px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Temizle</span>
              </button>
            )}
          </div>
        </div>

        {ayar.son_hata_ozeti ? (
          <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/35 space-y-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-rose-300 font-bold">
              {ayar.son_hata_kodu && (
                <span className="font-mono px-1.5 py-0.5 rounded bg-rose-900/60 text-amber-300 text-[11px]">
                  {ayar.son_hata_kodu}
                </span>
              )}
              <span>Ekran: {ayar.son_hata_kaynagi || '/'}</span>
              {sonHataTarihi && <span className="text-purple-300 font-normal">• {sonHataTarihi}</span>}
            </div>
            <p className="text-white/95 font-mono text-[11px] break-words">{ayar.son_hata_ozeti}</p>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-emerald-950/25 border border-emerald-500/30 text-xs text-emerald-300 font-semibold">
            Kayıtlı aktif bir sistem hatası bulunmuyor.
          </div>
        )}
      </div>
    </div>
  );
};
