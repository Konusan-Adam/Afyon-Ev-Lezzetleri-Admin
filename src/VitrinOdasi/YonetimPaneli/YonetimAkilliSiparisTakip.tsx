import React, { useState, useEffect } from 'react';
import { ClipboardList, TrendingUp, DollarSign, XCircle, Search, Filter, Bike, Phone, MapPin } from 'lucide-react';
import {
  tumSiparisleriCanliDinle,
  siparisUrunTutariBul,
} from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/tumSiparisleriBirlestir';
import { kuryeyiHaritadaOdakla } from '@/src/MalzemeCekmeceleri/Kurye/kuryeKonumYardimcisi';
import { turkiyeTarihSaatBicimlendir } from '@/src/MalzemeCekmeceleri/Yardimcilar/turkiyeTarihYardimcisi';

interface SiparisRaporKaydi {
  id: string;
  siparisKodu: string;
  musteriAdi: string;
  telefon: string;
  mutfakAdi: string;
  tutar: number;
  urunTutari: number;
  durum: string;
  odemeYontemi: string;
  tarih: string;
  iptalGerekcesi?: string;
  iptalKaynagi?: string;
  kuryeId?: string;
  kuryeAdi?: string;
  kuryeTelefon?: string;
  adres?: string;
}

function siparisDurumNormalize(s: any): string {
  const durum = String(s?.durum || '').toLowerCase();
  const asama = String(s?.asama || '').toLowerCase();
  if (durum === 'iptal' || asama === 'iptal') return 'iptal';
  if (durum === 'iade' || asama === 'iade') return 'iade';
  if (durum === 'teslim_edildi' || asama === 'teslim_edildi') return 'teslim_edildi';
  if (durum === 'kuryede' || durum === 'yolda' || asama === 'kuryede') return 'kuryede';
  return 'hazirlaniyor';
}

