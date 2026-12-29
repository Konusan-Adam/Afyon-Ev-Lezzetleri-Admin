export const MYSQL_API_URL = 'https://api.afyonevlezzetleri.com.tr/api.php';
export const MARIADB_API_URL = MYSQL_API_URL;

export const AKTIF_SIPARIS_KOLEKSIYONLARI = new Set<string>([
  'siparisler',
  'sube_siparisleri',
  'patron_bildirimleri',
]);

export const CANLI_YOKLAMA_KOLEKSIYONLARI = new Set<string>([
  'siparisler',
  'sube_siparisleri',
  'tamamlanan_siparisler',
  'kacirilan_siparisler',
  'kurye_konumlari',
  'kullanicilar',
  'ortak_sepetler',
  'ortak_sepet_elemanlari',
  'ortak_sepet_katilimcilari',
  'sepet_elemanlari',
  'patron_bildirimleri',
  'canli_trafik',
  'sistem_uyari_bandi',
  'toplu_siparis_talepleri',
  'toplu_siparis_paylari',
  'degerlendirmeler',
]);

export function aktifSiparisKoleksiyonuMu(koleksiyonAdi: string): boolean {
  return AKTIF_SIPARIS_KOLEKSIYONLARI.has(String(koleksiyonAdi || '').trim());
}

export function canliYoklamaKoleksiyonuMu(koleksiyonAdi: string): boolean {
  return CANLI_YOKLAMA_KOLEKSIYONLARI.has(String(koleksiyonAdi || '').trim());
}

export interface MariaDbKoleksiyonSonucu<T> {
  veriler: T[];
  hataOlustu: boolean;
}

export interface MariaDbBelgeSonucu<T> {
  veri: T | null;
  baglantiHatasi: boolean;
  httpDurumu?: number;
  hataMesaji?: string;
}

export interface MariaDbSaglikSonucu {
  basarili: boolean;
  mesaj: string;
  koleksiyonlar: string[];
}

export type MariaDbSorguParametresi =
  | { koleksiyon: string; alan: string; deger: unknown; maks?: number }
  | { koleksiyon: string; alan: string; degerler: unknown[]; maks?: number }
  | { koleksiyon: string; belge_idleri: string[]; maks?: number };

export interface SubeStokKalem {
  urunId: string;
  adet: number;
}

export interface AktifSiparisIstegi {
  koleksiyon?: 'siparisler' | 'sube_siparisleri' | 'patron_bildirimleri' | string;
  son_zaman?: string;
  mutfak_id?: string;
  sube_id?: string;
  kurye_id?: string;
  maks?: number;
  yetkiliPanel?: boolean;
}

export interface AktifSiparisSonucu<T> {
  veriler: T[];
  sunucuZamani?: string;
  sonZaman?: string;
  degisiklikVar: boolean;
  tamListe: boolean;
  silinenIdler: string[];
  hataOlustu: boolean;
}

function tanimsizAlanlariTemizle(obj: any): any {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return obj.toISOString();
  if (Array.isArray(obj)) return obj.map(tanimsizAlanlariTemizle);
  const sonuc: Record<string, unknown> = {};
  for (const anahtar of Object.keys(obj)) {
    const deger = obj[anahtar];
    if (deger !== undefined) {
      sonuc[anahtar] = tanimsizAlanlariTemizle(deger);
    }
  }
  return sonuc;
}

async function guvenliJsonOku(yanit: Response): Promise<Record<string, any> | null> {
  try {
    return (await yanit.json()) as Record<string, any>;
  } catch {
    return null;
  }
}

function sunucuZamanAsimiSinyali(ms = 5000): AbortSignal | undefined {
  if (typeof window === 'undefined' && typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal) {
    return AbortSignal.timeout(ms);
  }
  return undefined;
}

function agHatasiSessizMi(): boolean {
  return typeof window === 'undefined';
}

const MAKS_ESZAMANLI_OKUMA = 5;
let aktifOkumaSayisi = 0;
interface OkumaGorevi {
  yuksekOncelik: boolean;
  baslat: () => void;
}
const okumaKuyrugu: OkumaGorevi[] = [];

function kuyrukIlerlet(): void {
  while (aktifOkumaSayisi < MAKS_ESZAMANLI_OKUMA && okumaKuyrugu.length > 0) {
    const siradaki = okumaKuyrugu.shift();
    if (!siradaki) break;
    aktifOkumaSayisi += 1;
    siradaki.baslat();
  }
}

