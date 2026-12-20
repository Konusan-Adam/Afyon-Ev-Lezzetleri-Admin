import React, { useMemo, useState } from 'react';
import { BellRing, CheckCircle2, AlertTriangle, Send, Calendar, Link2, MousePointerClick } from 'lucide-react';
import {
  BILDIRIM_HEDEF_ROLLERI,
  BILDIRIM_ONCELIKLERI,
  BILDIRIM_TURLERI,
  TIKLAMA_EYLEMI_ONERILERI,
  type HedefSecenegi,
  type SistemBildirimHedefRolu,
  type SistemBildirimOnceligi,
  type SistemBildirimTuru,
  type SistemBildirimYayinSonucu,
} from '@/src/MalzemeCekmeceleri/SistemBildirimleri/sistemBildirimTipleri';
import { sistemBildirimiYayinla } from '@/src/MalzemeCekmeceleri/SistemBildirimleri/sistemBildirimServisi';

interface SistemBildirimYayinFormuKartiProps {
  mutfakSecenekleri: HedefSecenegi[];
  subeSecenekleri: HedefSecenegi[];
  kuryeSecenekleri: HedefSecenegi[];
  musteriSecenekleri: HedefSecenegi[];
  onYayinlandi: () => void;
}

function ileriTarihDatetimeLocal(saatFarki: number): string {
  const hedef = new Date(Date.now() + saatFarki * 3_600_000);
  const yil = hedef.getFullYear();
  const ay = String(hedef.getMonth() + 1).padStart(2, '0');
  const gun = String(hedef.getDate()).padStart(2, '0');
  const saat = String(hedef.getHours()).padStart(2, '0');
  const dk = String(hedef.getMinutes()).padStart(2, '0');
  return `${yil}-${ay}-${gun}T${saat}:${dk}`;
}

