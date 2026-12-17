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
  if (toplam > 0) {
    return Math.max(0, Number((toplam - teslimat).toFixed(2)));
  }
  const acikUrunTutari = Number(siparis?.urun_tutari || siparis?.ara_toplam || 0);
  return Math.max(0, Number(acikUrunTutari.toFixed(2)));
}

function subeSiparisiMi(s: any): boolean {
  return s?.kaynak_koleksiyon === 'sube_siparisleri' || (Boolean(s?.sube_id) && !s?.mutfak_id);
}

export function siparisleriBirlestir(aktifListe: any[], tamamlananListe: any[]): any[] {
  const harita = new Map<string, any>();
  for (const s of aktifListe || []) {
    const anahtar = siparisAnahtari(s);
    if (anahtar) {
      harita.set(anahtar, { ...s, _kaynakKoleksiyonlar: ['siparisler'] });
    }
  }
  for (const s of tamamlananListe || []) {
    if (subeSiparisiMi(s)) continue;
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

export async function tumSiparisleriGetir(): Promise<any[]> {
  if (!canliFirebaseAktifMi()) return [];
  const [aktifSonuc, tamamlananlar] = await Promise.all([
    mariaDbAktifSiparisleriGetir<any>({
      koleksiyon: 'siparisler',
      maks: 500,
      yetkiliPanel: true,
    }).catch(() => ({ veriler: [] as any[] })),
    koleksiyonGetir<any>('tamamlanan_siparisler').catch(() => []),
  ]);
  return siparisleriBirlestir(aktifSonuc.veriler || [], tamamlananlar);
}

export function tumSiparisleriCanliDinle(callback: (liste: any[]) => void): () => void {
  if (!canliFirebaseAktifMi()) return () => {};
  let aktifler: any[] = [];
  let tamamlananlar: any[] = [];

  const yayinla = () => callback(siparisleriBirlestir(aktifler, tamamlananlar));
  const durdur1 = koleksiyonuCanliDinle<any>('siparisler', (l) => {
    aktifler = l || [];
    yayinla();
  });
  const durdur2 = koleksiyonuCanliDinle<any>('tamamlanan_siparisler', (l) => {
    tamamlananlar = l || [];
    yayinla();
  });

  return () => {
    durdur1();
    durdur2();
  };
}