function siraliFetchCalistir<T>(is: () => Promise<T>, yuksekOncelik = false): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const gorev: OkumaGorevi = {
      yuksekOncelik,
      baslat: () => {
        is()
          .then(resolve, reject)
          .finally(() => {
            aktifOkumaSayisi = Math.max(0, aktifOkumaSayisi - 1);
            kuyrukIlerlet();
          });
      },
    };
    if (yuksekOncelik) {
      const ilkDusukIdx = okumaKuyrugu.findIndex((g) => !g.yuksekOncelik);
      if (ilkDusukIdx === -1) {
        okumaKuyrugu.push(gorev);
      } else {
        okumaKuyrugu.splice(ilkDusukIdx, 0, gorev);
      }
    } else {
      okumaKuyrugu.push(gorev);
    }
    kuyrukIlerlet();
  });
}

const PHP_API_GIZLI_ANAHTARI =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_PHP_API_GIZLI_ANAHTARI) ||
  '5v2rJMA9';

/**
 * Mutfak, Kurye, Şube ve Admin panellerinde X-Api-Key başlığını ekler.
 * Müşteri Ana Vitrini (yetkiliPanel === false) isteklerinde güvenlik gereği X-Api-Key kesinlikle gönderilmez.
 */
export function phpApiBasliklariniOlustur(secenek?: {
  json?: boolean;
  yetkiliPanel?: boolean;
}): Record<string, string> {
  const basliklar: Record<string, string> = {};
  if (secenek?.json) {
    basliklar['Content-Type'] = 'application/json';
  }
  if (secenek?.yetkiliPanel !== false && PHP_API_GIZLI_ANAHTARI) {
    basliklar['X-Api-Key'] = String(PHP_API_GIZLI_ANAHTARI);
  }
  return basliklar;
}

async function mariaDbPost(
  islem: string,
  govde: Record<string, unknown>,
  yetkiliPanel = true
): Promise<Record<string, any> | null> {
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=${encodeURIComponent(islem)}`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel }),
      body: JSON.stringify(tanimsizAlanlariTemizle(govde)),
      signal: sunucuZamanAsimiSinyali(5000),
    });
    const json = await guvenliJsonOku(yanit);
    if (!yanit.ok) {
      return json || { durum: 'hata', mesaj: `HTTP ${yanit.status}` };
    }
    return json;
  } catch (hata: any) {
    if (!agHatasiSessizMi()) {
      console.warn(`MySQL API ${islem} post bağlantı uyarısı:`, hata?.message || 'Bağlantı hatası');
    }
    return { durum: 'hata', mesaj: 'Sunucu bağlantı hatası' };
  }
}

export async function mariaDbSaglikKontrol(): Promise<MariaDbSaglikSonucu> {
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=saglik`, {
      method: 'GET',
      headers: phpApiBasliklariniOlustur({ yetkiliPanel: true }),
      cache: 'no-store',
    });
    const json = await guvenliJsonOku(yanit);
    if (yanit.ok && json?.durum === 'basarili') {
      return {
        basarili: true,
        mesaj: String(json.mesaj || 'MySQL PHP API aktif'),
        koleksiyonlar: Array.isArray(json.koleksiyonlar) ? json.koleksiyonlar : [],
      };
    }
    return {
      basarili: false,
      mesaj: String(json?.mesaj || `HTTP ${yanit.status}`),
      koleksiyonlar: [],
    };
  } catch (hata: any) {
    return {
      basarili: false,
      mesaj: hata?.message || 'MySQL API sunucusuna erişilemedi',
      koleksiyonlar: [],
    };
  }
}

export async function mariaDbKoleksiyonGetirDetayli<T>(
  koleksiyon: string,
  maks = 1000
): Promise<MariaDbKoleksiyonSonucu<T>> {
  const yuksekOncelik =
    koleksiyon === 'kurye_konumlari' ||
    koleksiyon === 'tamamlanan_siparisler' ||
    aktifSiparisKoleksiyonuMu(koleksiyon);
  return siraliFetchCalistir(async () => {
    try {
      const url = `${MYSQL_API_URL}?islem=koleksiyon_getir&koleksiyon=${encodeURIComponent(koleksiyon)}&maks=${encodeURIComponent(String(maks))}`;
      const yanit = await fetch(url, {
        method: 'GET',
        headers: phpApiBasliklariniOlustur({ yetkiliPanel: true }),
        cache: 'no-store',
        signal: sunucuZamanAsimiSinyali(8000),
      });
      const json = await guvenliJsonOku(yanit);
      if (yanit.ok && json?.durum === 'basarili' && Array.isArray(json.veriler)) {
        return { veriler: json.veriler as T[], hataOlustu: false };
      }
      return { veriler: [], hataOlustu: true };
    } catch (hata: any) {
      if (!agHatasiSessizMi()) {
        console.warn(`MySQL API ${koleksiyon} okuma hatası:`, hata?.message || 'Bağlantı hatası');
      }
      return { veriler: [], hataOlustu: true };
    }
  }, yuksekOncelik);
}

