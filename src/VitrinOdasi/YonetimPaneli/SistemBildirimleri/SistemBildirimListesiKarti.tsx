import React, { useMemo, useState } from 'react';
import { BellOff, CheckCircle2, Eye, RefreshCw, Search, Trash2 } from 'lucide-react';
import {
  BILDIRIM_HEDEF_ROLLERI,
  BILDIRIM_TURLERI,
  bildirimAktifMi,
  hedefRolEtiketiBul,
  oncelikEtiketiBul,
  turEtiketiBul,
  type SistemBildirimKaydi,
} from '@/src/MalzemeCekmeceleri/SistemBildirimleri/sistemBildirimTipleri';
import {
  sistemBildirimiPasiflestir,
  sistemBildirimiSil,
} from '@/src/MalzemeCekmeceleri/SistemBildirimleri/sistemBildirimServisi';

interface SistemBildirimListesiKartiProps {
  bildirimler: SistemBildirimKaydi[];
  okunmaSayilari: Map<string, number>;
  yukleniyor: boolean;
  yenileniyor: boolean;
  onYenile: () => void;
}

function tarihMetni(deger?: string | null): string {
  if (!deger) return '—';
  const ms = Date.parse(String(deger));
  if (!Number.isFinite(ms)) return String(deger);
  return new Date(ms).toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const SistemBildirimListesiKarti: React.FC<SistemBildirimListesiKartiProps> = ({
  bildirimler,
  okunmaSayilari,
  yukleniyor,
  yenileniyor,
  onYenile,
}) => {
  const [arama, setArama] = useState('');
  const [durumFiltre, setDurumFiltre] = useState<'tumu' | 'aktif' | 'pasif'>('tumu');
  const [turFiltre, setTurFiltre] = useState<string>('tumu');
  const [rolFiltre, setRolFiltre] = useState<string>('tumu');
  const [islemdekiId, setIslemdekiId] = useState<string | null>(null);
  const [silmeOnayId, setSilmeOnayId] = useState<string | null>(null);
  const [islemMesaji, setIslemMesaji] = useState<string>('');

  const filtrelenmisListe = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase('tr-TR');
    return bildirimler.filter((b) => {
      const aktif = bildirimAktifMi(b);
      if (durumFiltre === 'aktif' && !aktif) return false;
      if (durumFiltre === 'pasif' && aktif) return false;
      if (turFiltre !== 'tumu' && b.tur !== turFiltre) return false;
      if (rolFiltre !== 'tumu' && b.hedef_rol !== rolFiltre) return false;
      if (!q) return true;
      return (
        b.baslik.toLocaleLowerCase('tr-TR').includes(q) ||
        b.mesaj.toLocaleLowerCase('tr-TR').includes(q) ||
        String(b.hedef_id || '').toLocaleLowerCase('tr-TR').includes(q) ||
        String(b.id).toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [bildirimler, arama, durumFiltre, turFiltre, rolFiltre]);

  const durumDegistir = async (kayit: SistemBildirimKaydi) => {
    if (islemdekiId) return;
    const suAnAktif = bildirimAktifMi(kayit);
    const hedefAktif: 0 | 1 = suAnAktif ? 0 : 1;
    setIslemdekiId(kayit.id);
    setIslemMesaji('');
    const ok = await sistemBildirimiPasiflestir(kayit.id, hedefAktif);
    setIslemdekiId(null);
    setIslemMesaji(
      ok
        ? `"${kayit.baslik}" ${hedefAktif === 0 ? 'pasifleştirildi (aktif: 0).' : 'yeniden aktifleştirildi (aktif: 1).'}`
        : 'Durum güncellenemedi. Lütfen tekrar deneyin.'
    );
  };

  const silOnayla = async (kayit: SistemBildirimKaydi) => {
    if (islemdekiId) return;
    setIslemdekiId(kayit.id);
    setSilmeOnayId(null);
    setIslemMesaji('');
    const ok = await sistemBildirimiSil(kayit.id);
    setIslemdekiId(null);
    setIslemMesaji(ok ? `"${kayit.baslik}" silindi.` : 'Bildirim silinemedi. Lütfen tekrar deneyin.');
  };

  return (
    <div className="bg-[#1A0A1D] border border-[#3E1646] rounded-2xl p-5 sm:p-6 space-y-4 shadow-lg">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#3E1646]">
        <div>
          <h3 className="text-base font-extrabold text-white">Yayınlanan Sistem Bildirimleri</h3>
          <p className="text-xs text-purple-300/80 tabular-nums">
            Toplam {bildirimler.length} kayıt · Gösterilen {filtrelenmisListe.length}
          </p>
        </div>

        <button
          type="button"
          onClick={onYenile}
          disabled={yenileniyor}
          className="px-3.5 py-2 rounded-xl bg-purple-950/80 hover:bg-purple-900 border border-purple-700 text-amber-300 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${yenileniyor ? 'animate-spin' : ''}`} />
          <span>{yenileniyor ? 'Yenileniyor...' : 'Listeyi Yenile'}</span>
        </button>
      </div>

      {islemMesaji && (
        <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-600/40 text-amber-200 text-xs flex items-center justify-between gap-2">
          <span>{islemMesaji}</span>
          <button
            type="button"
            onClick={() => setIslemMesaji('')}
            className="text-amber-300 font-bold cursor-pointer shrink-0"
          >
            Kapat
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="Başlık, mesaj veya hedef ara..."
            className="w-full bg-[#130713] border border-[#4D1857] rounded-xl pl-9 pr-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <select
          value={durumFiltre}
          onChange={(e) => setDurumFiltre(e.target.value as 'tumu' | 'aktif' | 'pasif')}
          className="bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          <option value="tumu">Durum: Tümü</option>
          <option value="aktif">Sadece Aktifler (aktif: 1)</option>
          <option value="pasif">Sadece Pasifler (aktif: 0)</option>
        </select>

        <select
          value={turFiltre}
          onChange={(e) => setTurFiltre(e.target.value)}
          className="bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          <option value="tumu">Tür: Tümü</option>
          {BILDIRIM_TURLERI.map((t) => (
            <option key={t.deger} value={t.deger}>
              {t.etiket}
            </option>
          ))}
        </select>

        <select
          value={rolFiltre}
          onChange={(e) => setRolFiltre(e.target.value)}
          className="bg-[#130713] border border-[#4D1857] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          <option value="tumu">Hedef: Tümü</option>
          {BILDIRIM_HEDEF_ROLLERI.map((r) => (
            <option key={r.deger} value={r.deger}>
              {r.etiket}
            </option>
          ))}
        </select>
      </div>

      {yukleniyor ? (
        <div className="space-y-3 py-2">
          {[1, 2, 3].map((s) => (
            <div key={s} className="h-24 rounded-xl bg-[#130713] border border-purple-950 animate-pulse" />
          ))}
        </div>
      ) : filtrelenmisListe.length === 0 ? (
        <div className="p-8 text-center rounded-xl bg-[#130713] border border-[#3E1646] space-y-1.5">
          <div className="text-sm font-bold text-white">Henüz listelenecek bildirim yok</div>
          <p className="text-xs text-gray-400">
            Yukarıdaki formdan yeni bir duyuru yayınlayabilir veya arama filtrelerini sıfırlayabilirsiniz.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#3E1646] border border-[#3E1646] rounded-xl overflow-hidden bg-[#130713]">
          {filtrelenmisListe.map((kayit) => {
            const aktif = bildirimAktifMi(kayit);
            const okunmaSayisi = okunmaSayilari.get(kayit.id) || 0;
            const mesgul = islemdekiId === kayit.id;
            const onayBekliyor = silmeOnayId === kayit.id;

            return (
              <div
                key={kayit.id}
                className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                  aktif ? 'hover:bg-[#19091B]' : 'opacity-70 bg-[#100612]'
                }`}
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <span className={`font-bold ${aktif ? 'text-emerald-400' : 'text-gray-400'}`}>
                      {aktif ? 'Aktif' : 'Pasif'}
                    </span>
                    <span className="text-gray-600" aria-hidden="true">·</span>
                    <span className="text-amber-300 font-semibold">{turEtiketiBul(kayit.tur)}</span>
                    <span className="text-gray-600" aria-hidden="true">·</span>
                    <span
                      className={
                        kayit.oncelik === 'acil'
                          ? 'text-rose-400 font-bold'
                          : kayit.oncelik === 'yuksek'
                          ? 'text-amber-400 font-semibold'
                          : 'text-gray-300'
                      }
                    >
                      Öncelik: {oncelikEtiketiBul(kayit.oncelik)}
                    </span>
                    <span className="text-gray-600" aria-hidden="true">·</span>
                    <span className="text-purple-200">
                      Hedef: {hedefRolEtiketiBul(kayit.hedef_rol)}
                      {kayit.hedef_id ? ` (${kayit.hedef_id})` : ''}
                    </span>
                  </div>

                  <h4 className="text-sm font-extrabold text-white leading-snug break-words">
                    {kayit.baslik}
                  </h4>

                  <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-line break-words">
                    {kayit.mesaj}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-400 tabular-nums pt-0.5">
                    <span>Oluşturma: {tarihMetni(kayit.olusturma_tarihi)}</span>
                    {kayit.bitis_tarihi && (
                      <span>· Bitiş: {tarihMetni(kayit.bitis_tarihi)}</span>
                    )}
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      · <Eye className="w-3 h-3" /> {okunmaSayisi} Okuma
                    </span>
                    {(kayit.fcm_gonderilen !== undefined || kayit.fcm_basarili !== undefined) && (
                      <span className="text-sky-300">
                        · FCM: {kayit.fcm_basarili ?? 0}/{kayit.fcm_gonderilen ?? 0}
                      </span>
                    )}
                    {kayit.tiklama_eylemi && (
                      <span className="font-mono text-purple-300">· Eylem: {kayit.tiklama_eylemi}</span>
                    )}
                    {kayit.hedef_url && (
                      <span className="font-mono text-amber-300/90 truncate max-w-xs">
                        · URL: {kayit.hedef_url}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={mesgul}
                    onClick={() => durumDegistir(kayit)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap disabled:opacity-50 ${
                      aktif
                        ? 'bg-amber-950/60 hover:bg-amber-900 border-amber-700 text-amber-200'
                        : 'bg-emerald-950/60 hover:bg-emerald-900 border-emerald-700 text-emerald-200'
                    }`}
                  >
                    {aktif ? (
                      <>
                        <BellOff className="w-3.5 h-3.5" />
                        <span>Pasifleştir</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Aktifleştir</span>
                      </>
                    )}
                  </button>

                  {onayBekliyor ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={mesgul}
                        onClick={() => silOnayla(kayit)}
                        className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer whitespace-nowrap"
                      >
                        Evet, Sil
                      </button>
                      <button
                        type="button"
                        onClick={() => setSilmeOnayId(null)}
                        className="px-3 py-2 rounded-xl bg-purple-950 hover:bg-purple-900 text-gray-300 text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        Vazgeç
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={mesgul}
                      onClick={() => setSilmeOnayId(kayit.id)}
                      className="px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-800 text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Sil</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