export const YonetimAkilliSiparisTakip: React.FC = () => {
  const [siparisler, setSiparisler] = useState<SiparisRaporKaydi[]>([]);
  const [aramaMetni, setAramaMetni] = useState('');
  const [durumFiltresi, setDurumFiltresi] = useState<string>('tumu');

  useEffect(() => {
    let aktif = true;

    const durdur = tumSiparisleriCanliDinle((liste) => {
      if (!aktif || !liste) return;
      const formatli: SiparisRaporKaydi[] = liste.map((s) => ({
        id: s.id || s.siparis_kodu,
        siparisKodu: s.siparis_kodu || s.siparisKodu || s.id || 'AFY-000',
        musteriAdi: s.musteri_adi || s.musteriAdi || 'Müşteri',
        telefon: s.musteri_telefon || s.telefon || '-',
        mutfakAdi: s.mutfak_adi || s.mutfakAdi || 'Afyon Ev Lezzetleri',
        tutar: Number(s.toplam_tutar || s.tutar || s.toplamTutar) || 0,
        urunTutari: siparisUrunTutariBul(s),
        durum: siparisDurumNormalize(s),
        odemeYontemi: s.odeme_yontemi || s.odemeYontemi || 'kapida_nakit',
        tarih: turkiyeTarihSaatBicimlendir(s.olusturma_tarihi || s.teslim_tarihi || new Date()),
        iptalGerekcesi: s.iptal_gerekcesi || s.iptalGerekcesi,
        iptalKaynagi: s.iptal_kaynagi,
        kuryeId: s.kurye_id || s.atanan_kurye_id || '',
        kuryeAdi: s.kurye_adi || s.atananKurye || '',
        kuryeTelefon: s.kurye_telefon || s.kuryeTelefon || '',
        adres: s.teslimat_adresi_metni || s.adres || ''
      }));
      setSiparisler(formatli);
    });

    return () => {
      aktif = false;
      durdur();
    };
  }, []);

  // İstatistik Hesaplamaları (İptal ve iade edilenler hariç ciro)
  const toplamCiro = siparisler
    .filter(s => s.durum !== 'iptal' && s.durum !== 'iade')
    .reduce((acc, s) => acc + s.tutar, 0);
  const toplamSiparisAdeti = siparisler.length;
  const teslimEdilenAdet = siparisler.filter(s => s.durum === 'teslim_edildi').length;
  const iptalIadeAdeti = siparisler.filter(s => s.durum === 'iptal' || s.durum === 'iade').length;

  const filtrelenmisListe = siparisler.filter((s) => {
    const arama = aramaMetni.toLowerCase();
    const aramaUygun =
      s.siparisKodu.toLowerCase().includes(arama) ||
      s.musteriAdi.toLowerCase().includes(arama) ||
      s.telefon.includes(aramaMetni) ||
      s.mutfakAdi.toLowerCase().includes(arama) ||
      (s.kuryeAdi || '').toLowerCase().includes(arama) ||
      (s.kuryeTelefon || '').includes(aramaMetni);

    const durumUygun =
      durumFiltresi === 'tumu'
        ? true
        : durumFiltresi === 'iptal'
        ? s.durum === 'iptal' || s.durum === 'iade'
        : s.durum === durumFiltresi;

    return aramaUygun && durumUygun;
  });

  return (
    <div className="space-y-6">
      {/* Üst Başlık & Özet Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-4 space-y-1 shadow-lg">
          <div className="flex items-center justify-between text-purple-300 text-xs font-semibold">
            <span>Bugünkü Net Ciro</span>
            <DollarSign className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400">{toplamCiro} ₺</p>
          <p className="text-[10px] text-gray-400">Tüm aktif ve tamamlanan siparişler</p>
        </div>

        <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-4 space-y-1 shadow-lg">
          <div className="flex items-center justify-between text-purple-300 text-xs font-semibold">
            <span>Toplam Sipariş</span>
            <ClipboardList className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-black text-white">{toplamSiparisAdeti}</p>
          <p className="text-[10px] text-gray-400">Sistemdeki toplam kayıt</p>
        </div>

        <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-4 space-y-1 shadow-lg">
          <div className="flex items-center justify-between text-purple-300 text-xs font-semibold">
            <span>Teslim Edilen</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400">{teslimEdilenAdet}</p>
          <p className="text-[10px] text-gray-400">Başarıyla tamamlanan sevkler</p>
        </div>

        <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-4 space-y-1 shadow-lg">
          <div className="flex items-center justify-between text-purple-300 text-xs font-semibold">
            <span>İptal / İade Edilen</span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-rose-400">{iptalIadeAdeti}</p>
          <p className="text-[10px] text-gray-400">İptal veya iade olan siparişler</p>
        </div>
      </div>

      {/* Arama ve Filtreleme Çubuğu */}
      <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-purple-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={aramaMetni}
            onChange={(e) => setAramaMetni(e.target.value)}
            placeholder="Sipariş kodu, müşteri, kurye veya telefon..."
            className="w-full bg-[#120415] border border-purple-900/80 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <Filter className="w-4 h-4 text-purple-400 shrink-0" />
          {[
            { id: 'tumu', etiket: 'Tümü' },
            { id: 'hazirlaniyor', etiket: 'Hazırlanıyor' },
            { id: 'kuryede', etiket: 'Kuryede' },
            { id: 'teslim_edildi', etiket: 'Teslim Edildi' },
            { id: 'iptal', etiket: 'İptal / İade' }
          ].map((sekme) => (
            <button
              key={sekme.id}
              type="button"
              onClick={() => setDurumFiltresi(sekme.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                durumFiltresi === sekme.id
                  ? 'bg-amber-500 text-purple-950 shadow-sm'
                  : 'bg-[#120415] text-purple-300 hover:bg-purple-900/40 border border-purple-900/80'
              }`}
            >
              {sekme.etiket}
            </button>
          ))}
        </div>
      </div>

      {/* Detaylı Sipariş Takip Tablosu */}
      <div className="bg-[#1C0722] border border-purple-900/60 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-purple-900/60 flex items-center justify-between">
          <h4 className="font-bold text-sm text-white flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-amber-400" />
            <span>Nokta Atışı Sipariş Takip ve Denetim Raporu ({filtrelenmisListe.length} Kayıt)</span>
          </h4>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#130713] text-purple-300 border-b border-purple-900/60 uppercase font-mono text-[10px]">
              <tr>
                <th className="p-3.5">Sipariş Kodu</th>
                <th className="p-3.5">Müşteri & Telefon</th>
                <th className="p-3.5">İlgili Mutfak</th>
                <th className="p-3.5">Taşıyan Kurye & Konum</th>
                <th className="p-3.5">Ödeme Tipi</th>
                <th className="p-3.5">Tutar</th>
                <th className="p-3.5">Durum</th>
                <th className="p-3.5">Zaman / Tarih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-900/30">
              {filtrelenmisListe.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-500">
                    Kriterlere uygun sipariş kaydı bulunamadı.
                  </td>
                </tr>
              ) : (
                filtrelenmisListe.map((sip) => (
                  <tr key={sip.id} className="hover:bg-purple-950/20 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-amber-300">{sip.siparisKodu}</td>
                    <td className="p-3.5">
                      <p className="font-bold text-white">{sip.musteriAdi}</p>
                      <p className="text-[11px] text-gray-400">{sip.telefon}</p>
                    </td>
                    <td className="p-3.5 text-purple-200 font-semibold">{sip.mutfakAdi}</td>
                    <td className="p-3.5">
                      {sip.kuryeAdi || sip.kuryeId ? (
                        <div className="space-y-1 min-w-[140px]">
                          <div className="flex items-center gap-1.5 font-bold text-sky-300">
                            <Bike className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{sip.kuryeAdi || 'Kurye Atandı'}</span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {sip.kuryeTelefon && (
                              <a
                                href={`tel:${sip.kuryeTelefon.replace(/\s+/g, '')}`}
                                className="inline-flex items-center gap-1 text-[10px] text-amber-300 hover:underline font-mono"
                              >
                                <Phone className="w-3 h-3" />
                                <span>{sip.kuryeTelefon}</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                kuryeyiHaritadaOdakla({
                                  kuryeId: sip.kuryeId,
                                  kuryeAdi: sip.kuryeAdi,
                                  kuryeTelefon: sip.kuryeTelefon,
                                  siparisId: sip.siparisKodu || sip.id,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-900 text-[10px] font-bold cursor-pointer transition-colors"
                              title="Kuryeyi canlı haritada göster"
                            >
                              <MapPin className="w-3 h-3" />
                              <span>Harita</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-gray-500 italic">Atanmadı</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <span className="bg-purple-950 px-2 py-1 rounded-lg border border-purple-800 text-[11px] text-gray-300 font-medium">
                        {sip.odemeYontemi === 'kapida_nakit' ? 'Kapıda Nakit' : sip.odemeYontemi === 'kapida_kart' ? 'Kapıda Kart' : 'Online Cüzdan'}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <p className="font-black text-white text-sm">{sip.tutar} ₺</p>
                      {sip.urunTutari < sip.tutar && (
                        <p className="text-[10px] text-amber-300/80">Ürün: {sip.urunTutari} ₺</p>
                      )}
                    </td>
                    <td className="p-3.5">
                      {sip.durum === 'hazirlaniyor' && (
                        <span className="bg-amber-950/60 border border-amber-500/40 text-amber-300 px-2.5 py-1 rounded-full text-[11px] font-bold">
                          Hazırlanıyor
                        </span>
                      )}
                      {sip.durum === 'kuryede' || sip.durum === 'yolda' ? (
                        <span className="bg-blue-950/60 border border-blue-500/40 text-blue-300 px-2.5 py-1 rounded-full text-[11px] font-bold">
                          Kuryede
                        </span>
                      ) : null}
                      {sip.durum === 'teslim_edildi' && (
                        <span className="bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 px-2.5 py-1 rounded-full text-[11px] font-bold">
                          Teslim Edildi
                        </span>
                      )}
                      {(sip.durum === 'iptal' || sip.durum === 'iade') && (
                        <span className="bg-rose-950/60 border border-rose-500/40 text-rose-300 px-2.5 py-1 rounded-full text-[11px] font-bold" title={sip.iptalGerekcesi}>
                          İptal / İade{sip.iptalKaynagi ? ` [${sip.iptalKaynagi}]` : ''} {sip.iptalGerekcesi ? `(${sip.iptalGerekcesi})` : ''}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-gray-400 text-[11px]">{sip.tarih}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