export async function mariaDbKoleksiyonGetir<T>(koleksiyon: string, maks = 1000): Promise<T[]> {
  const sonuc = await mariaDbKoleksiyonGetirDetayli<T>(koleksiyon, maks);
  return sonuc.veriler;
}

export async function mariaDbAktifSiparisleriGetir<T = Record<string, any>>(
  istek: AktifSiparisIstegi = {}
): Promise<AktifSiparisSonucu<T>> {
  return siraliFetchCalistir(async () => {
    try {
      const params = new URLSearchParams();
      params.set('islem', 'aktif_siparisler_getir');
      if (istek.koleksiyon) params.set('koleksiyon', istek.koleksiyon);
      if (istek.son_zaman) params.set('son_zaman', istek.son_zaman);
      if (istek.mutfak_id) params.set('mutfak_id', istek.mutfak_id);
      if (istek.sube_id) params.set('sube_id', istek.sube_id);
      if (istek.kurye_id) params.set('kurye_id', istek.kurye_id);
      if (istek.maks) params.set('maks', String(istek.maks));

      const url = `${MYSQL_API_URL}?${params.toString()}`;
      const yanit = await fetch(url, {
        method: 'GET',
        headers: phpApiBasliklariniOlustur({ yetkiliPanel: istek.yetkiliPanel ?? true }),
        cache: 'no-store',
        signal:
          typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
            ? AbortSignal.timeout(8000)
            : undefined,
      });
      const json = await guvenliJsonOku(yanit);
    if (yanit.ok && json?.durum === 'basarili') {
      const hamVeriler = Array.isArray(json.veriler)
        ? json.veriler
        : istek.koleksiyon === 'sube_siparisleri' && Array.isArray(json.sube_siparisleri)
        ? json.sube_siparisleri
        : istek.koleksiyon === 'patron_bildirimleri' && Array.isArray(json.patron_bildirimleri)
        ? json.patron_bildirimleri
        : istek.koleksiyon === 'patron_bildirimleri' && Array.isArray(json.bildirimler)
        ? json.bildirimler
        : Array.isArray(json.siparisler)
        ? json.siparisler
        : [];
      const silinenIdler = Array.isArray(json.silinen_idler)
        ? json.silinen_idler.map((x: unknown) => String(x))
        : [];
      const sunucuZamani =
        typeof json.sunucu_zamani === 'string' && json.sunucu_zamani
          ? json.sunucu_zamani
          : typeof json.son_zaman === 'string' && json.son_zaman
          ? json.son_zaman
          : undefined;
      const degisiklikVar = json.degisiklik_var !== false;
      const tamListe = degisiklikVar && json.tam_liste !== false;
      return {
        veriler: hamVeriler as T[],
        sunucuZamani,
        sonZaman: sunucuZamani,
        degisiklikVar,
        tamListe,
        silinenIdler,
        hataOlustu: false,
      };
    }
    return {
      veriler: [],
      degisiklikVar: false,
      tamListe: !istek.son_zaman,
      silinenIdler: [],
      hataOlustu: true,
    };
  } catch {
    return {
      veriler: [],
      degisiklikVar: false,
      tamListe: !istek.son_zaman,
      silinenIdler: [],
      hataOlustu: true,
    };
  }
  }, true);
}

export async function mariaDbSiparisOlusturAtomik(param: {
  koleksiyon: 'siparisler' | 'sube_siparisleri';
  belge_id: string;
  siparis: Record<string, any>;
  kalemler?: SubeStokKalem[];
  yetkiliPanel?: boolean;
}): Promise<{ basarili: boolean; id?: string; mesaj?: string; veri?: Record<string, any> }> {
  try {
    const temizSiparis = tanimsizAlanlariTemizle({ id: param.belge_id, ...param.siparis });
    const temizKalemler = (param.kalemler || [])
      .map((k) => ({ urunId: String(k.urunId || '').trim(), adet: Number(k.adet || 0) }))
      .filter((k) => k.urunId && k.adet > 0);

    const json = await mariaDbPost(
      'siparis_olustur_atomik',
      {
        koleksiyon: param.koleksiyon,
        belge_id: param.belge_id,
        veri: temizSiparis,
        siparis: temizSiparis,
        kalemler: temizKalemler,
      },
      param.yetkiliPanel ?? true
    );

    if (json?.durum === 'basarili') {
      mariaDbYerelYenile(param.koleksiyon, true);
      mariaDbYerelYenile('sube_stoklari', true);
      return {
        basarili: true,
        id: String(json.id || param.belge_id),
        veri: (json.veri as Record<string, any>) || temizSiparis,
      };
    }

    return {
      basarili: false,
      mesaj: String(json?.mesaj || 'Sipariş atomik olarak oluşturulamadı.'),
    };
  } catch (hata: any) {
    return {
      basarili: false,
      mesaj: hata?.message || 'Sipariş oluşturma sunucu hatası.',
    };
  }
}

