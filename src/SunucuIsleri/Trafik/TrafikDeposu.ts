import crypto from 'node:crypto';

export type ZiyaretciTuru = 'musteri' | 'bot' | 'supheli_bot';
export type OturumDurumu = 'aktif' | 'cikti';
export type TrafikOlayTipi = 'giris' | 'nabiz' | 'sayfa' | 'tiklama' | 'arama' | 'sepet' | 'cikis';

export interface ZiyaretciOturumu {
  oturumId: string;
  kaynak: 'vitrin' | 'yonetim';
  tur: ZiyaretciTuru;
  botAdi?: string;
  durum: OturumDurumu;
  ip: string;
  cihaz: 'Mobil' | 'Tablet' | 'Masaüstü' | 'Bot';
  tarayici: string;
  isletimSistemi: string;
  ekran?: string;
  dil?: string;
  kullaniciEtiketi?: string;
  sonSayfa: string;
  gezilenSayfalar: string[];
  sonEtkilesim?: string;
  sonEtkilesimler: string[];
  tiklamaSayisi: number;
  geldigiYer: string;
  ilkGirisMs: number;
  sonGorulmeMs: number;
  cikisMs?: number;
  sayfaSayisi: number;
  istekSayisi: number;
  userAgent: string;
}

export interface TrafikOlayKaydi {
  id: string;
  zamanMs: number;
  oturumId: string;
  kaynak: 'vitrin' | 'yonetim';
  tur: ZiyaretciTuru;
  botAdi?: string;
  olay: TrafikOlayTipi;
  sayfa: string;
  hedef?: string;
  ip: string;
  cihaz: string;
}

export interface TrafikGirisVerisi {
  oturumId?: string;
  kaynak: 'vitrin' | 'yonetim';
  olay: TrafikOlayTipi;
  sayfa: string;
  geldigiYer?: string;
  ip: string;
  userAgent: string;
  ekran?: string;
  dil?: string;
  kullaniciEtiketi?: string;
  sonEtkilesim?: string;
  etkilesimler?: string[];
  tiklamaSayisi?: number;
}

const AKTIF_ESIK_MS = 95 * 1000;
const SAKLAMA_SURESI_MS = 24 * 60 * 60 * 1000;
const MAX_OTURUM_SAYISI = 500;
const MAX_OLAY_SAYISI = 150;

const oturumHaritasi = new Map<string, ZiyaretciOturumu>();
const sonOlaylar: TrafikOlayKaydi[] = [];
const ipHizPenceresi = new Map<string, number[]>();

const BILINEN_BOT_IMZALARI: { desen: RegExp; ad: string }[] = [
  { desen: /googlebot|adsbot-google|mediapartners-google/i, ad: 'Googlebot' },
  { desen: /bingbot|msnbot/i, ad: 'Bingbot' },
  { desen: /yandexbot|yandeximages/i, ad: 'YandexBot' },
  { desen: /duckduckbot/i, ad: 'DuckDuckBot' },
  { desen: /applebot/i, ad: 'Applebot' },
  { desen: /gptbot|chatgpt-user|oai-searchbot/i, ad: 'OpenAI Bot' },
  { desen: /claudebot|anthropic-ai/i, ad: 'ClaudeBot' },
  { desen: /perplexitybot/i, ad: 'PerplexityBot' },
  { desen: /bytespider/i, ad: 'Bytespider' },
  { desen: /semrushbot/i, ad: 'SemrushBot' },
  { desen: /ahrefsbot/i, ad: 'AhrefsBot' },
  { desen: /mj12bot/i, ad: 'MajesticBot' },
  { desen: /baiduspider/i, ad: 'BaiduSpider' },
  { desen: /petalbot/i, ad: 'PetalBot' },
  { desen: /facebookexternalhit|meta-externalagent/i, ad: 'Meta Bot' },
  { desen: /whatsapp/i, ad: 'WhatsApp Önizleme' },
  { desen: /telegrambot/i, ad: 'TelegramBot' },
  { desen: /twitterbot/i, ad: 'TwitterBot' },
  { desen: /slackbot/i, ad: 'SlackBot' },
  { desen: /uptimerobot|pingdom|statuscake/i, ad: 'İzleme Botu' },
  { desen: /headlesschrome|puppeteer|playwright|selenium|phantomjs/i, ad: 'Otomasyon / Headless' },
  { desen: /curl\/|wget\/|python-requests|python-urllib|go-http-client|scrapy|axios\/|node-fetch|postmanruntime/i, ad: 'Script / Scraper' },
  { desen: /bot|crawler|spider|slurp|archiver/i, ad: 'Genel Bot' },
];

