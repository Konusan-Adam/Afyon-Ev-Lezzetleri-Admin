import React from 'react';
import { Phone, Lock, User, Mail } from 'lucide-react';

interface FormGirdileriProps {
  adSoyad: string;
  telefon: string;
  eposta: string;
  sifre: string;
  onAdChange: (v: string) => void;
  onTelefonChange: (v: string) => void;
  onEpostaChange: (v: string) => void;
  onSifreChange: (v: string) => void;
}

export const SubeMudurFormGirdileri: React.FC<FormGirdileriProps> = ({
  adSoyad, telefon, eposta, sifre, onAdChange, onTelefonChange, onEpostaChange, onSifreChange
}) => (
  <div className="space-y-3 text-xs">
    <div>
      <label className="text-gray-300 font-bold block mb-1">Müdür Adı Soyadı *</label>
      <div className="relative">
        <User className="w-4 h-4 text-purple-400 absolute left-3 top-2.5" />
        <input type="text" required value={adSoyad} onChange={e => onAdChange(e.target.value)}
          placeholder="Örn: Ahmet Usta"
          className="w-full bg-[#120415] border border-purple-900/80 rounded-xl pl-9 pr-3 py-2 text-white" />
      </div>
    </div>
    <div>
      <label className="text-gray-300 font-bold block mb-1">Telefon Numarası (Giriş Kimliği) *</label>
      <div className="relative">
        <Phone className="w-4 h-4 text-purple-400 absolute left-3 top-2.5" />
        <input type="tel" required value={telefon} onChange={e => onTelefonChange(e.target.value)}
          placeholder="0555 123 45 67"
          className="w-full bg-[#120415] border border-purple-900/80 rounded-xl pl-9 pr-3 py-2 text-white" />
      </div>
    </div>
    <div>
      <label className="text-gray-300 font-bold block mb-1">E-posta Adresi *</label>
      <div className="relative">
        <Mail className="w-4 h-4 text-purple-400 absolute left-3 top-2.5" />
        <input type="email" required value={eposta} onChange={e => onEpostaChange(e.target.value)}
          placeholder="mudur@afyonevlezzetleri.com.tr"
          className="w-full bg-[#120415] border border-purple-900/80 rounded-xl pl-9 pr-3 py-2 text-white" />
      </div>
    </div>
    <div>
      <label className="text-gray-300 font-bold block mb-1">Giriş Şifresi *</label>
      <div className="relative">
        <Lock className="w-4 h-4 text-purple-400 absolute left-3 top-2.5" />
        <input type="text" required minLength={4} value={sifre} onChange={e => onSifreChange(e.target.value)}
          placeholder="En az 4 karakter şifre"
          className="w-full bg-[#120415] border border-purple-900/80 rounded-xl pl-9 pr-3 py-2 text-white" />
      </div>
    </div>
  </div>
);