export async function mariaDbFcmTokenKaydet(param: {
  koleksiyon: 'mutfaklar' | 'gel_al_subeleri' | 'kullanicilar';
  hedef_tablo: 'mutfaklar' | 'gel_al_subeleri' | 'kullanicilar';
  hedef_id: string;
  fcm_token: string;
}): Promise<boolean> {
  if (!param.hedef_id || !param.fcm_token) return false;
  const json = await mariaDbPost(
    'fcm_token_kaydet',
    {
      koleksiyon: param.koleksiyon,
      hedef_tablo: param.hedef_tablo,
      hedef_id: param.hedef_id,
      fcm_token: param.fcm_token,
    },
    true
  );
  return json?.durum === 'basarili';
}

export async function mariaDbBelgeGetirDetayli<T>(
  koleksiyon: string,
  belgeId: string
): Promise<MariaDbBelgeSonucu<T>> {
  try {
    const url = `${MYSQL_API_URL}?islem=belge_getir&koleksiyon=${encodeURIComponent(koleksiyon)}&belge_id=${encodeURIComponent(belgeId)}`;
    const yanit = await fetch(url, {
      method: 'GET',
      headers: phpApiBasliklariniOlustur({ yetkiliPanel: true }),
      cache: 'no-store',
      signal: sunucuZamanAsimiSinyali(4000),
    });
    const json = await guvenliJsonOku(yanit);
    if (yanit.ok && json?.durum === 'basarili') {
      return { veri: (json.veri as T | null) ?? null, baglantiHatasi: false };
    }
    const sunucuMesaji =
      typeof json?.mesaj === 'string' && json.mesaj.trim()
        ? json.mesaj.trim()
        : '';
    return {
      veri: null,
      baglantiHatasi: true,
      httpDurumu: yanit.status,
      hataMesaji: sunucuMesaji || `Sunucu yanıtı geçersiz (HTTP ${yanit.status})`,
    };
  } catch (hata: any) {
    const mesaj = String(hata?.message || 'Bağlantı / CORS hatası');
    if (!agHatasiSessizMi()) {
      console.warn(`MySQL API ${koleksiyon}/${belgeId} belge okuma hatası:`, mesaj);
    }
    return { veri: null, baglantiHatasi: true, hataMesaji: mesaj };
  }
}

export async function mariaDbBelgeGetir<T>(koleksiyon: string, belgeId: string): Promise<T | null> {
  const sonuc = await mariaDbBelgeGetirDetayli<T>(koleksiyon, belgeId);
  return sonuc.veri;
}

export async function mariaDbSorgula<T>(param: MariaDbSorguParametresi): Promise<T[]> {
  try {
    const json = await mariaDbPost('sorgula', param as Record<string, unknown>);
    if (json?.durum === 'basarili' && Array.isArray(json.veriler)) {
      return json.veriler as T[];
    }
    return [];
  } catch (hata: any) {
    if (!agHatasiSessizMi()) {
      console.warn(`MySQL API ${param.koleksiyon} sorgula hatası:`, hata?.message || 'Bağlantı hatası');
    }
    return [];
  }
}

export async function mariaDbBelgeKaydet(
  koleksiyon: string,
  belgeId: string,
  veri: Record<string, any>,
  merge = true
): Promise<boolean> {
  try {
    const temizVeri = tanimsizAlanlariTemizle({ id: belgeId, ...veri });
    const json = await mariaDbPost('belge_kaydet', {
      koleksiyon,
      belge_id: belgeId,
      veri: temizVeri,
      merge,
    });
    const basarili = json?.durum === 'basarili';
    if (basarili) {
      mariaDbYerelYenile(koleksiyon, false);
      if (koleksiyon === 'siparisler' || koleksiyon === 'sube_siparisleri') {
        mariaDbYerelYenile('tamamlanan_siparisler', false);
      }
    }
    return basarili;
  } catch (hata) {
    console.error(`MySQL API ${koleksiyon}/${belgeId} kaydetme hatası:`, hata);
    return false;
  }
}

