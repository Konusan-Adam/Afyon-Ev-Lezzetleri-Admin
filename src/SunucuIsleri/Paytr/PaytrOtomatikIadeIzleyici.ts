import { mariaDbKoleksiyonGetirDetayli } from '../../veritabani/MariaDbServisi';
import { paytrAnahtarlariTamMi } from './PaytrAyarOkuyucu';
import { paytrIadeIslemiCalistir } from './PaytrIadeServisi';
import { yonetimPaytrBildirimiYaz } from './PaytrSiparisSenkronYardimcisi';

const KONTROL_ARALIGI_MS = 30_000;
const islenenSiparisler = new Set<string>();
let izleyiciBaslatildi = false;
let taramaDevamEdiyor = false;

function iptalIadeGerekliMi(s: Record<string, any>): boolean {
  const durum = String(s?.durum || '').toLowerCase();
  const asama = String(s?.asama || '').toLowerCase();
  const iptalMi =
    durum === 'iptal' || durum === 'iptal_edildi' || asama === 'iptal' || asama === 'iptal_edildi';
  if (!iptalMi) return false;

  const odemeDurumu = String(s?.odeme_durumu || s?.odemeDurumu || '').toLowerCase();
  if (odemeDurumu !== 'odendi') return false;

  const paytrOid = String(s?.paytr_oid || s?.paytrOid || '').trim();
  if (!paytrOid) return false;

  const iadeDurumu = String(s?.iade_durumu || '').toLowerCase();
  return iadeDurumu !== 'iade_edildi' && iadeDurumu !== 'iade_bekliyor';
}

export async function iptalEdilenPaytrSiparisleriniTara(): Promise<number> {
  if (taramaDevamEdiyor || !paytrAnahtarlariTamMi()) return 0;
  taramaDevamEdiyor = true;
  let islenenAdet = 0;

  try {
    const tablolar: Array<'siparisler' | 'sube_siparisleri' | 'tamamlanan_siparisler'> = [
      'siparisler',
      'sube_siparisleri',
      'tamamlanan_siparisler',
    ];

    for (const tablo of tablolar) {
      const sonuc = await mariaDbKoleksiyonGetirDetayli<Record<string, any>>(tablo, 100);
      if (sonuc.hataOlustu) break;

      for (const s of sonuc.veriler) {
        const siparisId = String(s?.id || '').trim();
        if (!siparisId || islenenSiparisler.has(siparisId) || !iptalIadeGerekliMi(s)) continue;

        islenenSiparisler.add(siparisId);
        const paytrOid = String(s.paytr_oid || s.paytrOid || '').trim();
        const iadeSonuc = await paytrIadeIslemiCalistir({
          merchantOid: paytrOid,
          siparisId,
          gerekce: String(s.iptal_gerekcesi || 'Müşteri/sistem iptali sonrası otomatik PayTR iadesi'),
        });

        if (iadeSonuc.basarili) {
          islenenAdet++;
          await yonetimPaytrBildirimiYaz(
            'PayTR Otomatik Kart İadesi Tamamlandı',
            `#${siparisId} nolu iptal edilen sipariş için ${iadeSonuc.iadeTutarTl?.toFixed(2) || ''} TL karta iade edildi.`,
            siparisId
          );
        } else if (iadeSonuc.durumKodu !== 409) {
          await yonetimPaytrBildirimiYaz(
            'PayTR Otomatik İade Uyarısı',
            `#${siparisId} nolu iptal siparişi için PayTR iadesi başarısız: ${iadeSonuc.mesaj}`,
            siparisId
          );
        }
      }
    }
  } finally {
    taramaDevamEdiyor = false;
  }
  return islenenAdet;
}

export function paytrOtomatikIadeIzleyiciBaslat(): void {
  if (izleyiciBaslatildi || !paytrAnahtarlariTamMi()) return;
  izleyiciBaslatildi = true;
  setTimeout(() => {
    void iptalEdilenPaytrSiparisleriniTara();
  }, 10_000);
  setInterval(() => {
    void iptalEdilenPaytrSiparisleriniTara();
  }, KONTROL_ARALIGI_MS);
}