function temizMetin(deger: unknown, maxUzunluk = 160): string {
  return String(deger || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxUzunluk);
}

function temizOturumId(ham: string | undefined, kaynak: string, ip: string, ua: string): string {
  const duz = String(ham || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  if (duz.length >= 4) return duz;
  const ozet = crypto.createHash('sha1').update(`${kaynak}:${ip}:${ua}`).digest('hex').slice(0, 16);
  return `srv_${ozet}`;
}

function ipAdresiniTemizle(hamIp: string): string {
  const ilk = String(hamIp || '').split(',')[0].trim().replace(/^::ffff:/i, '');
  return ilk.slice(0, 64) || 'Bilinmiyor';
}

function cihazVeTarayiciCozumle(ua: string, isBot: boolean): {
  cihaz: 'Mobil' | 'Tablet' | 'Masaüstü' | 'Bot';
  tarayici: string;
  isletimSistemi: string;
} {
  if (isBot) {
    return { cihaz: 'Bot', tarayici: 'Bot İstemcisi', isletimSistemi: '-' };
  }

  let cihaz: 'Mobil' | 'Tablet' | 'Masaüstü' = 'Masaüstü';
  if (/ipad|tablet|playbook|silk/i.test(ua)) {
    cihaz = 'Tablet';
  } else if (/mobile|iphone|ipod|android.*mobile|windows phone/i.test(ua)) {
    cihaz = 'Mobil';
  } else if (/android/i.test(ua)) {
    cihaz = 'Tablet';
  }

  let tarayici = 'Diğer';
  if (/edg\//i.test(ua)) tarayici = 'Edge';
  else if (/opr\/|opera/i.test(ua)) tarayici = 'Opera';
  else if (/samsungbrowser/i.test(ua)) tarayici = 'Samsung Internet';
  else if (/wv\)|appassets/i.test(ua)) tarayici = 'Android WebView';
  else if (/chrome|crios/i.test(ua)) tarayici = 'Chrome';
  else if (/firefox|fxios/i.test(ua)) tarayici = 'Firefox';
  else if (/safari/i.test(ua)) tarayici = 'Safari';

  let isletimSistemi = 'Diğer';
  if (/android/i.test(ua)) isletimSistemi = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) isletimSistemi = 'iOS';
  else if (/windows/i.test(ua)) isletimSistemi = 'Windows';
  else if (/mac os x|macintosh/i.test(ua)) isletimSistemi = 'macOS';
  else if (/linux/i.test(ua)) isletimSistemi = 'Linux';

  return { cihaz, tarayici, isletimSistemi };
}

function hizSiniriSupheliMi(ip: string, simdi: number): boolean {
  if (!ip || ip === 'Bilinmiyor' || ip === '127.0.0.1' || ip === '::1' || ip === 'localhost') return false;
  const oncekiler = (ipHizPenceresi.get(ip) || []).filter((t) => simdi - t < 60_000);
  oncekiler.push(simdi);
  ipHizPenceresi.set(ip, oncekiler.slice(-120));
  return oncekiler.length >= 80;
}

function ziyaretciTuruBelirle(ua: string, ip: string, simdi: number): {
  tur: ZiyaretciTuru;
  botAdi?: string;
} {
  if (ip === '127.0.0.1' || ip === '::1' || ip === 'localhost') {
    return { tur: 'musteri' };
  }
  for (const imza of BILINEN_BOT_IMZALARI) {
    if (imza.desen.test(ua)) {
      const supheli = /Headless|Scraper|Genel Bot/i.test(imza.ad);
      return { tur: supheli ? 'supheli_bot' : 'bot', botAdi: imza.ad };
    }
  }

  if (!ua || ua.length < 15 || hizSiniriSupheliMi(ip, simdi)) {
    return { tur: 'supheli_bot', botAdi: !ua || ua.length < 15 ? 'Kimliksiz İstemci' : 'Aşırı İstek (Hızlı Tarama)' };
  }

  return { tur: 'musteri' };
}