export async function mariaDbBelgeEkle(
  koleksiyon: string,
  veri: Record<string, any>
): Promise<{ basarili: boolean; id?: string }> {
  try {
    const temizVeri = tanimsizAlanlariTemizle(veri);
    const json = await mariaDbPost('belge_ekle', {
      koleksiyon,
      veri: temizVeri,
    });
    if (json?.durum === 'basarili') {
      mariaDbYerelYenile(koleksiyon, false);
      return { basarili: true, id: json.id ? String(json.id) : undefined };
    }
    return { basarili: false };
  } catch (hata) {
    console.error(`MySQL API ${koleksiyon} ekleme hatası:`, hata);
    return { basarili: false };
  }
}

export async function mariaDbBelgeSil(koleksiyon: string, belgeId: string): Promise<boolean> {
  try {
    const json = await mariaDbPost('belge_sil', {
      koleksiyon,
      belge_id: belgeId,
    });
    const basarili = json?.durum === 'basarili';
    if (basarili) {
      const havuzKaydi = mariaDinleyiciHavuzu.get(koleksiyon);
      if (havuzKaydi) {
        havuzKaydi.aktifHarita.delete(String(belgeId));
      }
      mariaDbYerelYenile(koleksiyon, false);
    }
    return basarili;
  } catch (hata) {
    console.error(`MySQL API ${koleksiyon}/${belgeId} silme hatası:`, hata);
    return false;
  }
}

export async function mariaDbSubeStokIslem(
  islem: 'sube_stok_dus' | 'sube_stok_iade',
  kalemler: SubeStokKalem[]
): Promise<{ basarili: boolean; mesaj?: string }> {
  if (!Array.isArray(kalemler) || kalemler.length === 0) {
    return { basarili: true };
  }
  try {
    const temizKalemler = kalemler
      .map((k) => ({ urunId: String(k.urunId || '').trim(), adet: Number(k.adet || 0) }))
      .filter((k) => k.urunId && k.adet > 0);
    if (temizKalemler.length === 0) return { basarili: true };

    const json = await mariaDbPost(islem, {
      koleksiyon: 'sube_stoklari',
      kalemler: temizKalemler,
    });
    if (json?.durum === 'basarili') {
      mariaDbYerelYenile('sube_stoklari');
      return { basarili: true };
    }
    return { basarili: false, mesaj: String(json?.mesaj || 'Şube stok işlemi başarısız.') };
  } catch (hata: any) {
    return { basarili: false, mesaj: hata?.message || 'Şube stok sunucu hatası.' };
  }
}

export async function mariaDbTopluAktar(
  koleksiyon: string,
  belgeler: Array<Record<string, any>>
): Promise<boolean> {
  if (!Array.isArray(belgeler) || belgeler.length === 0) return true;
  try {
    const duzBelgeler = belgeler
      .map((b) => {
        const icerik = b && typeof b.veri === 'object' && !Array.isArray(b.veri) && Object.keys(b).length <= 3 ? { id: b.id, ...b.veri } : b;
        return tanimsizAlanlariTemizle(icerik);
      })
      .filter((b) => b && b.id);

    const json = await mariaDbPost('toplu_aktar', {
      koleksiyon,
      belgeler: duzBelgeler,
    });
    const basarili = json?.durum === 'basarili';
    if (basarili) mariaDbYerelYenile(koleksiyon, aktifSiparisKoleksiyonuMu(koleksiyon));
    return basarili;
  } catch (hata) {
    console.error(`MySQL API ${koleksiyon} toplu aktarım hatası:`, hata);
    return false;
  }
}

export interface PhpZamanDamgasiOlusturYaniti {
  basarili: boolean;
  kaydedildi?: boolean;
  ozetHash?: string;
  sunucuUtc?: string;
  sunucuYerelTr?: string;
  tarihSaat?: string;
  ipAdresi?: string;
  damgaDurumu?: 'rfc3161_onayli' | 'sunucu_muhurlu' | string;
  tsaSaglayici?: string;
  tsaTokenBase64?: string;
  sunucuImzasi?: string;
  mesaj?: string;
}