export const SistemBildirimYayinFormuKarti: React.FC<SistemBildirimYayinFormuKartiProps> = ({
  mutfakSecenekleri,
  subeSecenekleri,
  kuryeSecenekleri,
  musteriSecenekleri,
  onYayinlandi,
}) => {
  const [baslik, setBaslik] = useState('');
  const [mesaj, setMesaj] = useState('');
  const [tur, setTur] = useState<SistemBildirimTuru>('duyuru');
  const [oncelik, setOncelik] = useState<SistemBildirimOnceligi>('normal');
  const [hedefRol, setHedefRol] = useState<SistemBildirimHedefRolu>('tumu');
  const [hedefId, setHedefId] = useState('');
  const [tiklamaEylemi, setTiklamaEylemi] = useState('');
  const [hedefUrl, setHedefUrl] = useState('');
  const [bitisTarihi, setBitisTarihi] = useState('');
  const [fcmGonder, setFcmGonder] = useState(true);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [sonuc, setSonuc] = useState<SistemBildirimYayinSonucu | null>(null);

  const aktifHedefListesi = useMemo<HedefSecenegi[]>(() => {
    if (hedefRol === 'mutfak') return mutfakSecenekleri;
    if (hedefRol === 'sube') return subeSecenekleri;
    if (hedefRol === 'kurye') return kuryeSecenekleri;
    if (hedefRol === 'musteri') return musteriSecenekleri;
    return [];
  }, [hedefRol, mutfakSecenekleri, subeSecenekleri, kuryeSecenekleri, musteriSecenekleri]);

  const rolDegistir = (yeniRol: SistemBildirimHedefRolu) => {
    setHedefRol(yeniRol);
    setHedefId('');
  };

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (gonderiliyor) return;
    setGonderiliyor(true);
    setSonuc(null);

    const yanit = await sistemBildirimiYayinla({
      baslik,
      mesaj,
      tur,
      oncelik,
      hedef_rol: hedefRol,
      hedef_id: hedefRol === 'tumu' ? '' : hedefId,
      tiklama_eylemi: tiklamaEylemi,
      hedef_url: hedefUrl,
      bitis_tarihi: bitisTarihi,
      fcm_gonder: fcmGonder,
    });

    setGonderiliyor(false);
    setSonuc(yanit);

    if (yanit.basarili) {
      setBaslik('');
      setMesaj('');
      setHedefId('');
      setHedefUrl('');
      setBitisTarihi('');
      onYayinlandi();
    }
  };

  return (
    <form
      onSubmit={gonder}
      className="bg-[#1A0A1D] border border-[#3E1646] rounded-2xl p-5 sm:p-6 space-y-5 shadow-lg"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#3E1646]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-white">Yeni Sistem Bildirimi / Duyuru Yayınla</h2>
            <p className="text-xs text-purple-300/80">
              İlgili rollere uygulama içi bildirim ve opsiyonel FCM anlık push bildirimi gönderir.
            </p>
          </div>
        </div>
      </div>

      {sonuc && (
        <div
          className={`p-4 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            sonuc.basarili
              ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-200'
              : 'bg-rose-950/70 border-rose-700/70 text-rose-200'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {sonuc.basarili ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="font-bold">{sonuc.mesaj}</div>
              {sonuc.basarili && (
                <div className="text-[11px] text-emerald-300/90 tabular-nums">
                  FCM Gönderilen: <strong className="text-white">{sonuc.fcmGonderilen}</strong>
                  {' · '}
                  FCM Başarılı: <strong className="text-white">{sonuc.fcmBasarili}</strong>
                  {sonuc.bildirimId ? ` · Kayıt No: ${sonuc.bildirimId}` : ''}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSonuc(null)}
            className="text-[11px] font-bold underline cursor-pointer self-end sm:self-center shrink-0"
          >
            Kapat
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="md:col-span-2 space-y-1.5">
          <label className="block font-bold text-purple-200">Başlık *</label>
          <input
            type="text"
            required
            maxLength={160}
            value={baslik}
            onChange={(e) => setBaslik(e.target.value)}
            placeholder="Örn: Hafta Sonu Ev Yemeklerinde %15 İndirim"
            className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="md:col-span-2 space-y-1.5">
          <label className="block font-bold text-purple-200">Mesaj *</label>
          <textarea
            required
            rows={3}
            value={mesaj}
            onChange={(e) => setMesaj(e.target.value)}
            placeholder="Alıcılara görünecek duyuru veya bildirim metnini yazın..."
            className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-amber-400 resize-y"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block font-bold text-purple-200">Bildirim Türü</label>
          <select
            value={tur}
            onChange={(e) => setTur(e.target.value as SistemBildirimTuru)}
            className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {BILDIRIM_TURLERI.map((t) => (
              <option key={t.deger} value={t.deger}>
                {t.etiket} ({t.deger})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block font-bold text-purple-200">Öncelik</label>
          <select
            value={oncelik}
            onChange={(e) => setOncelik(e.target.value as SistemBildirimOnceligi)}
            className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {BILDIRIM_ONCELIKLERI.map((o) => (
              <option key={o.deger} value={o.deger}>
                {o.etiket} ({o.deger})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block font-bold text-purple-200">Hedef Rol</label>
          <select
            value={hedefRol}
            onChange={(e) => rolDegistir(e.target.value as SistemBildirimHedefRolu)}
            className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {BILDIRIM_HEDEF_ROLLERI.map((r) => (
              <option key={r.deger} value={r.deger}>
                {r.etiket} ({r.deger})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block font-bold text-purple-200">
            Opsiyonel Hedef ID {hedefRol === 'tumu' ? '(Tümünde kapalı)' : '(Tek alıcı seçimi)'}
          </label>
          {hedefRol === 'tumu' ? (
            <input
              type="text"
              disabled
              value=""
              placeholder="Tüm rollere giderken hedef ID boş kalır"
              className="w-full bg-[#130713]/50 border border-[#3E1646] rounded-xl px-3 py-2.5 text-gray-500 cursor-not-allowed"
            />
          ) : (
            <div className="space-y-1.5">
              {aktifHedefListesi.length > 0 && (
                <select
                  value={aktifHedefListesi.some((x) => x.id === hedefId) ? hedefId : ''}
                  onChange={(e) => setHedefId(e.target.value)}
                  className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  <option value="">Tümü (Bu roldeki herkese gönder)</option>
                  {aktifHedefListesi.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.ad} {item.altBilgi ? `— ${item.altBilgi}` : ''} ({item.id})
                    </option>
                  ))}
                </select>
              )}
              <input
                type="text"
                value={hedefId}
                onChange={(e) => setHedefId(e.target.value)}
                placeholder="Veya manuel hedef_id girin (boşsa tüm role gider)"
                className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-[11px] font-mono text-amber-200 placeholder-gray-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="font-bold text-purple-200 flex items-center gap-1.5">
            <MousePointerClick className="w-3.5 h-3.5 text-amber-400" />
            <span>Tıklama Eylemi (tiklama_eylemi)</span>
          </label>
          <select
            value={TIKLAMA_EYLEMI_ONERILERI.some((x) => x.deger === tiklamaEylemi) ? tiklamaEylemi : '__ozel__'}
            onChange={(e) => {
              if (e.target.value !== '__ozel__') {
                setTiklamaEylemi(e.target.value);
              }
            }}
            className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {TIKLAMA_EYLEMI_ONERILERI.map((eylem) => (
              <option key={eylem.deger || 'yok'} value={eylem.deger}>
                {eylem.etiket}
              </option>
            ))}
            {!TIKLAMA_EYLEMI_ONERILERI.some((x) => x.deger === tiklamaEylemi) && (
              <option value="__ozel__">Özel Değer: {tiklamaEylemi}</option>
            )}
          </select>
          <input
            type="text"
            value={tiklamaEylemi}
            onChange={(e) => setTiklamaEylemi(e.target.value)}
            placeholder="Örn: toplu_ihale, kampanya, url_ac veya özel anahtar"
            className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-[11px] font-mono text-gray-200 placeholder-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="space-y-1.5">
          <label className="font-bold text-purple-200 flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Hedef URL (hedef_url)</span>
          </label>
          <input
            type="text"
            value={hedefUrl}
            onChange={(e) => setHedefUrl(e.target.value)}
            placeholder="Örn: https://afyonevlezzetleri.com.tr veya /toplu-siparis"
            className="w-full bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="space-y-1.5">
          <label className="font-bold text-purple-200 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <span>Bitiş Tarihi (bitis_tarihi — opsiyonel)</span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="datetime-local"
              value={bitisTarihi}
              onChange={(e) => setBitisTarihi(e.target.value)}
              className="flex-1 min-w-[200px] bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 tabular-nums"
            />
            <button
              type="button"
              onClick={() => setBitisTarihi(ileriTarihDatetimeLocal(24))}
              className="px-2.5 py-2 rounded-lg bg-purple-950/70 hover:bg-purple-900 border border-purple-800 text-purple-200 font-semibold cursor-pointer whitespace-nowrap"
            >
              +24 Sa
            </button>
            <button
              type="button"
              onClick={() => setBitisTarihi(ileriTarihDatetimeLocal(24 * 7))}
              className="px-2.5 py-2 rounded-lg bg-purple-950/70 hover:bg-purple-900 border border-purple-800 text-purple-200 font-semibold cursor-pointer whitespace-nowrap"
            >
              +7 Gün
            </button>
            {bitisTarihi && (
              <button
                type="button"
                onClick={() => setBitisTarihi('')}
                className="px-2.5 py-2 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-800 text-rose-200 font-semibold cursor-pointer whitespace-nowrap"
              >
                Temizle
              </button>
            )}
          </div>
        </div>

        <div className="flex items-end">
          <label className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#130713] border border-[#4D1857] cursor-pointer hover:border-amber-400/60 transition-colors">
            <div>
              <div className="font-bold text-white">FCM Push Bildirimi Gönder</div>
              <div className="text-[11px] text-gray-400">
                Kayıtlı cihazlara anlık bildirim gönderir (`fcm_gonder`)
              </div>
            </div>
            <input
              type="checkbox"
              checked={fcmGonder}
              onChange={(e) => setFcmGonder(e.target.checked)}
              className="w-5 h-5 accent-amber-500 cursor-pointer shrink-0"
            />
          </label>
        </div>
      </div>

      <div className="pt-2 border-t border-[#3E1646] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-[11px] text-gray-400">
          Hedef: <strong className="text-amber-300">{BILDIRIM_HEDEF_ROLLERI.find((r) => r.deger === hedefRol)?.etiket}</strong>
          {hedefId.trim() ? ` · Tek Alıcı: ${hedefId.trim()}` : ''}
          {' · '}
          {fcmGonder ? 'FCM Açık' : 'Sadece Uygulama İçi'}
        </div>

        <button
          type="submit"
          disabled={gonderiliyor || !baslik.trim() || !mesaj.trim()}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-[#130713] font-black text-xs flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed shadow-md whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>{gonderiliyor ? 'Yayınlanıyor...' : 'Bildirimi Yayınla'}</span>
        </button>
      </div>
    </form>
  );
};