function eskiKayitlariBudama(simdi: number): void {
  for (const [id, oturum] of oturumHaritasi.entries()) {
    if (simdi - oturum.sonGorulmeMs > SAKLAMA_SURESI_MS) {
      oturumHaritasi.delete(id);
    } else if (oturum.durum === 'aktif' && simdi - oturum.sonGorulmeMs > AKTIF_ESIK_MS) {
      oturum.durum = 'cikti';
      oturum.cikisMs = oturum.sonGorulmeMs;
    }
  }

  if (oturumHaritasi.size > MAX_OTURUM_SAYISI) {
    const sirali = Array.from(oturumHaritasi.values()).sort((a, b) => a.sonGorulmeMs - b.sonGorulmeMs);
    const silinecekAdet = oturumHaritasi.size - MAX_OTURUM_SAYISI;
    for (let i = 0; i < silinecekAdet; i++) {
      oturumHaritasi.delete(sirali[i].oturumId);
    }
  }

  if (ipHizPenceresi.size > 1000) {
    for (const [ip, zamanlar] of ipHizPenceresi.entries()) {
      if (!zamanlar.some((t) => simdi - t < 60_000)) {
        ipHizPenceresi.delete(ip);
      }
    }
  }
}

function etkilesimleriBirlestir(mevcut: string[], gelen?: string[]): string[] {
  if (!gelen || gelen.length === 0) return mevcut;
  const kume = new Set(mevcut);
  for (const oge of gelen) {
    const temiz = temizMetin(oge, 220);
    if (temiz && !kume.has(temiz)) {
      kume.add(temiz);
    }
  }
  return Array.from(kume).slice(-25);
}

function olayMetniAyristir(satir: string): { olay: TrafikOlayTipi; sayfa: string; hedef: string } | null {
  const parcalar = satir.split('|');
  if (parcalar.length < 4) return null;
  const hamTip = parcalar[1];
  const olay: TrafikOlayTipi =
    hamTip === 'sayfa' || hamTip === 'tiklama' || hamTip === 'arama' || hamTip === 'sepet' || hamTip === 'cikis'
      ? hamTip
      : 'giris';
  return {
    olay,
    sayfa: parcalar[2] || '/',
    hedef: parcalar.slice(3).join('|'),
  };
}