export async function mariaDbZamanDamgasiOlustur(param: {
  olayTuru: string;
  cihazBilgisi: string;
  veri: Record<string, unknown>;
  kaydet?: boolean;
}): Promise<PhpZamanDamgasiOlusturYaniti> {
  const json = await mariaDbPost(
    'zaman_damgasi_olustur',
    {
      olayTuru: param.olayTuru,
      cihazBilgisi: param.cihazBilgisi,
      veri: param.veri,
      kaydet: param.kaydet !== false,
    },
    true
  );

  const ok = Boolean(json && (json.basarili === true || json.durum === 'basarili'));
  if (!ok) {
    return {
      basarili: false,
      mesaj: String(json?.mesaj || 'PHP API zaman damgası üretilemedi.'),
    };
  }

  return {
    basarili: true,
    kaydedildi: Boolean(json?.kaydedildi ?? json?.kayitBasarili ?? json?.id ?? json?.kimlik),
    ozetHash: json?.ozetHash ? String(json.ozetHash) : undefined,
    sunucuUtc: json?.sunucuUtc ? String(json.sunucuUtc) : undefined,
    sunucuYerelTr: json?.sunucuYerelTr ? String(json.sunucuYerelTr) : undefined,
    tarihSaat: json?.tarihSaat ? String(json.tarihSaat) : undefined,
    ipAdresi: json?.ipAdresi ? String(json.ipAdresi) : undefined,
    damgaDurumu: json?.damgaDurumu ? String(json.damgaDurumu) : undefined,
    tsaSaglayici: json?.tsaSaglayici ? String(json.tsaSaglayici) : undefined,
    tsaTokenBase64: json?.tsaTokenBase64 ? String(json.tsaTokenBase64) : undefined,
    sunucuImzasi: json?.sunucuImzasi ? String(json.sunucuImzasi) : undefined,
  };
}

export async function mariaDbZamanDamgasiDogrula(param: {
  ozetHash: string;
  sunucuUtc?: string;
  ipAdresi?: string;
  sunucuImzasi?: string;
}): Promise<{ basarili: boolean; gecerli: boolean; mesaj?: string }> {
  const json = await mariaDbPost(
    'zaman_damgasi_dogrula',
    {
      ozetHash: param.ozetHash,
      sunucuUtc: param.sunucuUtc || '',
      ipAdresi: param.ipAdresi || '',
      sunucuImzasi: param.sunucuImzasi || '',
    },
    true
  );

  if (!json || (json.basarili === false && json.durum === 'hata')) {
    return {
      basarili: false,
      gecerli: false,
      mesaj: String(json?.mesaj || 'PHP API zaman damgası doğrulanamadı.'),
    };
  }

  return {
    basarili: Boolean(json.basarili ?? json.durum === 'basarili'),
    gecerli: Boolean(json.gecerli),
    mesaj: json.mesaj ? String(json.mesaj) : undefined,
  };
}

// ======================== CANLI YOKLAMA (AKTİF SİPARİŞLER ARKA PLANDA KESİNTİSİZ) ========================

interface MariaAbone {
  aktif: boolean;
  veriCagirimi: (veriler: any[]) => void;
  hataCagirimi?: (yetkiHatasi: boolean) => void;
}

interface MariaDinleyiciHavuzuKaydi {
  aboneler: Set<MariaAbone>;
  ilkVeriAlindi: boolean;
  sonVeri: any[];
  aktifHarita: Map<string, any>;
  sonZaman?: string;
  tamSenkronSayaci: number;
  sonVeriImzasi?: string;
  sonHata: boolean;
  ardisikHataSayisi: number;
  sonrakiDenemeZamani: number;
  sonIstekZamani: number;
  zamanlayici?: ReturnType<typeof setInterval>;
  kapatmaZamanlayici?: ReturnType<typeof setTimeout>;
  yenilemeZamanlayici?: ReturnType<typeof setTimeout>;
  yukleniyor: boolean;
}

const CANLI_POLLING_ARALIGI_MS = 2_000;
const KURYE_KONUM_POLLING_ARALIGI_MS = 2_500;
const TAMAMLANAN_POLLING_ARALIGI_MS = 4_000;
const KULLANICI_POLLING_ARALIGI_MS = 5_000;
const ORTA_POLLING_ARALIGI_MS = 10_000;
const ARKA_PLAN_AKTIF_ARALIK_MS = 5_000;
const SABIT_POLLING_ARALIGI_MS = 60_000;
const CANLI_OKUMA_LIMITI = 500;
const SABIT_OKUMA_LIMITI = 2000;
const HAVUZ_BEKLEME_MS = 10_000;
const MAKS_HATA_BEKLEME_MS = 6_000;
const mariaDinleyiciHavuzu = new Map<string, MariaDinleyiciHavuzuKaydi>();

function yoklamaAraligiGetir(koleksiyonAdi: string): number {
  if (aktifSiparisKoleksiyonuMu(koleksiyonAdi)) return CANLI_POLLING_ARALIGI_MS;
  if (koleksiyonAdi === 'kurye_konumlari') return KURYE_KONUM_POLLING_ARALIGI_MS;
  if (koleksiyonAdi === 'tamamlanan_siparisler') return TAMAMLANAN_POLLING_ARALIGI_MS;
  if (koleksiyonAdi === 'kullanicilar') return KULLANICI_POLLING_ARALIGI_MS;
  if (canliYoklamaKoleksiyonuMu(koleksiyonAdi)) return ORTA_POLLING_ARALIGI_MS;
  return SABIT_POLLING_ARALIGI_MS;
}

