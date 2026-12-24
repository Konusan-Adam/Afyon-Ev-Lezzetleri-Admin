export type SinyalDurumu = 'canli' | 'eski' | 'yok';
export type KuryeDurumTipi = 'bosta' | 'yolda' | 'molada' | 'cevrimdisi';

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
  gpsAcikMi?: boolean;
  konumIzni?: string;
  gpsDurumMesaji?: string;
}

export const AFYON_MERKEZ_KONUM: [number, number] = [38.7569, 30.5387];
const CANLI_ESIK_MS = 60_000;
const ESKI_ESIK_MS = 300_000;

const BITMIS_SIPARIS_DURUMLARI = new Set([
  'teslim_edildi',
  'teslim',
  'tamamlandi',
  'iptal',
  'iptal_edildi',
  'reddedildi',
  'iade',
  'iade_edildi',
  'arsivlendi',
]);

const YOLDA_SIPARIS_DURUMLARI = new Set([
  'kuryede',
  'yolda',
  'teslimatta',
  'dagitimda',
  'teslim_ediliyor',
  'paketi_aldi',
  'yola_cikti',
  'gorevde',
]);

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

  const aday = ham.durum ?? ham.kurye_durumu ?? ham.calisma_durumu ?? ham.status;
  const metin = aday === undefined || aday === null ? '' : String(aday).trim().toLowerCase();

  if (
    metin === 'cevrimdisi' ||
    metin === 'çevrimdışı' ||
    metin === 'kapali' ||
    metin === 'offline' ||
    metin === 'mesai_disi' ||
    metin === 'gorev_disi' ||
    metin === 'pasif' ||
    ham.aktif_mi === false ||
    ham.cevrimici_mi === false
  ) {
    if (metin === 'yolda' || metin === 'teslimatta' || metin === 'gorevde' || metin === 'kuryede') {
      return 'yolda';
    }
    return 'cevrimdisi';
  }

  if (
    ham.molada_mi === true ||
    ham.mola === true ||
    ham.askida_mi === true ||
    ham.onayli_mi === false ||
    metin === 'molada' ||
    metin === 'mola' ||
    metin === 'break' ||
    metin === 'dinleniyor'
  ) {
    if (metin === 'yolda' || metin === 'teslimatta' || metin === 'gorevde' || metin === 'kuryede') {
      return 'yolda';
    }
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

  if (ham.musait_mi === false) {
    return 'molada';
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

  const hamGpsAcik = ham.gps_acik_mi ?? ham.gpsAcikMi;
  const konumIzniHam = ham.konum_izni ?? ham.konumIzni;
  const konumIzni =
    konumIzniHam !== undefined && konumIzniHam !== null && String(konumIzniHam).trim() !== ''
      ? String(konumIzniHam).trim().toLowerCase()
      : undefined;
  let gpsAcikMi: boolean | undefined;
  if (typeof hamGpsAcik === 'boolean') {
    gpsAcikMi = hamGpsAcik;
  } else if (hamGpsAcik === 0 || hamGpsAcik === '0' || hamGpsAcik === 'false') {
    gpsAcikMi = false;
  } else if (hamGpsAcik === 1 || hamGpsAcik === '1' || hamGpsAcik === 'true') {
    gpsAcikMi = true;
  } else if (konumIzni === 'reddedildi' || konumIzni === 'kapali') {
    gpsAcikMi = false;
  }
  const gpsDurumMesajiHam = ham.gps_durum_mesaji ?? ham.gpsDurumMesaji;
  const gpsDurumMesaji =
    gpsDurumMesajiHam !== undefined && gpsDurumMesajiHam !== null && String(gpsDurumMesajiHam).trim() !== ''
      ? String(gpsDurumMesajiHam).trim()
      : undefined;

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
    gpsAcikMi,
    konumIzni,
    gpsDurumMesaji,
  };
}

export function kuryeGpsKapaliMi(konum?: IslenmisKuryeKonumu): boolean {
  if (!konum) return false;
  if (konum.gpsAcikMi === false) return true;
  if (konum.konumIzni === 'reddedildi' || konum.konumIzni === 'kapali') return true;
  return false;
}

