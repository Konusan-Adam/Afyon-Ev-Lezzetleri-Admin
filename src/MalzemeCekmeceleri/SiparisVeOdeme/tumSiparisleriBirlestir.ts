import {
  canliFirebaseAktifMi,
  koleksiyonGetir,
  koleksiyonuCanliDinle,
  mariaDbAktifSiparisleriGetir,
} from '@/src/veritabani/VeritabaniServisi';

function siparisAnahtari(s: any): string {
  return String(s?.id || s?.siparis_kodu || s?.siparisKodu || '');
}

export function siparisUrunTutariBul(siparis: any): number {
  const teslimat = Math.max(0, Number(siparis?.teslimat_ucreti || siparis?.teslimatUcreti || 0));
  const toplam = Number(siparis?.toplam_tutar || siparis?.toplamTutar || siparis?.tutar || 0);
  const acikUrunTutari = Number(siparis?.urun_tutari || siparis?.ara_toplam || 0);

  if (acikUrunTutari > 0 && (toplam === 0 || (teslimat === 0 && toplam > acikUrunTutari))) {
    return Math.max(0, Number(acikUrunTutari.toFixed(2)));
  }
  if (toplam > 0) {
    return Math.max(0, Number((toplam - teslimat).toFixed(2)));
  }
  return Math.max(0, Number(acikUrunTutari.toFixed(2)));
}

export function subeSiparisiMi(s: any): boolean {
  return s?.kaynak_koleksiyon === 'sube_siparisleri' || (Boolean(s?.sube_id) && !s?.mutfak_id);
}

export interface SiparisBirlestirmeSecenekleri {
  subelerDahilMi?: boolean;
}

export function siparisleriBirlestir(
  aktifListe: any[],
  tamamlananListe: any[],
  secenekler?: SiparisBirlestirmeSecenekleri,
  subeListe?: any[]
): any[] {
  const subelerDahilMi = Boolean(secenekler?.subelerDahilMi);
  const harita = new Map<string, any>();

  for (const s of aktifListe || []) {
    const anahtar = siparisAnahtari(s);
    if (anahtar) {
      harita.set(anahtar, { ...s, _kaynakKoleksiyonlar: ['siparisler'] });
    }
  }
  if (subelerDahilMi) {
    for (const s of subeListe || []) {
      const anahtar = siparisAnahtari(s);
      if (!anahtar) continue;
      const mevcut = harita.get(anahtar);
      harita.set(anahtar, {
        ...(mevcut || {}),
        ...s,
        kaynak_koleksiyon: s?.kaynak_koleksiyon || 'sube_siparisleri',
        _kaynakKoleksiyonlar: Array.from(new Set([...(mevcut?._kaynakKoleksiyonlar || []), 'sube_siparisleri'])),
      });
    }
  }
  for (const s of tamamlananListe || []) {
    if (!subelerDahilMi && subeSiparisiMi(s)) continue;
    const anahtar = siparisAnahtari(s);
    if (!anahtar) continue;
    const mevcut = harita.get(anahtar);
    const kaynaklar = mevcut?._kaynakKoleksiyonlar
      ? Array.from(new Set([...mevcut._kaynakKoleksiyonlar, 'tamamlanan_siparisler']))
      : ['tamamlanan_siparisler'];
    harita.set(anahtar, { ...(mevcut || {}), ...s, _kaynakKoleksiyonlar: kaynaklar });
  }
  return Array.from(harita.values()).sort((a, b) => {
    const tA = String(a?.olusturma_tarihi || a?.teslim_tarihi || '');
    const tB = String(b?.olusturma_tarihi || b?.teslim_tarihi || '');
    return tB.localeCompare(tA);
  });
}

export async function tumSiparisleriGetir(secenekler?: SiparisBirlestirmeSecenekleri): Promise<any[]> {
  if (!canliFirebaseAktifMi()) return [];
  const subelerDahilMi = Boolean(secenekler?.subelerDahilMi);
  const [aktifSonuc, tamamlananlar, subeler] = await Promise.all([
    mariaDbAktifSiparisleriGetir<any>({
      koleksiyon: 'siparisler',
      maks: 500,
      yetkiliPanel: true,
    }).catch(() => ({ veriler: [] as any[] })),
    koleksiyonGetir<any>('tamamlanan_siparisler').catch(() => []),
    subelerDahilMi ? koleksiyonGetir<any>('sube_siparisleri').catch(() => []) : Promise.resolve([]),
  ]);
  return siparisleriBirlestir(aktifSonuc.veriler || [], tamamlananlar, secenekler, subeler);
}

export function tumSiparisleriCanliDinle(
  callback: (liste: any[]) => void,
  secenekler?: SiparisBirlestirmeSecenekleri
): () => void {
  if (!canliFirebaseAktifMi()) return () => {};
  const subelerDahilMi = Boolean(secenekler?.subelerDahilMi);
  let aktifler: any[] = [];
  let tamamlananlar: any[] = [];
  let subeler: any[] = [];

  const yayinla = () => callback(siparisleriBirlestir(aktifler, tamamlananlar, secenekler, subeler));
  const durdur1 = koleksiyonuCanliDinle<any>('siparisler', (l) => {
    aktifler = l || [];
    yayinla();
  });
  const durdur2 = koleksiyonuCanliDinle<any>('tamamlanan_siparisler', (l) => {
    tamamlananlar = l || [];
    yayinla();
  });
  const durdur3 = subelerDahilMi
    ? koleksiyonuCanliDinle<any>('sube_siparisleri', (l) => {
        subeler = l || [];
        yayinla();
      })
    : () => {};

  return () => {
    durdur1();
    durdur2();
    durdur3();
  };
}
