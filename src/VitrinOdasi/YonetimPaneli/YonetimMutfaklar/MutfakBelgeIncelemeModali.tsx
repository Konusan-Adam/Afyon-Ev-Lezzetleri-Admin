import React from 'react';
import { Award, ExternalLink, FileCheck2, ShieldCheck, X } from 'lucide-react';
import { Mutfak } from '@/src/veritabani/VeriTipleri';
import {
  gidaKayitBelgesiMevcutMu,
  gidaKayitBeyaniOku,
  gidaKayitGercektenOnayliMi,
  hijyenBelgesiMevcutMu,
  hijyenBeyaniOku,
  hijyenGercektenOnayliMi,
  muafiyetBelgesiMevcutMu,
  muafiyetBeyaniOku,
  muafiyetGercektenOnayliMi,
  vergiBelgeEtiketiAl,
  vergiBelgeTipiCoz,
} from '@/src/MalzemeCekmeceleri/MutfakYonetimi/mutfakBelgeDurumYardimcisi';

interface MutfakBelgeIncelemeModaliProps {
  mutfak: Mutfak | null;
  onKapat: () => void;
  onHijyenDegistir: (mutfakId: string) => void;
  onMuafiyetDegistir: (mutfakId: string) => void;
  onGidaKayitDegistir: (mutfakId: string) => void;
}