export function kuryeGpsUyariMetni(konum?: IslenmisKuryeKonumu): string {
  if (konum?.gpsDurumMesaji) return konum.gpsDurumMesaji;
  if (konum?.konumIzni === 'reddedildi') return 'Konum izni reddedildi';
  return 'Cihazda GPS / konum servisi kapalı';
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
  return `https://www.google.com/maps/search/?api=1&query=${enlem},${boylam}`;
}

export function androidUygulamaIcindeMi(): boolean {
  return typeof window !== 'undefined' && Boolean((window as any).AfyonAndroidKopru);
}

export async function koordinatPanoyaKopyala(enlem: number, boylam: number): Promise<boolean> {
  const metin = `${enlem.toFixed(6)}, ${boylam.toFixed(6)}`;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(metin);
      return true;
    }
  } catch {
    // Yedek kopyalama denemesi
  }
  try {
    if (typeof document !== 'undefined') {
      const alan = document.createElement('textarea');
      alan.value = metin;
      alan.setAttribute('readonly', 'true');
      alan.style.position = 'fixed';
      alan.style.opacity = '0';
      document.body.appendChild(alan);
      alan.select();
      const sonuc = document.execCommand('copy');
      document.body.removeChild(alan);
      return sonuc;
    }
  } catch {
    // Sessiz geç
  }
  return false;
}

export function yerelHariciHaritaAcabilirMi(): boolean {
  if (typeof window === 'undefined') return true;
  const kopru = (window as any).AfyonAndroidKopru;
  if (!kopru) return true;
  return typeof kopru.hariciLinkAc === 'function';
}

export function hariciHaritaAc(enlem: number, boylam: number): 'acildi' | 'uygulama_ici_yedek' {
  const url = googleHaritalarLinki(enlem, boylam);
  if (typeof window === 'undefined') return 'uygulama_ici_yedek';
  const kopru = (window as any).AfyonAndroidKopru;
  if (kopru) {
    if (typeof kopru.hariciLinkAc === 'function') {
      try {
        const basarili = kopru.hariciLinkAc(url);
        if (basarili) return 'acildi';
      } catch {
        // Uygulama içi yedek haritaya düş
      }
    }
    return 'uygulama_ici_yedek';
  }
  const geciciBaglanti = document.createElement('a');
  geciciBaglanti.href = url;
  geciciBaglanti.target = '_blank';
  geciciBaglanti.rel = 'noopener noreferrer';
  document.body.appendChild(geciciBaglanti);
  geciciBaglanti.click();
  document.body.removeChild(geciciBaglanti);
  return 'acildi';
}

