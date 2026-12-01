import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir, koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';

function siparisAnahtari(s: any): string {
  return String(s?.id || s?.siparis_kodu || s?.siparisKodu || '');
}

export function siparisUrunTutariBul(siparis: any): number {
  const toplam = Number(siparis?.toplam_tutar || siparis?.toplamTutar || siparis?.tutar || 0);
  const teslimat = Number(siparis?.teslimat_ucreti || siparis?.teslimatUcreti || 0);
  if (teslimat > 0 && toplam > teslimat) {
    return Number((toplam - teslimat).toFixed(2));
  }
  return Math.max(0, Number(toplam.toFixed(2)));
}

export function siparisleriBirlestir(aktifListe: any[], tamamlananListe: any[]): any[] {
  const harita = new Map<string, any>();
  for (const s of aktifListe || []) {
    const anahtar = siparisAnahtari(s);
    if (anahtar) harita.set(anahtar, s);
  }
  for (const s of tamamlananListe || []) {
    const anahtar = siparisAnahtari(s);
    if (!anahtar) continue;
    const mevcut = harita.get(anahtar);
    harita.set(anahtar, mevcut ? { ...mevcut, ...s } : s);
  }
  return Array.from(harita.values()).sort((a, b) => {
    const tA = String(a?.olusturma_tarihi || a?.teslim_tarihi || '');
    const tB = String(b?.olusturma_tarihi || b?.teslim_tarihi || '');
    return tB.localeCompare(tA);
  });
}

export async function tumSiparisleriGetir(): Promise<any[]> {
  if (!canliFirebaseAktifMi()) return [];
  const [aktifler, tamamlananlar] = await Promise.all([
    koleksiyonGetir<any>('siparisler').catch(() => []),
    koleksiyonGetir<any>('tamamlanan_siparisler').catch(() => []),
  ]);
  return siparisleriBirlestir(aktifler, tamamlananlar);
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
