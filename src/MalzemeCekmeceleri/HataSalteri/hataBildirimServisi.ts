import { MYSQL_API_URL, phpApiBasliklariniOlustur } from '@/src/veritabani/MariaDbServisi';
import { belgeKaydet } from '@/src/veritabani/VeritabaniServisi';
import { HataBildirimVerisi } from './SistemDurumuTipleri';

const TEKRAR_SURESI_MS = 60_000;
const OTURUM_HATA_LIMITI = 10;

const gonderilenHataZamanlari = new Map<string, number>();
let oturumHataSayaci = 0;
let kureselDinleyiciKurulu = false;

const YOK_SAYILACAK_IFADELER = [
  'resizeobserver loop',
  'websocket',
  'hmr',
  'aborterror',
  'failed to fetch',
  'load failed',
  'networkerror',
  'script error.',
  'non-error promise rejection',
];

function yokSayilacakHataMi(mesaj: string): boolean {
  const kucuk = mesaj.toLowerCase();
  return YOK_SAYILACAK_IFADELER.some((ifade) => kucuk.includes(ifade));
}

function hataKoduOlustur(): string {
  return `HT-${Date.now().toString(36).slice(-4).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;
}

function imzaOlustur(mesaj: string, kaynak: string): string {
  return `${kaynak}|${mesaj.slice(0, 120)}`.toLowerCase();
}

export async function sistemHatasiBildir(veri: HataBildirimVerisi): Promise<string> {
  const hataKodu = hataKoduOlustur();
  const temizMesaj = String(veri.mesaj || 'Bilinmeyen sistemsel hata').trim().slice(0, 260);
  const kaynak =
    String(veri.kaynak || (typeof window !== 'undefined' ? window.location.pathname : '/')).trim().slice(0, 120) || '/';
  const uygulama = String(veri.uygulama || 'Patron Yönetim Paneli').trim().slice(0, 60);
  const tur = veri.tur || 'beklenmeyen_hata';
  const simdi = Date.now();
  const simdiIso = new Date(simdi).toISOString();

  if (tur !== 'test') {
    if (yokSayilacakHataMi(temizMesaj)) return hataKodu;
    if (oturumHataSayaci >= OTURUM_HATA_LIMITI) return hataKodu;
    const imza = imzaOlustur(temizMesaj, kaynak);
    const sonZaman = gonderilenHataZamanlari.get(imza) || 0;
    if (simdi - sonZaman < TEKRAR_SURESI_MS) return hataKodu;
    gonderilenHataZamanlari.set(imza, simdi);
    oturumHataSayaci++;
  }

  const ozetMetin = `[${uygulama}] ${temizMesaj}`;
  let apiBasarili = false;

  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=sistem_hatasi_bildir`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({
        hata_kodu: hataKodu,
        mesaj: temizMesaj,
        detay: String(veri.detay || '').slice(0, 500),
        kaynak,
        uygulama,
        tur,
      }),
    });
    if (yanit.ok) {
      const json = await yanit.json().catch(() => null);
      apiBasarili = json?.durum === 'basarili';
    }
  } catch {
    apiBasarili = false;
  }

  if (!apiBasarili) {
    const bildirimId = `pb_hata_${Date.now()}`;
    await Promise.allSettled([
      belgeKaydet('patron_bildirimleri', bildirimId, {
        id: bildirimId,
        tur: 'sistem_hatasi',
        baslik: tur === 'test' ? `Test Hata Bildirimi (${hataKodu})` : `Sistem Hatası Algılandı (${hataKodu}) 🚨`,
        detay: `${ozetMetin} | Ekran: ${kaynak}`,
        tarihSaat: new Date(simdi).toLocaleString('tr-TR'),
        olusturma_tarihi: simdiIso,
        okundu_mu: false,
        hedefSekme: 'sistem_bakim_salteri',
        ilgiliKimlik: hataKodu,
      }),
      belgeKaydet('genel_ayarlar', 'sistem_durumu', {
        id: 'sistem_durumu',
        son_hata_ozeti: ozetMetin,
        son_hata_kaynagi: kaynak,
        son_hata_zamani: simdiIso,
        son_hata_kodu: hataKodu,
        guncellenme_tarihi: simdiIso,
      }),
    ]);
  }

  return hataKodu;
}

export function kureselHataDinleyicisiniBaslat(): void {
  if (typeof window === 'undefined' || kureselDinleyiciKurulu) return;
  kureselDinleyiciKurulu = true;

  window.addEventListener('error', (olay) => {
    const mesaj = olay?.message || olay?.error?.message || '';
    if (!mesaj || yokSayilacakHataMi(mesaj)) return;
    void sistemHatasiBildir({
      mesaj,
      detay: olay?.error?.stack || `${olay?.filename || ''}:${olay?.lineno || 0}`,
      kaynak: window.location.pathname,
      tur: 'beklenmeyen_hata',
    });
  });

  window.addEventListener('unhandledrejection', (olay) => {
    const sebep = olay?.reason;
    const mesaj =
      typeof sebep === 'string'
        ? sebep
        : sebep?.message || '';
    if (!mesaj || yokSayilacakHataMi(mesaj)) return;
    void sistemHatasiBildir({
      mesaj,
      detay: sebep?.stack || '',
      kaynak: window.location.pathname,
      tur: 'soz_hatasi',
    });
  });
}