export function siparisAnahtariTemizle(deger: unknown): string {
  return String(deger ?? '')
    .trim()
    .replace(/^#+/, '')
    .toLowerCase();
}

export function siparisAnahtarlariGetir(siparis: any): string[] {
  if (!siparis || typeof siparis !== 'object') return [];
  const adaylar = [
    siparis.id,
    siparis.siparis_id,
    siparis.siparisId,
    siparis.siparis_kodu,
    siparis.siparisKodu,
    siparis.talep_kodu,
  ];
  const benzersiz = new Set<string>();
  for (const aday of adaylar) {
    const temiz = siparisAnahtariTemizle(aday);
    if (temiz) benzersiz.add(temiz);
  }
  return Array.from(benzersiz);
}

export function siparisBittiMi(siparis: any): boolean {
  if (!siparis || typeof siparis !== 'object') return false;
  if (
    siparis.teslim_edildi_mi === true ||
    siparis.teslim_edildi_mi === 1 ||
    siparis.teslim_edildi_mi === '1' ||
    siparis.tamamlandi_mi === true ||
    siparis.tamamlandi_mi === 1 ||
    siparis.tamamlandi_mi === '1' ||
    siparis.iptal_mi === true ||
    siparis.iptal_mi === 1 ||
    siparis.iptal_mi === '1'
  ) {
    return true;
  }
  const durum = String(siparis.durum ?? '').trim().toLowerCase();
  const asama = String(siparis.asama ?? '').trim().toLowerCase();
  return BITMIS_SIPARIS_DURUMLARI.has(durum) || BITMIS_SIPARIS_DURUMLARI.has(asama);
}

export function siparisYoldaMi(siparis: any): boolean {
  if (!siparis || typeof siparis !== 'object') return false;
  if (siparisBittiMi(siparis)) return false;
  const durum = String(siparis.durum ?? siparis.asama ?? '').trim().toLowerCase();
  const asama = String(siparis.asama ?? '').trim().toLowerCase();
  return YOLDA_SIPARIS_DURUMLARI.has(durum) || YOLDA_SIPARIS_DURUMLARI.has(asama);
}

export function siparisKuryeyeAitMi(
  siparis: any,
  kurye: { id?: string; telefon?: string; ad_soyad?: string }
): boolean {
  if (!siparis || typeof siparis !== 'object') return false;
  const hedefId = String(kurye.id ?? '').trim();
  const siparisKuryeId = String(siparis.kurye_id ?? siparis.atanan_kurye_id ?? '').trim();
  if (hedefId && siparisKuryeId && hedefId === siparisKuryeId) return true;

  const hedefTel = telefonNormallestir(kurye.telefon);
  const siparisTel = telefonNormallestir(siparis.kurye_telefon ?? siparis.kuryeTelefon);
  if (hedefTel && siparisTel && hedefTel === siparisTel) return true;

  const hedefAd = String(kurye.ad_soyad ?? '').trim().toLowerCase();
  const siparisAd = String(siparis.atananKurye ?? siparis.kurye_adi ?? '').trim().toLowerCase();
  if (hedefAd && siparisAd && hedefAd !== 'kurye' && hedefAd === siparisAd) return true;

  return false;
}

export function kuryeAktifSiparisiBul(
  kurye: { id?: string; telefon?: string; ad_soyad?: string },
  siparisler: any[] | undefined,
  konum?: IslenmisKuryeKonumu
): any | undefined {
  if (!Array.isArray(siparisler) || siparisler.length === 0) return undefined;

  const yoldakiEslesen = siparisler.find(
    (s) => siparisYoldaMi(s) && siparisKuryeyeAitMi(s, kurye)
  );
  if (yoldakiEslesen) return yoldakiEslesen;

  const konumSiparisId = String(konum?.siparisId ?? '').trim();
  if (konumSiparisId && !konum?.tamamlandiMi) {
    return siparisler.find((s) => {
      if (!siparisYoldaMi(s)) return false;
      const sId = String(s.id ?? s.siparis_kodu ?? s.siparisKodu ?? s.talep_kodu ?? '').trim();
      const sKod = String(s.siparis_kodu ?? s.siparisKodu ?? s.talep_kodu ?? '').trim();
      return sId === konumSiparisId || (sKod && sKod === konumSiparisId);
    });
  }

  return undefined;
}

export function gercekKuryeDurumuHesapla(param: {
  kuryeDurum?: KuryeDurumTipi;
  konum?: IslenmisKuryeKonumu;
  sinyal: SinyalDurumu;
  aktifSiparisVarMi: boolean;
}): KuryeDurumTipi {
  const { kuryeDurum, konum, sinyal, aktifSiparisVarMi } = param;

  if (aktifSiparisVarMi) return 'yolda';

  if (kuryeDurum === 'molada' || (konum?.durum === 'molada' && sinyal !== 'yok')) {
    return 'molada';
  }

  if (
    kuryeDurum === 'cevrimdisi' ||
    (konum?.durum === 'cevrimdisi' && sinyal !== 'canli') ||
    kuryeGpsKapaliMi(konum) ||
    sinyal === 'yok'
  ) {
    return 'cevrimdisi';
  }

  return 'bosta';
}

export function kuryeGorunumEtiketi(durum: KuryeDurumTipi): string {
  if (durum === 'cevrimdisi') return 'Çevrimdışı';
  if (durum === 'molada') return 'Molada';
  if (durum === 'yolda') return 'Yolda';
  return 'Müsait';
}

export interface KuryeOdakDetayi {
  kuryeId?: string;
  kuryeAdi?: string;
  kuryeTelefon?: string;
  siparisId?: string;
}

export function kuryeyiHaritadaOdakla(detay: KuryeOdakDetayi): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('afyon_patron_kurye_odakla', {
      detail: detay,
    })
  );
}


