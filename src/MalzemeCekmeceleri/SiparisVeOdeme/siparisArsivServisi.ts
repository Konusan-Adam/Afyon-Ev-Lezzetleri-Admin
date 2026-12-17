import { belgeGetir, belgeSil } from '@/src/veritabani/VeritabaniServisi';
import { mariaDbAktifSiparisleriGetir, mariaDbBelgeKaydet, mariaDbSorgula } from '@/src/veritabani/MariaDbServisi';

export type AktifSiparisKoleksiyonu = 'siparisler' | 'sube_siparisleri';

export function siparisTamamlandiMi(kayit: any): boolean {
  const durum = String(kayit?.durum || '').toLowerCase();
  const asama = String(kayit?.asama || '').toLowerCase();
  return (
    durum === 'teslim_edildi' ||
    durum === 'iptal' ||
    durum === 'iptal_edildi' ||
    asama === 'teslim_edildi' ||
    asama === 'iptal' ||
    asama === 'iptal_edildi'
  );
}

/**
 * Teslim edilen veya iptal edilen siparişi önce MariaDB tamamlanan_siparisler koleksiyonuna yazar
 * ve durum:'basarili' cevabını doğrular. Aktif Firestore belgesini HEMEN SİLMEZ.
 */
export async function siparisiTamamlananlaraArsivle(param: {
  id: string;
  kaynakKoleksiyon: AktifSiparisKoleksiyonu;
  tamVeri?: Record<string, any>;
  guncellemeAlani: Record<string, any>;
}): Promise<{ arsivlendi: boolean }> {
  const { id, kaynakKoleksiyon, tamVeri, guncellemeAlani } = param;
  if (!id) return { arsivlendi: false };

  let tabanVeri: Record<string, any> = tamVeri ? { ...tamVeri } : {};
  if (Object.keys(tabanVeri).length === 0) {
    const mevcut = await belgeGetir<Record<string, any>>(kaynakKoleksiyon, id).catch(() => null);
    if (mevcut) tabanVeri = mevcut;
  }

  const temizTaban = { ...tabanVeri };
  delete temizTaban._kaynakKoleksiyonlar;

  const arsivKaydi: Record<string, any> = {
    ...temizTaban,
    ...guncellemeAlani,
    id,
    kaynak_koleksiyon: kaynakKoleksiyon,
    arsivlenme_tarihi: tabanVeri.arsivlenme_tarihi || new Date().toISOString(),
  };

  const basarili = await mariaDbBelgeKaydet('tamamlanan_siparisler', id, arsivKaydi, true);
  return { arsivlendi: basarili };
}

/**
 * Tamamlanmış / iptal edilmiş aktif Firestore kayıtlarını önce MariaDB'deki varlığını doğrulayıp
 * (yoksa MariaDB'ye yazarak) ardından belirli süre geçmişse veya toplu temizlikte Firestore'dan siler.
 */
export async function tamamlananAktifSiparisleriTemizle(secenek?: {
  koleksiyon?: AktifSiparisKoleksiyonu | 'hepsi';
  enAzYasDakika?: number;
}): Promise<{ taranan: number; arsivlenen: number; temizlenen: number }> {
  const hedefKoleksiyonlar: AktifSiparisKoleksiyonu[] =
    secenek?.koleksiyon === 'siparisler'
      ? ['siparisler']
      : secenek?.koleksiyon === 'sube_siparisleri'
      ? ['sube_siparisleri']
      : ['siparisler', 'sube_siparisleri'];

  const enAzYasDakika = Math.max(0, Number(secenek?.enAzYasDakika ?? 120));
  const simdiMs = Date.now();
  let taranan = 0;
  let arsivlenen = 0;
  let temizlenen = 0;

  for (const kol of hedefKoleksiyonlar) {
    const aktifSonuc = await mariaDbAktifSiparisleriGetir<Record<string, any>>({
      koleksiyon: kol,
      maks: 500,
      yetkiliPanel: true,
    }).catch(() => ({ veriler: [] as Record<string, any>[] }));
    const aktifBelgeler = aktifSonuc.veriler || [];
    const tamamlananAdaylar = (aktifBelgeler || []).filter((s) => {
      if (!s?.id || !siparisTamamlandiMi(s)) return false;
      if (enAzYasDakika <= 0) return true;
      const zamanMetni = String(s.guncellenme_tarihi || s.teslim_tarihi || s.olusturma_tarihi || '');
      const ts = Date.parse(zamanMetni);
      if (!Number.isFinite(ts)) return false;
      return simdiMs - ts >= enAzYasDakika * 60_000;
    });

    taranan += tamamlananAdaylar.length;
    if (tamamlananAdaylar.length === 0) continue;

    const adayIdler = tamamlananAdaylar.map((s) => String(s.id));
    const mariaMevcutlar = await mariaDbSorgula<Record<string, any>>({
      koleksiyon: 'tamamlanan_siparisler',
      belge_idleri: adayIdler,
      maks: 500,
    });
    const mariaIdSet = new Set((mariaMevcutlar || []).map((m) => String(m.id)));

    for (const s of tamamlananAdaylar) {
      const id = String(s.id);
      if (!mariaIdSet.has(id)) {
        const yazildi = await mariaDbBelgeKaydet(
          'tamamlanan_siparisler',
          id,
          {
            ...s,
            id,
            kaynak_koleksiyon: kol,
            arsivlenme_tarihi: s.arsivlenme_tarihi || new Date().toISOString(),
          },
          true
        );
        if (!yazildi) continue;
        arsivlenen++;
      }

      const silindi = await belgeSil(kol, id);
      if (silindi) temizlenen++;
    }
  }

  return { taranan, arsivlenen, temizlenen };
}