export function trafikOlayiKaydet(girdi: TrafikGirisVerisi): void {
  const simdi = Date.now();
  const ip = ipAdresiniTemizle(girdi.ip);
  const ua = temizMetin(girdi.userAgent, 300);
  const sayfa = temizMetin(girdi.sayfa || '/', 160) || '/';
  const geldigiYer = temizMetin(girdi.geldigiYer || 'Doğrudan', 180) || 'Doğrudan';
  const ekran = temizMetin(girdi.ekran, 32) || undefined;
  const dil = temizMetin(girdi.dil, 24) || undefined;
  const kullaniciEtiketi = temizMetin(girdi.kullaniciEtiketi, 100) || undefined;
  const sonEtkilesim = temizMetin(girdi.sonEtkilesim, 220) || undefined;
  const gelenEtkilesimler = Array.isArray(girdi.etkilesimler) ? girdi.etkilesimler : undefined;

  const oturumId = temizOturumId(girdi.oturumId, girdi.kaynak, ip, ua);
  const turSonuc = ziyaretciTuruBelirle(ua, ip, simdi);
  const cihazBilgisi = cihazVeTarayiciCozumle(ua, turSonuc.tur !== 'musteri');

  const mevcut = oturumHaritasi.get(oturumId);
  const ciktiMi = girdi.olay === 'cikis';

  if (mevcut) {
    const sayfaDegisti = mevcut.sonSayfa !== sayfa && girdi.olay !== 'nabiz' && !ciktiMi;
    mevcut.sonGorulmeMs = simdi;
    mevcut.istekSayisi += 1;
    if (ip !== 'Bilinmiyor') mevcut.ip = ip;
    if (ekran) mevcut.ekran = ekran;
    if (dil) mevcut.dil = dil;
    if (kullaniciEtiketi) mevcut.kullaniciEtiketi = kullaniciEtiketi;
    if (sonEtkilesim) mevcut.sonEtkilesim = sonEtkilesim;
    if (typeof girdi.tiklamaSayisi === 'number' && girdi.tiklamaSayisi >= 0) {
      mevcut.tiklamaSayisi = Math.max(mevcut.tiklamaSayisi, Math.round(girdi.tiklamaSayisi));
    }
    if (gelenEtkilesimler) {
      mevcut.sonEtkilesimler = etkilesimleriBirlestir(mevcut.sonEtkilesimler, gelenEtkilesimler);
    }
    if (sayfaDegisti) {
      mevcut.sayfaSayisi += 1;
      mevcut.sonSayfa = sayfa;
      if (mevcut.gezilenSayfalar[mevcut.gezilenSayfalar.length - 1] !== sayfa) {
        mevcut.gezilenSayfalar = [...mevcut.gezilenSayfalar.slice(-9), sayfa];
      }
    } else if (!ciktiMi && mevcut.sonSayfa === '/' && sayfa !== '/') {
      mevcut.sonSayfa = sayfa;
    }

    if (turSonuc.tur !== 'musteri') {
      mevcut.tur = turSonuc.tur;
      mevcut.botAdi = turSonuc.botAdi;
    }
    if (ciktiMi) {
      mevcut.durum = 'cikti';
      mevcut.cikisMs = simdi;
    } else {
      mevcut.durum = 'aktif';
      mevcut.cikisMs = undefined;
    }
  } else {
    const ilkEtkilesimler = etkilesimleriBirlestir(
      [`${simdi}|giris|${sayfa}|Siteye giriş yapıldı`],
      gelenEtkilesimler
    );
    oturumHaritasi.set(oturumId, {
      oturumId,
      kaynak: girdi.kaynak,
      tur: turSonuc.tur,
      botAdi: turSonuc.botAdi,
      durum: ciktiMi ? 'cikti' : 'aktif',
      ip,
      cihaz: cihazBilgisi.cihaz,
      tarayici: cihazBilgisi.tarayici,
      isletimSistemi: cihazBilgisi.isletimSistemi,
      ekran,
      dil,
      kullaniciEtiketi,
      sonSayfa: sayfa,
      gezilenSayfalar: [sayfa],
      sonEtkilesim: sonEtkilesim || `${sayfa} görüntülendi`,
      sonEtkilesimler: ilkEtkilesimler,
      tiklamaSayisi: typeof girdi.tiklamaSayisi === 'number' ? Math.max(0, Math.round(girdi.tiklamaSayisi)) : 0,
      geldigiYer,
      ilkGirisMs: simdi,
      sonGorulmeMs: simdi,
      cikisMs: ciktiMi ? simdi : undefined,
      sayfaSayisi: 1,
      istekSayisi: 1,
      userAgent: ua,
    });
  }

  if (gelenEtkilesimler && gelenEtkilesimler.length > 0) {
    for (const satir of gelenEtkilesimler.slice(-5)) {
      const ayr = olayMetniAyristir(satir);
      if (ayr) {
        sonOlaylar.unshift({
          id: `${simdi}_${Math.random().toString(36).slice(2, 7)}`,
          zamanMs: simdi,
          oturumId,
          kaynak: girdi.kaynak,
          tur: turSonuc.tur,
          botAdi: turSonuc.botAdi,
          olay: ayr.olay,
          sayfa: ayr.sayfa,
          hedef: ayr.hedef,
          ip,
          cihaz: cihazBilgisi.cihaz,
        });
      }
    }
  } else if (girdi.olay !== 'nabiz') {
    sonOlaylar.unshift({
      id: `${simdi}_${Math.random().toString(36).slice(2, 7)}`,
      zamanMs: simdi,
      oturumId,
      kaynak: girdi.kaynak,
      tur: turSonuc.tur,
      botAdi: turSonuc.botAdi,
      olay: girdi.olay,
      sayfa,
      hedef: sonEtkilesim,
      ip,
      cihaz: cihazBilgisi.cihaz,
    });
  }

  if (sonOlaylar.length > MAX_OLAY_SAYISI) {
    sonOlaylar.length = MAX_OLAY_SAYISI;
  }

  eskiKayitlariBudama(simdi);
}