function sekmeGizliMi(): boolean {
  return typeof document !== 'undefined' && (document.hidden || document.visibilityState === 'hidden');
}

function siparisKayitAnahtari(kayit: any): string {
  return String(kayit?.id || kayit?.siparis_kodu || kayit?.siparisKodu || '');
}

function enGuncelZamanBul(kayitlar: any[], mevcut?: string): string | undefined {
  let enBuyuk = mevcut || '';
  for (const k of kayitlar) {
    const aday = String(k?.guncellenme_tarihi || k?.guncelleme_tarihi || k?.olusturma_tarihi || '');
    if (aday && aday > enBuyuk) {
      enBuyuk = aday;
    }
  }
  return enBuyuk || undefined;
}

async function kaydiGuncelle(koleksiyonAdi: string, kayit: MariaDinleyiciHavuzuKaydi): Promise<void> {
  const aktifSiparisMi = aktifSiparisKoleksiyonuMu(koleksiyonAdi);
  const gizliMi = sekmeGizliMi();
  if ((!aktifSiparisMi && gizliMi) || kayit.yukleniyor || kayit.aboneler.size === 0) return;

  const simdi = Date.now();
  if (simdi < kayit.sonrakiDenemeZamani) return;
  if (aktifSiparisMi && gizliMi && simdi - kayit.sonIstekZamani < ARKA_PLAN_AKTIF_ARALIK_MS) return;

  kayit.yukleniyor = true;
  kayit.sonIstekZamani = simdi;
  try {
    let yeniVeriler: any[] = [];
    let hataOlustu = false;

    if (aktifSiparisMi) {
      const ilkYuklemeMi = !kayit.ilkVeriAlindi || !kayit.sonZaman;
      kayit.tamSenkronSayaci += 1;

      const sonuc = await mariaDbAktifSiparisleriGetir<any>({
        koleksiyon: koleksiyonAdi,
        son_zaman: ilkYuklemeMi ? undefined : kayit.sonZaman,
        maks: CANLI_OKUMA_LIMITI,
        yetkiliPanel: true,
      });

      hataOlustu = sonuc.hataOlustu;
      if (!hataOlustu) {
        if (sonuc.sunucuZamani) {
          kayit.sonZaman = sonuc.sunucuZamani;
        }

        // degisiklik_var === false döndüğünde mevcut listeyi koru ve gereksiz UI yenilemesi yapma
        if (sonuc.degisiklikVar === false && kayit.ilkVeriAlindi) {
          kayit.sonHata = false;
          return;
        }

        if (sonuc.tamListe || ilkYuklemeMi) {
          const yeniHarita = new Map<string, any>();
          for (const item of sonuc.veriler) {
            const anahtar = siparisKayitAnahtari(item);
            if (anahtar) yeniHarita.set(anahtar, item);
          }
          kayit.aktifHarita = yeniHarita;
        } else {
          for (const silId of sonuc.silinenIdler) {
            kayit.aktifHarita.delete(silId);
          }
          for (const item of sonuc.veriler) {
            const anahtar = siparisKayitAnahtari(item);
            if (anahtar) kayit.aktifHarita.set(anahtar, item);
          }
        }
        kayit.sonZaman = sonuc.sunucuZamani || enGuncelZamanBul(sonuc.veriler, kayit.sonZaman);
        yeniVeriler = Array.from(kayit.aktifHarita.values());
      }
    } else {
      const maks = canliYoklamaKoleksiyonuMu(koleksiyonAdi) ? CANLI_OKUMA_LIMITI : SABIT_OKUMA_LIMITI;
      const sonuc = await mariaDbKoleksiyonGetirDetayli<any>(koleksiyonAdi, maks);
      hataOlustu = sonuc.hataOlustu;
      yeniVeriler = sonuc.veriler;
    }

    if (!hataOlustu) {
      kayit.ardisikHataSayisi = 0;
      kayit.sonrakiDenemeZamani = 0;
      let yeniImza = '';
      try {
        yeniImza = JSON.stringify(yeniVeriler);
      } catch {
        yeniImza = String(Date.now());
      }
      const degistiMi = !kayit.ilkVeriAlindi || kayit.sonVeriImzasi !== yeniImza;
      kayit.sonHata = false;
      if (degistiMi) {
        kayit.sonVeri = yeniVeriler;
        kayit.sonVeriImzasi = yeniImza;
        kayit.ilkVeriAlindi = true;
        for (const abone of [...kayit.aboneler]) {
          if (abone.aktif) abone.veriCagirimi(yeniVeriler);
        }
      }
    } else {
      kayit.sonHata = true;
      kayit.ardisikHataSayisi += 1;
      const beklemeMs = Math.min(
        MAKS_HATA_BEKLEME_MS,
        2_000 * Math.pow(2, Math.max(0, kayit.ardisikHataSayisi - 1))
      );
      kayit.sonrakiDenemeZamani = Date.now() + beklemeMs;
      for (const abone of [...kayit.aboneler]) {
        if (abone.aktif) abone.hataCagirimi?.(false);
      }
    }
  } finally {
    kayit.yukleniyor = false;
  }
}

