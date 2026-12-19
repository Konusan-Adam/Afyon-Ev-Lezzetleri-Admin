export type SinyalDurumu = 'canli' | 'eski' | 'yok';
export type KuryeDurumTipi = 'bosta' | 'yolda' | 'molada';

export interface IslenmisKuryeKonumu {
  kayitId: string;
  kuryeId: string;
  kuryeAdi: string;
  kuryeTelefon: string;
  enlem: number;
  boylam: number;
  hizKmh?: number;
  bataryaYuzde?: number;
  dogrulukMetre?: number;
  siparisId?: string;
  aracTipi?: string;
  plaka?: string;
  durum?: KuryeDurumTipi;
  tamamlandiMi: boolean;
  zamanMs: number;
  zamanMetni: string;
}

export const AFYON_MERKEZ_KONUM: [number, number] = [38.7569, 30.5387];
const CANLI_ESIK_MS = 60_000;
const ESKI_ESIK_MS = 300_000;

export function telefonNormallestir(telefon: unknown): string {
  const rakam = String(telefon ?? '').replace(/\D/g, '');
  if (!rakam) return '';
  return rakam.length >= 10 ? rakam.slice(-10) : rakam;
}

function gecerliSayiOku(deger: unknown): number | undefined {
  if (deger === null || deger === undefined || deger === '') return undefined;
  const sayi = Number(deger);
  return Number.isFinite(sayi) ? sayi : undefined;
}

function zamanOkuMs(ham: any): { ms: number; metin: string } {
  const aday =
    ham?.guncellenme_tarihi ||
    ham?.guncellenme_zamani ||
    ham?.guncelleme_tarihi ||
    ham?.son_sinyal_zamani ||
    ham?.olusturma_tarihi ||
    '';
  if (!aday) return { ms: 0, metin: '' };
  if (typeof aday === 'number' && Number.isFinite(aday)) {
    const ms = aday > 1_000_000_000_000 ? aday : aday * 1000;
    return { ms, metin: new Date(ms).toISOString() };
  }
  const metin = String(aday).trim();
  const ms = Date.parse(metin);
  return Number.isFinite(ms) ? { ms, metin } : { ms: 0, metin };
}

export function koordinatGecerliMi(enlem?: number, boylam?: number): boolean {
  if (enlem === undefined || boylam === undefined) return false;
  if (!Number.isFinite(enlem) || !Number.isFinite(boylam)) return false;
  if (enlem === 0 && boylam === 0) return false;
  return enlem >= -90 && enlem <= 90 && boylam >= -180 && boylam <= 180;
}

export function kuryeDurumuCoz(ham: any): KuryeDurumTipi | undefined {
  if (!ham || typeof ham !== 'object') return undefined;

  if (
    ham.molada_mi === true ||
    ham.mola === true ||
    ham.askida_mi === true ||
    ham.onayli_mi === false ||
    ham.aktif_mi === false ||
    ham.musait_mi === false
  ) {
    const hamYazi = String(ham.durum ?? ham.kurye_durumu ?? ham.calisma_durumu ?? '').trim().toLowerCase();
    if (hamYazi === 'yolda' || hamYazi === 'teslimatta' || hamYazi === 'gorevde') {
      return 'yolda';
    }
    return 'molada';
  }

  const aday = ham.durum ?? ham.kurye_durumu ?? ham.calisma_durumu ?? ham.status;
  if (aday === undefined || aday === null || aday === '') return undefined;

  const metin = String(aday).trim().toLowerCase();
  if (
    metin === 'molada' ||
    metin === 'mola' ||
    metin === 'break' ||
    metin === 'pasif' ||
    metin === 'kapali' ||
    metin === 'cevrimdisi' ||
    metin === 'offline' ||
    metin === 'dinleniyor'
  ) {
    return 'molada';
  }
  if (
    metin === 'yolda' ||
    metin === 'teslimatta' ||
    metin === 'gorevde' ||
    metin === 'mesgul' ||
    metin === 'kuryede'
  ) {
    return 'yolda';
  }
  if (
    metin === 'bosta' ||
    metin === 'musait' ||
    metin === 'aktif' ||
    metin === 'online' ||
    metin === 'cevrimici'
  ) {
    return 'bosta';
  }
  return undefined;
}

