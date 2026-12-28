import React, { useState } from 'react';
import { FooterAyar, FooterKolon, FooterBaglanti } from '../../MasaustuAltBilgi/footerVeritabani';
import { Link as LinkIcon, Plus, Trash2, Globe, ExternalLink, Edit3, Check } from 'lucide-react';
import { kategorileriGetir } from '@/src/MalzemeCekmeceleri/kategorileriGetir';
import {
  BASVURU_SAYFA_URL,
  CAN_DOSTLAR_SAYFA_URL,
  TOPTAN_SAYFA_URL,
} from '../ReklamYonetimi/butonHedefleriYapisi';

interface Props {
  ayar: FooterAyar;
  guncelle: (yeniAyar: FooterAyar) => void;
}

export const FooterKolonVeLinkler: React.FC<Props> = ({ ayar, guncelle }) => {
  const { kategoriler } = kategorileriGetir();
  const [yeniKolonBaslik, setYeniKolonBaslik] = useState('');
  const [yeniKolonRenk, setYeniKolonRenk] = useState('#FFB703');

  // Link ekleme state
  const [linkBasliklari, setLinkBasliklari] = useState<{ [kolonId: string]: string }>({});
  const [linkAdresleri, setLinkAdresleri] = useState<{ [kolonId: string]: string }>({});
  const [linkKategorileri, setLinkKategorileri] = useState<{ [kolonId: string]: string }>({});
  const [linkYeniSekme, setLinkYeniSekme] = useState<{ [kolonId: string]: boolean }>({});

  // Açık düzenleme satırları
  const [duzenlenenLinkId, setDuzenlenenLinkId] = useState<string | null>(null);

  const kolonSil = (id: string) => {
    const kopyalar = ayar.kolonlar.filter((k) => k.id !== id);
    guncelle({ ...ayar, kolonlar: kopyalar });
  };

  const kolonEkle = () => {
    if (!yeniKolonBaslik.trim()) return;
    const yeni: FooterKolon = {
      id: 'kol-' + Date.now(),
      baslik: yeniKolonBaslik.trim().toUpperCase(),
      noktaRengi: yeniKolonRenk,
      baglantilar: []
    };
    guncelle({ ...ayar, kolonlar: [...ayar.kolonlar, yeni] });
    setYeniKolonBaslik('');
  };

  const linkEkle = (kolonIndex: number, kolonId: string) => {
    const baslik = (linkBasliklari[kolonId] || '').trim();
    if (!baslik) return;
    const kategori = linkKategorileri[kolonId] || (kategoriler[0]?.ad || 'Tüm Menü');
    const hamLink = (linkAdresleri[kolonId] || '').trim();
    const hedefLink = hamLink || (kategori ? `/kategori/${encodeURIComponent(kategori)}` : '#');
    const yeniSekme = Boolean(linkYeniSekme[kolonId]);

    const yeniLink: FooterBaglanti = {
      id: 'bg-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5),
      baslik,
      link: hedefLink,
      kategoriSlug: kategori,
      yeniSekmedeAc: yeniSekme
    };

    const kopyalar = [...ayar.kolonlar];
    kopyalar[kolonIndex].baglantilar.push(yeniLink);
    guncelle({ ...ayar, kolonlar: kopyalar });

    setLinkBasliklari({ ...linkBasliklari, [kolonId]: '' });
    setLinkAdresleri({ ...linkAdresleri, [kolonId]: '' });
    setLinkYeniSekme({ ...linkYeniSekme, [kolonId]: false });
  };

  const linkGuncelle = (kolonIndex: number, linkIndex: number, guncel: Partial<FooterBaglanti>) => {
    const kopyalar = [...ayar.kolonlar];
    kopyalar[kolonIndex].baglantilar[linkIndex] = {
      ...kopyalar[kolonIndex].baglantilar[linkIndex],
      ...guncel
    };
    guncelle({ ...ayar, kolonlar: kopyalar });
  };

  const linkSil = (kolonIndex: number, linkIndex: number) => {
    const kopyalar = [...ayar.kolonlar];
    kopyalar[kolonIndex].baglantilar.splice(linkIndex, 1);
    guncelle({ ...ayar, kolonlar: kopyalar });
  };

  return (
    <div className="p-5 rounded-2xl bg-[#180A1F] border border-[#3E1646] space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-purple-950 pb-2">
        <div>
          <h4 className="font-bold text-white text-sm flex items-center gap-2">
            <LinkIcon className="w-4 h-4 text-amber-400" />
            <span>Footer Dinamik Kolonları & Link Yönetimi</span>
          </h4>
          <p className="text-[11px] text-purple-300 mt-0.5">
            Her link için başlık, web adresi (URL), yönlendirme kategorisi ve yeni sekme ayarını tanımlayın.
          </p>
        </div>
        
        {/* Yeni Kolon Ekle */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="color"
            value={yeniKolonRenk}
            onChange={(e) => setYeniKolonRenk(e.target.value)}
            className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0 shrink-0"
            title="Nokta Rengi"
          />
          <input
            type="text"
            value={yeniKolonBaslik}
            onChange={(e) => setYeniKolonBaslik(e.target.value)}
            placeholder="Yeni Kolon Adı (Örn: MEŞHUR LEZZETLER)"
            className="bg-[#120614] border border-purple-900 rounded-xl px-3 py-1.5 text-xs text-white"
          />
          <button
            type="button"
            onClick={kolonEkle}
            className="px-3 py-1.5 rounded-xl bg-purple-900 hover:bg-purple-800 text-white font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Kolon Ekle</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {ayar.kolonlar.map((kolon, kolonIndex) => (
          <div key={kolon.id} className="p-4 rounded-xl bg-[#120614] border border-purple-900/60 space-y-3">
            <div className="flex items-center justify-between border-b border-purple-950 pb-2 gap-2">
              <div className="flex items-center gap-2 flex-1">
                <input
                  type="color"
                  value={kolon.noktaRengi || '#FFB703'}
                  onChange={(e) => {
                    const kopyalar = [...ayar.kolonlar];
                    kopyalar[kolonIndex].noktaRengi = e.target.value;
                    guncelle({ ...ayar, kolonlar: kopyalar });
                  }}
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border-0 shrink-0"
                  title="Nokta Rengi"
                />
                <input
                  type="text"
                  value={kolon.baslik}
                  onChange={(e) => {
                    const kopyalar = [...ayar.kolonlar];
                    kopyalar[kolonIndex].baslik = e.target.value;
                    guncelle({ ...ayar, kolonlar: kopyalar });
                  }}
                  className="bg-[#1E0E22] border border-purple-900 rounded-lg px-2.5 py-1 text-xs text-amber-400 font-black tracking-wider flex-1"
                />
              </div>

              <span className="text-[10px] text-purple-300 font-bold bg-purple-950/80 px-2 py-0.5 rounded">
                {kolon.baglantilar.length} Link
              </span>

              <button
                type="button"
                onClick={() => kolonSil(kolon.id)}
                className="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1 cursor-pointer shrink-0 ml-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Kolonu Sil</span>
              </button>
            </div>

            {/* Link Listesi */}
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {kolon.baglantilar.length === 0 ? (
                <div className="p-3 text-center text-xs text-gray-500 border border-dashed border-purple-900/40 rounded-lg">
                  Bu kolona henüz link eklenmemiş. Aşağıdaki formu kullanarak ekleyebilirsiniz.
                </div>
              ) : (
                kolon.baglantilar.map((link, linkIndex) => {
                  const linkId = link.id || `bg-${linkIndex}`;
                  const acikMi = duzenlenenLinkId === linkId;

                  return (
                    <div key={linkId} className="p-2.5 rounded-lg bg-[#1E0E22] border border-purple-950 text-xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <Globe className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="text-white font-bold truncate">{link.baslik}</span>
                          <span className="text-[10px] text-purple-300 font-mono bg-black/40 px-1.5 py-0.5 rounded truncate max-w-[150px]">
                            {link.link || '#'}
                          </span>
                          {link.kategoriSlug && link.kategoriSlug !== '#' && (
                            <span className="text-[10px] text-amber-300/80 bg-amber-500/10 px-1.5 py-0.2 rounded truncate">
                              {link.kategoriSlug}
                            </span>
                          )}
                          {link.yeniSekmedeAc && (
                            <span title="Yeni sekmede açılır">
                              <ExternalLink className="w-3 h-3 text-emerald-400 shrink-0" />
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setDuzenlenenLinkId(acikMi ? null : linkId)}
                            className="p-1 text-purple-300 hover:text-white cursor-pointer"
                            title="Linki Düzenle"
                          >
                            {acikMi ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Edit3 className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => linkSil(kolonIndex, linkIndex)}
                            className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                            title="Linki Sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Genişletilmiş Düzenleme Alanı */}
                      {acikMi && (
                        <div className="pt-2 border-t border-purple-900/60 grid grid-cols-1 sm:grid-cols-2 gap-2 animate-fadeIn bg-black/20 p-2 rounded-lg">
                          <div>
                            <label className="block text-[10px] text-gray-400 mb-0.5">Link Başlığı</label>
                            <input
                              type="text"
                              value={link.baslik}
                              onChange={(e) => linkGuncelle(kolonIndex, linkIndex, { baslik: e.target.value })}
                              className="w-full bg-[#120614] border border-purple-900 rounded px-2 py-1 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] text-gray-400 mb-0.5">Hedef URL / Web Linki</label>
                            <input
                              type="text"
                              value={link.link}
                              placeholder="https://... veya /kategori/..."
                              onChange={(e) => linkGuncelle(kolonIndex, linkIndex, { link: e.target.value })}
                              className="w-full bg-[#120614] border border-purple-900 rounded px-2 py-1 text-xs text-amber-300 font-mono"
                            />
                            <div className="flex items-center gap-1.5 mt-1 text-[10px]">
                              <button
                                type="button"
                                onClick={() =>
                                  linkGuncelle(kolonIndex, linkIndex, {
                                    link: BASVURU_SAYFA_URL,
                                    kategoriSlug: '#',
                                  })
                                }
                                className="px-1.5 py-0.5 rounded bg-purple-950/80 hover:bg-purple-900 border border-purple-700/60 text-amber-300 font-bold cursor-pointer"
                              >
                                /basvur
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  linkGuncelle(kolonIndex, linkIndex, {
                                    link: CAN_DOSTLAR_SAYFA_URL,
                                    kategoriSlug: '#',
                                  })
                                }
                                className="px-1.5 py-0.5 rounded bg-purple-950/80 hover:bg-purple-900 border border-purple-700/60 text-emerald-300 font-bold cursor-pointer"
                              >
                                /can-dostlar
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  linkGuncelle(kolonIndex, linkIndex, {
                                    link: TOPTAN_SAYFA_URL,
                                    kategoriSlug: '#',
                                  })
                                }
                                className="px-1.5 py-0.5 rounded bg-purple-950/80 hover:bg-purple-900 border border-purple-700/60 text-sky-300 font-bold cursor-pointer"
                              >
                                /toptan
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] text-gray-400 mb-0.5">Kategori Eşleştirmesi</label>
                            <select
                              value={link.kategoriSlug || '#'}
                              onChange={(e) => linkGuncelle(kolonIndex, linkIndex, { kategoriSlug: e.target.value })}
                              className="w-full bg-[#120614] border border-purple-900 rounded px-2 py-1 text-xs text-purple-300"
                            >
                              <option value="#">Özel / Bağımsız Link</option>
                              {kategoriler.map((kat) => (
                                <option key={kat.id || kat.ad} value={kat.ad}>{kat.ad}</option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center gap-2 pt-4">
                            <label className="flex items-center gap-1.5 text-[11px] text-purple-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(link.yeniSekmedeAc)}
                                onChange={(e) => linkGuncelle(kolonIndex, linkIndex, { yeniSekmedeAc: e.target.checked })}
                                className="rounded text-amber-500 focus:ring-0"
                              />
                              <span>Yeni sekmede aç (target="_blank")</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Yeni Link Ekle Formu */}
            <div className="pt-2 border-t border-purple-950 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Link Başlığı (Örn: Haşhaşlı Bükme)"
                  value={linkBasliklari[kolon.id] || ''}
                  onChange={(e) => setLinkBasliklari({ ...linkBasliklari, [kolon.id]: e.target.value })}
                  className="bg-[#1E0E22] border border-purple-900 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Hedef URL (Örn: /basvur veya https://...)"
                  value={linkAdresleri[kolon.id] || ''}
                  onChange={(e) => setLinkAdresleri({ ...linkAdresleri, [kolon.id]: e.target.value })}
                  className="bg-[#1E0E22] border border-purple-900 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span className="text-gray-400">Hızlı hedef:</span>
                <button
                  type="button"
                  onClick={() => {
                    setLinkAdresleri({ ...linkAdresleri, [kolon.id]: BASVURU_SAYFA_URL });
                    setLinkKategorileri({ ...linkKategorileri, [kolon.id]: '#' });
                    if (!linkBasliklari[kolon.id]?.trim()) {
                      setLinkBasliklari({ ...linkBasliklari, [kolon.id]: 'İş Ortağı & Mutfak Başvurusu' });
                    }
                  }}
                  className="px-2 py-0.5 rounded bg-purple-950/80 hover:bg-purple-900 border border-purple-700/60 text-amber-300 font-bold cursor-pointer"
                >
                  /basvur
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLinkAdresleri({ ...linkAdresleri, [kolon.id]: CAN_DOSTLAR_SAYFA_URL });
                    setLinkKategorileri({ ...linkKategorileri, [kolon.id]: '#' });
                    if (!linkBasliklari[kolon.id]?.trim()) {
                      setLinkBasliklari({ ...linkBasliklari, [kolon.id]: 'Afyon Can Dostlar' });
                    }
                  }}
                  className="px-2 py-0.5 rounded bg-purple-950/80 hover:bg-purple-900 border border-purple-700/60 text-emerald-300 font-bold cursor-pointer"
                >
                  /can-dostlar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLinkAdresleri({ ...linkAdresleri, [kolon.id]: TOPTAN_SAYFA_URL });
                    setLinkKategorileri({ ...linkKategorileri, [kolon.id]: '#' });
                    if (!linkBasliklari[kolon.id]?.trim()) {
                      setLinkBasliklari({ ...linkBasliklari, [kolon.id]: 'Toptan Kiler' });
                    }
                  }}
                  className="px-2 py-0.5 rounded bg-purple-950/80 hover:bg-purple-900 border border-purple-700/60 text-sky-300 font-bold cursor-pointer"
                >
                  /toptan
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2 justify-between">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <select
                    value={linkKategorileri[kolon.id] || (kategoriler[0]?.ad || '#')}
                    onChange={(e) => setLinkKategorileri({ ...linkKategorileri, [kolon.id]: e.target.value })}
                    className="flex-1 sm:flex-initial bg-[#1E0E22] border border-purple-900 rounded-lg px-2 py-1.5 text-xs text-purple-300"
                  >
                    <option value="#">Özel / Bağımsız Link</option>
                    {kategoriler.map((kat) => (
                      <option key={kat.id || kat.ad} value={kat.ad}>{kat.ad}</option>
                    ))}
                  </select>

                  <label className="flex items-center gap-1.5 text-[11px] text-purple-300 cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={Boolean(linkYeniSekme[kolon.id])}
                      onChange={(e) => setLinkYeniSekme({ ...linkYeniSekme, [kolon.id]: e.target.checked })}
                      className="rounded text-amber-500 focus:ring-0"
                    />
                    <span>Yeni sekme</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => linkEkle(kolonIndex, kolon.id)}
                  className="w-full sm:w-auto px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-gray-950 font-extrabold text-xs cursor-pointer flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Link Ekle</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