export function trafikRaporunuOlustur() {
  const simdi = Date.now();
  eskiKayitlariBudama(simdi);

  const tumOturumlar = Array.from(oturumHaritasi.values()).sort((a, b) => b.sonGorulmeMs - a.sonGorulmeMs);

  let anlikAktifMusteri = 0;
  let anlikAktifBot = 0;
  let toplamGirisMusteri = 0;
  let toplamGirisBot = 0;
  let toplamCikis = 0;
  let vitrinAktifSayisi = 0;
  let yonetimAktifSayisi = 0;
  let toplamSureSn = 0;
  let toplamTiklama = 0;

  const sayfaSayaci = new Map<string, number>();
  const botSayaci = new Map<string, number>();
  const cihazSayaci = new Map<string, number>();

  for (const o of tumOturumlar) {
    const aktifMi = o.durum === 'aktif' && simdi - o.sonGorulmeMs <= AKTIF_ESIK_MS;
    const kalinanSureSn = Math.max(0, Math.round(((o.cikisMs || o.sonGorulmeMs) - o.ilkGirisMs) / 1000));
    toplamSureSn += kalinanSureSn;
    toplamTiklama += o.tiklamaSayisi || 0;

    if (o.tur === 'musteri') {
      toplamGirisMusteri += 1;
      if (aktifMi) anlikAktifMusteri += 1;
    } else {
      toplamGirisBot += 1;
      if (aktifMi) anlikAktifBot += 1;
      const botEtiketi = o.botAdi || 'Bilinmeyen Bot';
      botSayaci.set(botEtiketi, (botSayaci.get(botEtiketi) || 0) + 1);
    }

    if (!aktifMi) toplamCikis += 1;
    if (aktifMi && o.kaynak === 'vitrin') vitrinAktifSayisi += 1;
    if (aktifMi && o.kaynak === 'yonetim') yonetimAktifSayisi += 1;

    cihazSayaci.set(o.cihaz, (cihazSayaci.get(o.cihaz) || 0) + 1);
    sayfaSayaci.set(o.sonSayfa, (sayfaSayaci.get(o.sonSayfa) || 0) + o.sayfaSayisi);
  }

  return {
    guncellenmeMs: simdi,
    ozet: {
      anlikAktifMusteri,
      anlikAktifBot,
      vitrinAktifSayisi,
      yonetimAktifSayisi,
      toplamGirisMusteri,
      toplamGirisBot,
      toplamCikis,
      toplamTiklama,
      ortalamaSureSn: tumOturumlar.length > 0 ? Math.round(toplamSureSn / tumOturumlar.length) : 0,
    },
    oturumlar: tumOturumlar.slice(0, 100).map((o) => ({
      ...o,
      kalinanSureSn: Math.max(0, Math.round(((o.cikisMs || o.sonGorulmeMs) - o.ilkGirisMs) / 1000)),
    })),
    sonOlaylar: sonOlaylar.slice(0, 60),
    enCokGezilenSayfalar: Array.from(sayfaSayaci.entries())
      .map(([sayfa, goruntulenme]) => ({ sayfa, goruntulenme }))
      .sort((a, b) => b.goruntulenme - a.goruntulenme)
      .slice(0, 10),
    botDagilimi: Array.from(botSayaci.entries())
      .map(([botAdi, sayi]) => ({ botAdi, sayi }))
      .sort((a, b) => b.sayi - a.sayi)
      .slice(0, 8),
    cihazDagilimi: Array.from(cihazSayaci.entries())
      .map(([cihaz, sayi]) => ({ cihaz, sayi }))
      .sort((a, b) => b.sayi - a.sayi),
  };
}

export function trafikKayitlariniTemizle(): void {
  oturumHaritasi.clear();
  sonOlaylar.length = 0;
  ipHizPenceresi.clear();
}
