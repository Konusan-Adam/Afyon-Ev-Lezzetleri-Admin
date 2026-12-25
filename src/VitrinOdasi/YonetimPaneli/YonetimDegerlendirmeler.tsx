import React, { useState, useEffect } from 'react';
import { Star, Check, X, Edit3, Trash2, Save, Store, Building2, MessageSquareReply } from 'lucide-react';
import {
  canliDegerlendirmeleriDinle,
  degerlendirmeOnayGuncelle,
  degerlendirmeDuzenle,
  degerlendirmeYanitKaydet,
  degerlendirmeSil,
} from '@/src/MalzemeCekmeceleri/Degerlendirme/degerlendirmeDeposu';
import { SiparisDegerlendirmesi } from '@/src/MalzemeCekmeceleri/Degerlendirme/DegerlendirmeTipleri';

type YorumFiltresi = 'tumu' | 'mutfak' | 'sube';

export const YonetimDegerlendirmeler: React.FC = () => {
  const [tumDegerlendirmeler, setTumDegerlendirmeler] = useState<SiparisDegerlendirmesi[]>([]);
  const [filtre, setFiltre] = useState<YorumFiltresi>('tumu');
  const [duzenlenenId, setDuzenlenenId] = useState<string | null>(null);
  const [duzenlenenMetin, setDuzenlenenMetin] = useState('');
  const [yanitlananId, setYanitlananId] = useState<string | null>(null);
  const [yanitMetni, setYanitMetni] = useState('');
  const [islemHatasi, setIslemHatasi] = useState<string | null>(null);

  useEffect(() => {
    const durdur = canliDegerlendirmeleriDinle((veriler) => {
      setTumDegerlendirmeler(veriler);
    });
    return () => durdur();
  }, []);

  const subeSayisi = tumDegerlendirmeler.filter((d) => d.tur === 'sube' || Boolean(d.sube_id)).length;
  const mutfakSayisi = tumDegerlendirmeler.length - subeSayisi;
  const filtrelenmisListe = tumDegerlendirmeler.filter((d) => {
    const subeMi = d.tur === 'sube' || Boolean(d.sube_id);
    if (filtre === 'sube') return subeMi;
    if (filtre === 'mutfak') return !subeMi;
    return true;
  });

  const onayla = async (kimlik: string, durum: boolean) => {
    const onceki = tumDegerlendirmeler;
    setIslemHatasi(null);
    setTumDegerlendirmeler((liste) =>
      liste.map((d) => ((d.kimlik || (d as any).id) === kimlik ? { ...d, onayli_mi: durum } : d))
    );
    const basarili = await degerlendirmeOnayGuncelle(kimlik, durum);
    if (!basarili) {
      setTumDegerlendirmeler(onceki);
      setIslemHatasi('Değerlendirme onay durumu güncellenemedi.');
    }
  };

  const sil = async (kimlik: string) => {
    const onceki = tumDegerlendirmeler;
    setIslemHatasi(null);
    setTumDegerlendirmeler((liste) => liste.filter((d) => (d.kimlik || (d as any).id) !== kimlik));
    const basarili = await degerlendirmeSil(kimlik);
    if (!basarili) {
      setTumDegerlendirmeler(onceki);
      setIslemHatasi('Değerlendirme veritabanından silinemedi.');
    }
  };

  const kaydet = async (kimlik: string) => {
    setIslemHatasi(null);
    const basarili = await degerlendirmeDuzenle(kimlik, duzenlenenMetin);
    if (!basarili) {
      setIslemHatasi('Yorum metni kaydedilemedi.');
      return;
    }
    setDuzenlenenId(null);
    setDuzenlenenMetin('');
  };

  const yanitiKaydet = async (kimlik: string) => {
    setIslemHatasi(null);
    const basarili = await degerlendirmeYanitKaydet(kimlik, yanitMetni);
    if (!basarili) {
      setIslemHatasi('Yönetici yanıtı kaydedilemedi.');
      return;
    }
    setYanitlananId(null);
    setYanitMetni('');
  };

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-white">Müşteri Değerlendirmeleri ve Tam Kontrol</h2>
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#180A1F] border border-[#3E1646] text-xs font-bold">
          <button
            type="button"
            onClick={() => setFiltre('tumu')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              filtre === 'tumu' ? 'bg-amber-500 text-purple-950 font-black' : 'text-gray-400 hover:text-white'
            }`}
          >
            Tümü ({tumDegerlendirmeler.length})
          </button>
          <button
            type="button"
            onClick={() => setFiltre('mutfak')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
              filtre === 'mutfak' ? 'bg-amber-500 text-purple-950 font-black' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Store size={13} /> Mutfak ({mutfakSayisi})
          </button>
          <button
            type="button"
            onClick={() => setFiltre('sube')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
              filtre === 'sube' ? 'bg-amber-500 text-purple-950 font-black' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Building2 size={13} /> Şube ({subeSayisi})
          </button>
        </div>
      </div>
      {islemHatasi && (
        <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs font-bold flex items-center justify-between gap-2">
          <span>{islemHatasi}</span>
          <button type="button" onClick={() => setIslemHatasi(null)} className="text-rose-300 hover:text-white cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}
      {filtrelenmisListe.length === 0 ? (
        <div className="p-6 rounded-xl bg-[#180A1F] border border-[#3E1646] text-center text-sm text-gray-400">
          {filtre === 'sube'
            ? 'Henüz şube değerlendirmesi veya yorumu bulunmuyor.'
            : filtre === 'mutfak'
            ? 'Henüz mutfak değerlendirmesi veya yorumu bulunmuyor.'
            : 'Henüz değerlendirme veya yorum bulunmuyor.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtrelenmisListe.map((d, index) => {
            const subeMi = d.tur === 'sube' || Boolean(d.sube_id);
            const kimlik = d.kimlik || (d as any).id;
            const kaynakAdi = subeMi ? d.sube_adi || d.sube_id : d.mutfak_adi || d.mutfak_id;
            return (
              <div
                key={kimlik || index}
                className={`p-4 rounded-xl border ${
                  d.onayli_mi ? 'bg-[#1C1508] border-amber-500/30' : 'bg-[#1C0821] border-[#3E1646]'
                }`}
              >
                <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-amber-400">{d.musteri_adi}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border ${
                        subeMi
                          ? 'bg-sky-950/70 text-sky-300 border-sky-700/70'
                          : 'bg-purple-950/70 text-purple-200 border-purple-700/70'
                      }`}
                    >
                      {subeMi ? <Building2 size={12} /> : <Store size={12} />}
                      <span>{subeMi ? 'Şube' : 'Mutfak'}{kaynakAdi ? `: ${kaynakAdi}` : ''}</span>
                    </span>
                    {(d.siparis_kodu || d.siparis_kimligi) && (
                      <span className="px-2 py-0.5 rounded bg-[#0C020E] border border-[#3E1646] text-[11px] font-mono text-gray-300">
                        #{d.siparis_kodu || d.siparis_kimligi}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onayla(kimlik, true)}
                      className="px-2 py-1 rounded bg-emerald-950/60 text-emerald-400 hover:bg-emerald-900 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="Onayla ve Yayınla"
                    >
                      <Check size={14} /> Onayla
                    </button>
                    <button
                      type="button"
                      onClick={() => onayla(kimlik, false)}
                      className="px-2 py-1 rounded bg-amber-950/60 text-amber-400 hover:bg-amber-900 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="Beklemeye Al / Reddet"
                    >
                      <X size={14} /> Reddet
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDuzenlenenId(kimlik);
                        setDuzenlenenMetin(d.yorum_metni);
                      }}
                      className="px-2 py-1 rounded bg-purple-950/60 text-purple-300 hover:bg-purple-900 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="Düzenle"
                    >
                      <Edit3 size={14} /> Düzenle
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setYanitlananId(kimlik);
                        setYanitMetni(d.yonetici_yaniti || '');
                      }}
                      className="px-2 py-1 rounded bg-sky-950/60 text-sky-300 hover:bg-sky-900 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="Müşteriye Yanıt Yaz"
                    >
                      <MessageSquareReply size={14} /> {d.yonetici_yaniti ? 'Yanıtı Düzenle' : 'Yanıtla'}
                    </button>
                    <button
                      type="button"
                      onClick={() => sil(kimlik)}
                      className="px-2 py-1 rounded bg-rose-950/60 text-rose-400 hover:bg-rose-900 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="Tamamen Sil"
                    >
                      <Trash2 size={14} /> Sil
                    </button>
                  </div>
                </div>

                <div className="text-xs text-gray-400 mb-2">Tarih: {d.tarih}</div>

                <div className="flex flex-wrap items-center gap-3 my-2 text-xs">
                  <div className="flex items-center gap-1">
                    <span className="text-gray-400 mr-1">Lezzet:</span>
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-4 h-4 ${i < d.lezzet_puani ? 'fill-amber-500 text-amber-500' : 'text-gray-600'}`} />
                    ))}
                  </div>
                  {!subeMi && d.kurye_puani > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#0C020E] border border-[#3E1646] text-emerald-300 font-semibold">
                      Kurye: {d.kurye_puani}/5
                    </span>
                  )}
                  {subeMi && d.hijyen_puani && d.hijyen_puani > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#0C020E] border border-sky-800/70 text-sky-300 font-semibold">
                      Hijyen: {d.hijyen_puani}/5
                    </span>
                  )}
                </div>

                {d.yemek_basliklari && d.yemek_basliklari.length > 0 && (
                  <div className="text-[11px] text-purple-200/90 mb-2">
                    Ürünler: {d.yemek_basliklari.join(', ')}
                  </div>
                )}

                {duzenlenenId === kimlik ? (
                  <div className="mt-3 space-y-2">
                    <textarea
                      value={duzenlenenMetin}
                      onChange={(e) => setDuzenlenenMetin(e.target.value)}
                      className="w-full bg-[#0C020E] border border-purple-800 rounded-lg p-2 text-white text-xs focus:outline-none"
                      rows={3}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setDuzenlenenId(null)}
                        className="px-3 py-1 rounded bg-gray-800 text-gray-300 text-xs cursor-pointer"
                      >
                        İptal
                      </button>
                      <button
                        type="button"
                        onClick={() => kaydet(kimlik)}
                        className="px-3 py-1 rounded bg-emerald-600 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Save size={14} /> Kaydet
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-200 text-sm mt-1">{d.yorum_metni}</p>
                )}

                {yanitlananId === kimlik ? (
                  <div className="mt-3 p-3 rounded-lg bg-[#120415] border border-sky-700/60 space-y-2">
                    <div className="text-[11px] font-bold text-sky-300">İşletme / Yönetim Yanıtı</div>
                    <textarea
                      value={yanitMetni}
                      onChange={(e) => setYanitMetni(e.target.value)}
                      placeholder="Müşteriye gösterilecek nazik yanıtınızı yazın..."
                      className="w-full bg-[#0C020E] border border-sky-800 rounded-lg p-2 text-white text-xs focus:outline-none"
                      rows={2}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setYanitlananId(null)}
                        className="px-3 py-1 rounded bg-gray-800 text-gray-300 text-xs cursor-pointer"
                      >
                        İptal
                      </button>
                      <button
                        type="button"
                        onClick={() => yanitiKaydet(kimlik)}
                        className="px-3 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Save size={14} /> Yanıtı Kaydet
                      </button>
                    </div>
                  </div>
                ) : (
                  d.yonetici_yaniti && (
                    <div className="mt-3 p-2.5 rounded-lg bg-sky-950/35 border border-sky-700/40 text-xs text-sky-100">
                      <span className="font-bold text-sky-300">İşletme Yanıtı: </span>
                      <span>{d.yonetici_yaniti}</span>
                    </div>
                  )
                )}

                <div className="text-xs font-semibold mt-3">
                  {d.onayli_mi ? (
                    <span className="text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-800/50">✅ Yayında (Onaylı)</span>
                  ) : (
                    <span className="text-amber-400 bg-amber-950/50 px-2 py-0.5 rounded-full border border-amber-800/50">⏳ Onay Bekliyor</span>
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