export const MutfakBelgeIncelemeModali: React.FC<MutfakBelgeIncelemeModaliProps> = ({
  mutfak,
  onKapat,
  onHijyenDegistir,
  onMuafiyetDegistir,
  onGidaKayitDegistir,
}) => {
  if (!mutfak) return null;

  const b = mutfak.belgeler || {};
  const hijyenBeyan = hijyenBeyaniOku(b, mutfak);
  const muafiyetBeyan = muafiyetBeyaniOku(b, mutfak);
  const gidaKayitBeyan = gidaKayitBeyaniOku(b, mutfak);

  const hijyenMevcut = hijyenBelgesiMevcutMu(b, mutfak);
  const muafiyetMevcut = muafiyetBelgesiMevcutMu(b, mutfak);
  const gidaKayitMevcut = gidaKayitBelgesiMevcutMu(b, mutfak);

  const hijyenGercekOnay = hijyenGercektenOnayliMi(mutfak);
  const muafiyetGercekOnay = muafiyetGercektenOnayliMi(mutfak);
  const gidaKayitGercekOnay = gidaKayitGercektenOnayliMi(mutfak);

  const hijyenHataliOnay = Boolean(mutfak.hijyen_onayli_mi) && !hijyenMevcut;
  const muafiyetHataliOnay = Boolean(mutfak.esnaf_muafiyet_onayli_mi) && !muafiyetMevcut;
  const gidaKayitHataliOnay = Boolean(mutfak.gida_kayit_onayli_mi) && !gidaKayitMevcut;
  const vergiBelgeTipi = vergiBelgeTipiCoz(b, mutfak);
  const vergiBelgeEtiketi = vergiBelgeEtiketiAl(b, mutfak);
  const vergiBelgeNo = b.vergiLevhasiNo || b.vergiMuafiyetNo || 'Girilmedi';
  const vergiBelgeGorsel = b.vergiLevhasiUrl || b.vergiLevhasiGorseliUrl || b.muafiyetBelgeGorseliUrl;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
      <div className="bg-[#180A1F] border border-amber-500/50 rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-purple-950 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-white text-sm">{mutfak.ad}</h3>
              <p className="text-[11px] text-gray-400">Resmi Belge &amp; Beyan Doğrulama Masası</p>
            </div>
          </div>
          <button type="button" onClick={onKapat} className="w-8 h-8 rounded-full bg-purple-950 text-gray-400 hover:text-white flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          {/* MEB Hijyen */}
          <div className="bg-[#240C28] p-3.5 rounded-2xl border border-purple-900/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-white">
                <FileCheck2 className="w-4 h-4 text-amber-400" />
                <span>MEB Hijyen Eğitimi Sertifikası</span>
              </div>
              <span
                className={`text-[11px] font-bold ${
                  hijyenGercekOnay
                    ? 'text-emerald-300'
                    : hijyenMevcut
                    ? 'text-amber-300'
                    : 'text-rose-300'
                }`}
              >
                {hijyenGercekOnay
                  ? 'Onaylı'
                  : hijyenBeyan === 'alacagim'
                  ? 'Belge Yok (Alacağım)'
                  : !hijyenMevcut
                  ? 'Belge Girilmedi'
                  : 'Onay Bekliyor'}
              </span>
            </div>
            <div className="text-[11px] text-gray-300 space-y-1 pt-1">
              <div>Mutfak Beyanı: <strong className={hijyenBeyan === 'alacagim' ? 'text-amber-300' : 'text-white'}>{hijyenBeyan === 'alacagim' ? 'Hayır, yok (Alacağım)' : hijyenBeyan === 'var' ? 'Evet, belgem var' : 'Belirtilmedi'}</strong></div>
              {hijyenBeyan !== 'alacagim' && (
                <>
                  <div>Barkod No: <span className="font-mono text-amber-200">{b.hijyenBarkodNo || 'Girilmedi'}</span></div>
                  <div>Kurum / Tarih: {b.hijyenKurum || '-'} · {b.hijyenVerilisTarihi || '-'}</div>
                </>
              )}
              {b.hijyenBelgeGorseliUrl && (
                <a href={b.hijyenBelgeGorseliUrl} target="_blank" rel="noopener noreferrer" className="text-amber-300 underline inline-flex items-center gap-1">
                  <ExternalLink className="w-3 h-3" /> Belge Görselini Aç
                </a>
              )}
            </div>
            <button
              type="button"
              disabled={!hijyenMevcut && !hijyenHataliOnay}
              onClick={() => onHijyenDegistir(mutfak.id)}
              className="w-full py-2 rounded-xl bg-purple-900/60 hover:bg-purple-800 disabled:opacity-45 disabled:cursor-not-allowed text-purple-100 text-xs font-bold cursor-pointer mt-2"
            >
              {hijyenHataliOnay
                ? 'Hatalı Hijyen Onayını Kaldır'
                : hijyenGercekOnay
                ? 'Hijyen Onayını Kaldır'
                : hijyenBeyan === 'alacagim'
                ? 'Belge Olmadığı İçin Onaylanamaz'
                : !hijyenMevcut
                ? 'Belge Girilmediği İçin Onaylanamaz'
                : 'Hijyen Belgesini Onayla'}
            </button>
          </div>

          {/* Vergi / Muafiyet (Vergi Levhalı / GVK Onaylı) */}
          <div className="bg-[#240C28] p-3.5 rounded-2xl border border-purple-900/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-white">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>Vergi / Muafiyet ({vergiBelgeTipi === 'vergi_levhasi' ? 'Vergi Levhalı' : 'GVK Onaylı'})</span>
              </div>
              <span
                className={`text-[11px] font-bold ${
                  muafiyetGercekOnay
                    ? 'text-emerald-300'
                    : muafiyetMevcut
                    ? 'text-amber-300'
                    : 'text-rose-300'
                }`}
              >
                {muafiyetGercekOnay
                  ? vergiBelgeEtiketi
                  : muafiyetBeyan === 'alacagim'
                  ? 'Belge Yok (Alacağım)'
                  : !muafiyetMevcut
                  ? 'Belge Girilmedi'
                  : 'Onay Bekliyor'}
              </span>
            </div>
            <div className="text-[11px] text-gray-300 space-y-1 pt-1">
              <div>Belge Türü: <strong className="text-white">{vergiBelgeTipi === 'vergi_levhasi' ? 'Ticari Vergi Levhası' : 'GVK 9/10 Esnaf Muafiyet Belgesi'}</strong></div>
              <div>Mutfak Beyanı: <strong className={muafiyetBeyan === 'alacagim' ? 'text-amber-300' : 'text-white'}>{muafiyetBeyan === 'alacagim' ? 'Hayır, yok (Alacağım)' : muafiyetBeyan === 'var' ? 'Evet, belgem var' : 'Belirtilmedi'}</strong></div>
              {muafiyetBeyan !== 'alacagim' && (
                <>
                  <div>Vergi / Belge No: <span className="font-mono text-amber-200">{vergiBelgeNo}</span></div>
                  <div>Vergi Dairesi / Tarih: {b.vergiDairesi || '-'} · {b.muafiyetVerilisTarihi || '-'}</div>
                </>
              )}
              {vergiBelgeGorsel && (
                <a href={vergiBelgeGorsel} target="_blank" rel="noopener noreferrer" className="text-amber-300 underline inline-flex items-center gap-1">
                  <ExternalLink className="w-3 h-3" /> Belge Görselini Aç
                </a>
              )}
            </div>
            <button
              type="button"
              disabled={!muafiyetMevcut && !muafiyetHataliOnay}
              onClick={() => onMuafiyetDegistir(mutfak.id)}
              className="w-full py-2 rounded-xl bg-purple-900/60 hover:bg-purple-800 disabled:opacity-45 disabled:cursor-not-allowed text-purple-100 text-xs font-bold cursor-pointer mt-2"
            >
              {muafiyetHataliOnay
                ? 'Hatalı Vergi / Muafiyet Onayını Kaldır'
                : muafiyetGercekOnay
                ? 'Vergi / Muafiyet Onayını Kaldır'
                : muafiyetBeyan === 'alacagim'
                ? 'Belge Olmadığı İçin Onaylanamaz'
                : !muafiyetMevcut
                ? 'Belge Girilmediği İçin Onaylanamaz'
                : `${vergiBelgeEtiketi} Olarak Onayla`}
            </button>
          </div>

          {/* Gıda Kayıt / İşletme Belgesi */}
          <div className="bg-[#240C28] p-3.5 rounded-2xl border border-purple-900/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Gıda Kayıt / İşletme Belgesi (Tarım Md.)</span>
              </div>
              <span
                className={`text-[11px] font-bold ${
                  gidaKayitGercekOnay
                    ? 'text-emerald-300'
                    : gidaKayitMevcut
                    ? 'text-amber-300'
                    : 'text-rose-300'
                }`}
              >
                {gidaKayitGercekOnay
                  ? 'Onaylı'
                  : gidaKayitBeyan === 'alacagim'
                  ? 'Belge Yok (Alacağım)'
                  : !gidaKayitMevcut
                  ? 'Belge Girilmedi'
                  : 'Onay Bekliyor'}
              </span>
            </div>
            <div className="text-[11px] text-gray-300 space-y-1 pt-1">
              <div>Mutfak Beyanı: <strong className={gidaKayitBeyan === 'alacagim' ? 'text-amber-300' : 'text-white'}>{gidaKayitBeyan === 'alacagim' ? 'Hayır, yok (Alacağım)' : gidaKayitBeyan === 'var' ? 'Evet, belgem var' : 'Belirtilmedi'}</strong></div>
              {gidaKayitBeyan !== 'alacagim' && (
                <>
                  <div>Belge / Kayıt No: <span className="font-mono text-amber-200">{b.gidaKayitNo || 'Girilmedi'}</span></div>
                  <div>Kurum / Tarih: {b.gidaKayitKurum || 'Tarım ve Orman İl Md.'} · {b.gidaKayitTarihi || '-'}</div>
                </>
              )}
              {b.gidaKayitBelgeGorseliUrl && (
                <a href={b.gidaKayitBelgeGorseliUrl} target="_blank" rel="noopener noreferrer" className="text-amber-300 underline inline-flex items-center gap-1">
                  <ExternalLink className="w-3 h-3" /> Belge Görselini Aç
                </a>
              )}
            </div>
            <button
              type="button"
              disabled={!gidaKayitMevcut && !gidaKayitHataliOnay}
              onClick={() => onGidaKayitDegistir(mutfak.id)}
              className="w-full py-2 rounded-xl bg-purple-900/60 hover:bg-purple-800 disabled:opacity-45 disabled:cursor-not-allowed text-purple-100 text-xs font-bold cursor-pointer mt-2"
            >
              {gidaKayitHataliOnay
                ? 'Hatalı Gıda Kayıt Onayını Kaldır'
                : gidaKayitGercekOnay
                ? 'Gıda Kayıt Onayını Kaldır'
                : gidaKayitBeyan === 'alacagim'
                ? 'Belge Olmadığı İçin Onaylanamaz'
                : !gidaKayitMevcut
                ? 'Belge Girilmediği İçin Onaylanamaz'
                : 'Gıda Kayıt Belgesini Onayla'}
            </button>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button type="button" onClick={onKapat} className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-gray-950 font-extrabold text-xs cursor-pointer">
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
