import React, { useState } from 'react';
import { Mail, Send, X } from 'lucide-react';
import { epostaGecerliMi } from '@/src/MalzemeCekmeceleri/Eposta/epostaTipleri';
import { faturaEpostasiHazirlaVeGonder } from '@/src/MalzemeCekmeceleri/Finans/faturaEpostaYardimcisi';
import { FaturaKaydi } from './faturaVeritabani';

interface EpostaModalProps {
  fatura: FaturaKaydi;
  onKapat: () => void;
}

export const FaturaEpostaGonderModali: React.FC<EpostaModalProps> = ({ fatura, onKapat }) => {
  const [aliciEposta, setAliciEposta] = useState(fatura.alici_eposta || '');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [sonuc, setSonuc] = useState<{ basarili: boolean; mesaj: string } | null>(null);
  const hedefAdi = fatura.tip === 'kurye_makbuz' ? fatura.kesen_unvan : fatura.alan_unvan;

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    const temiz = aliciEposta.trim();
    if (temiz && !epostaGecerliMi(temiz)) {
      return setSonuc({ basarili: false, mesaj: 'Lütfen geçerli bir e-posta adresi girin.' });
    }
    setGonderiliyor(true);
    const yanit = await faturaEpostasiHazirlaVeGonder(fatura, temiz || undefined);
    setSonuc(yanit);
    setGonderiliyor(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
      <form onSubmit={gonder} className="bg-[#180A1F] border border-emerald-500/40 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Mail className="w-5 h-5 text-emerald-400" />
            <span>Faturayı E-posta Gönder</span>
          </h3>
          <button type="button" onClick={onKapat} className="p-1.5 rounded-lg bg-purple-950 text-gray-300 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-3 rounded-xl bg-[#120614] border border-purple-900/70 space-y-1 text-gray-300">
          <div>Belge No: <strong className="text-amber-300 font-mono">{fatura.fatura_no}</strong></div>
          <div>Muhatap: <strong className="text-white">{hedefAdi}</strong></div>
          <div>Tutar: <strong className="text-emerald-400">{fatura.tutar.toLocaleString('tr-TR')} ₺</strong></div>
        </div>
        <div>
          <label className="text-gray-400 block mb-1">Alıcı E-posta Adresi</label>
          <input type="email" value={aliciEposta} onChange={e => setAliciEposta(e.target.value)}
            placeholder={fatura.alici_kullanici_id ? 'Kayıtlı kullanıcı adresi veya özel adres' : 'ornek@alanadi.com'}
            className="w-full bg-[#130713] border border-purple-800 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-emerald-400" />
        </div>
        {sonuc && (
          <div className={`p-2.5 rounded-xl border font-bold ${sonuc.basarili ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300' : 'bg-rose-950/60 border-rose-700 text-rose-300'}`}>
            {sonuc.mesaj}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2 border-t border-purple-950">
          <button type="button" onClick={onKapat} className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 font-bold cursor-pointer">Kapat</button>
          <button type="submit" disabled={gonderiliyor} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
            <Send className="w-3.5 h-3.5" /><span>{gonderiliyor ? 'Gönderiliyor...' : 'E-postayı Gönder'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