export function mariaDbYerelYenile(koleksiyonAdi: string, tamSenkronZorla = false): void {
  const kayit = mariaDinleyiciHavuzu.get(koleksiyonAdi);
  const aktifSiparisMi = aktifSiparisKoleksiyonuMu(koleksiyonAdi);
  if (!kayit || kayit.aboneler.size === 0 || (!aktifSiparisMi && sekmeGizliMi())) return;
  if (tamSenkronZorla) {
    kayit.sonZaman = undefined;
    kayit.tamSenkronSayaci = 0;
  }
  if (kayit.yenilemeZamanlayici) clearTimeout(kayit.yenilemeZamanlayici);
  kayit.yenilemeZamanlayici = setTimeout(() => {
    void kaydiGuncelle(koleksiyonAdi, kayit);
  }, 120);
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!sekmeGizliMi()) {
      void (async () => {
        for (const [koleksiyonAdi, kayit] of [...mariaDinleyiciHavuzu.entries()]) {
          if (sekmeGizliMi() && !aktifSiparisKoleksiyonuMu(koleksiyonAdi)) break;
          if (kayit.aboneler.size > 0) {
            await kaydiGuncelle(koleksiyonAdi, kayit);
          }
        }
      })();
    }
  });
}

export function mariaDbKoleksiyonuCanliDinle<T>(
  koleksiyonAdi: string,
  geriCagirim: (veriler: T[]) => void,
  hataCagirim?: (yetkiHatasi: boolean) => void
): () => void {
  const abone: MariaAbone = {
    aktif: true,
    veriCagirimi: geriCagirim as (veriler: any[]) => void,
    hataCagirimi: hataCagirim,
  };

  let kayit = mariaDinleyiciHavuzu.get(koleksiyonAdi);
  if (kayit) {
    if (kayit.kapatmaZamanlayici) {
      clearTimeout(kayit.kapatmaZamanlayici);
      kayit.kapatmaZamanlayici = undefined;
    }
    kayit.aboneler.add(abone);
    if (kayit.ilkVeriAlindi) {
      queueMicrotask(() => {
        if (abone.aktif && kayit?.ilkVeriAlindi) abone.veriCagirimi(kayit.sonVeri as T[]);
      });
    } else if (kayit.sonHata) {
      queueMicrotask(() => {
        if (abone.aktif) abone.hataCagirimi?.(false);
      });
    }
  } else {
    const yeniKayit: MariaDinleyiciHavuzuKaydi = {
      aboneler: new Set([abone]),
      ilkVeriAlindi: false,
      sonVeri: [],
      aktifHarita: new Map(),
      tamSenkronSayaci: 0,
      sonHata: false,
      ardisikHataSayisi: 0,
      sonrakiDenemeZamani: 0,
      sonIstekZamani: 0,
      yukleniyor: false,
    };
    const aktifSiparisMi = aktifSiparisKoleksiyonuMu(koleksiyonAdi);
    const aralikMs = yoklamaAraligiGetir(koleksiyonAdi);
    yeniKayit.zamanlayici = setInterval(() => {
      if (aktifSiparisMi || !sekmeGizliMi()) {
        void kaydiGuncelle(koleksiyonAdi, yeniKayit);
      }
    }, aralikMs);
    mariaDinleyiciHavuzu.set(koleksiyonAdi, yeniKayit);
    kayit = yeniKayit;
    if (aktifSiparisMi || !sekmeGizliMi()) {
      void kaydiGuncelle(koleksiyonAdi, yeniKayit);
    }
  }

  return () => {
    abone.aktif = false;
    if (!kayit) return;
    kayit.aboneler.delete(abone);
    if (kayit.aboneler.size === 0) {
      const hedef = kayit;
      hedef.kapatmaZamanlayici = setTimeout(() => {
        if (hedef.aboneler.size === 0) {
          if (hedef.zamanlayici) clearInterval(hedef.zamanlayici);
          if (hedef.yenilemeZamanlayici) clearTimeout(hedef.yenilemeZamanlayici);
          if (mariaDinleyiciHavuzu.get(koleksiyonAdi) === hedef) {
            mariaDinleyiciHavuzu.delete(koleksiyonAdi);
          }
        }
      }, HAVUZ_BEKLEME_MS);
    }
  };
}