export function hamKonumuIsle(ham: any): IslenmisKuryeKonumu | null {
  if (!ham || typeof ham !== 'object') return null;
  const enlem = gecerliSayiOku(ham.enlem ?? ham.lat ?? ham.latitude);
  const boylam = gecerliSayiOku(ham.boylam ?? ham.lng ?? ham.lon ?? ham.longitude);
  if (!koordinatGecerliMi(enlem, boylam)) return null;

  const kayitId = String(ham.id ?? ham.kimlik ?? ham.kurye_id ?? '').trim();
  const kuryeId = String(ham.kurye_id ?? ham.kimlik ?? ham.id ?? '').trim();
  if (!kayitId && !kuryeId) return null;

  const { ms, metin } = zamanOkuMs(ham);
  const hizHam = gecerliSayiOku(ham.anlik_hiz_kmh ?? ham.hiz_kmh ?? ham.hiz);
  const bataryaHam = gecerliSayiOku(ham.batarya_yuzde ?? ham.pil_yuzde ?? ham.batarya);
  const dogrulukHam = gecerliSayiOku(ham.dogruluk_m ?? ham.dogruluk);

  return {
    kayitId: kayitId || kuryeId,
    kuryeId: kuryeId || kayitId,
    kuryeAdi: String(ham.kurye_adi ?? ham.ad_soyad ?? 'Kurye'),
    kuryeTelefon: String(ham.kurye_telefon ?? ham.telefon ?? ''),
    enlem: enlem as number,
    boylam: boylam as number,
    hizKmh: hizHam !== undefined && hizHam >= 0 ? Math.round(hizHam) : undefined,
    bataryaYuzde:
      bataryaHam !== undefined && bataryaHam >= 0 && bataryaHam <= 100
        ? Math.round(bataryaHam)
        : undefined,
    dogrulukMetre: dogrulukHam !== undefined && dogrulukHam >= 0 ? Math.round(dogrulukHam) : undefined,
    siparisId: ham.siparis_id ? String(ham.siparis_id) : ham.siparis_kodu ? String(ham.siparis_kodu) : undefined,
    aracTipi: ham.arac_tipi ? String(ham.arac_tipi) : undefined,
    plaka: ham.plaka ? String(ham.plaka) : undefined,
    durum: kuryeDurumuCoz(ham),
    tamamlandiMi: Boolean(ham.tamamlandi_mi),
    zamanMs: ms,
    zamanMetni: metin,
  };
}

export function sinyalDurumuHesapla(zamanMs: number, simdiMs: number): SinyalDurumu {
  if (!zamanMs || zamanMs <= 0) return 'yok';
  const fark = Math.max(0, simdiMs - zamanMs);
  if (fark <= CANLI_ESIK_MS) return 'canli';
  if (fark <= ESKI_ESIK_MS) return 'eski';
  return 'yok';
}

export function goreliZamanFormatla(zamanMs: number, simdiMs: number): string {
  if (!zamanMs || zamanMs <= 0) return 'Zaman bilgisi yok';
  const farkSn = Math.max(0, Math.floor((simdiMs - zamanMs) / 1000));
  if (farkSn < 5) return 'Az önce';
  if (farkSn < 60) return `${farkSn} sn önce`;
  const farkDk = Math.floor(farkSn / 60);
  if (farkDk < 60) return `${farkDk} dk önce`;
  const farkSaat = Math.floor(farkDk / 60);
  if (farkSaat < 24) return `${farkSaat} sa önce`;
  return new Date(zamanMs).toLocaleDateString('tr-TR');
}

export function saatFormatla(zamanMs: number): string {
  if (!zamanMs || zamanMs <= 0) return '--:--:--';
  return new Date(zamanMs).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function kuryeIcinKonumBul(
  konumlar: IslenmisKuryeKonumu[],
  kurye: { id: string; telefon?: string }
): IslenmisKuryeKonumu | undefined {
  const hedefId = String(kurye.id || '').trim();
  const hedefTel = telefonNormallestir(kurye.telefon);

  const eslesenler = konumlar.filter((k) => {
    if (hedefId && (k.kuryeId === hedefId || k.kayitId === hedefId)) return true;
    if (hedefTel && telefonNormallestir(k.kuryeTelefon) === hedefTel) return true;
    return false;
  });

  if (eslesenler.length === 0) return undefined;
  return eslesenler.sort((a, b) => b.zamanMs - a.zamanMs)[0];
}

export function googleHaritalarLinki(enlem: number, boylam: number): string {
  return `https://www.google.com/maps?q=${enlem},${boylam}`;
}