const devamEdenOtoTemizlikler = new Set<AktifSiparisKoleksiyonu>();
const OTO_ARSIV_BEKLEME_MS = 60 * 60 * 1000;

/**
 * Canlı dinleyiciden ZATEN gelmiş olan belge listesini kullanarak (sıfır ekstra Firestore okuması ile)
 * belirtilen süreyi aşmış tamamlanmış/iptal siparişleri MariaDB'ye doğrular/kaydeder ve Firestore'dan siler.
 */
export async function tamamlananListedenEskileriTemizle(
  kol: AktifSiparisKoleksiyonu,
  aktifBelgeler: any[],
  enAzYasDakika = 180
): Promise<number> {
  if (!Array.isArray(aktifBelgeler) || aktifBelgeler.length === 0) return 0;
  if (devamEdenOtoTemizlikler.has(kol)) return 0;

  const beklemeAnahtari = `afyon_oto_arsiv_son_ms_${kol}`;
  try {
    const sonCalisma = Number(localStorage.getItem(beklemeAnahtari) || 0);
    if (Date.now() - sonCalisma < OTO_ARSIV_BEKLEME_MS) return 0;
  } catch {}

  const simdiMs = Date.now();
  const adaylar = aktifBelgeler
    .filter((s) => {
      if (!s?.id || !siparisTamamlandiMi(s)) return false;
      const zamanMetni = String(s.guncellenme_tarihi || s.teslim_tarihi || s.olusturma_tarihi || '');
      const ts = Date.parse(zamanMetni);
      if (!Number.isFinite(ts)) return false;
      return simdiMs - ts >= enAzYasDakika * 60_000;
    })
    .slice(0, 25);

  if (adaylar.length === 0) return 0;

  devamEdenOtoTemizlikler.add(kol);
  try {
    localStorage.setItem(beklemeAnahtari, String(simdiMs));
  } catch {}

  let temizlenen = 0;
  try {
    const adayIdler = adaylar.map((s) => String(s.id));
    const mariaMevcutlar = await mariaDbSorgula<Record<string, any>>({
      koleksiyon: 'tamamlanan_siparisler',
      belge_idleri: adayIdler,
      maks: 100,
    });
    const mariaIdSet = new Set((mariaMevcutlar || []).map((m) => String(m.id)));

    for (const s of adaylar) {
      const id = String(s.id);
      if (!mariaIdSet.has(id)) {
        const yazildi = await mariaDbBelgeKaydet(
          'tamamlanan_siparisler',
          id,
          {
            ...s,
            id,
            kaynak_koleksiyon: kol,
            arsivlenme_tarihi: s.arsivlenme_tarihi || new Date().toISOString(),
          },
          true
        );
        if (!yazildi) continue;
      }

      const silindi = await belgeSil(kol, id);
      if (silindi) temizlenen++;
    }
  } catch {
  } finally {
    devamEdenOtoTemizlikler.delete(kol);
  }

  return temizlenen;
}
