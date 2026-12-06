
const PORSIYON_DEPO_KEY = 'afyon_gunluk_porsiyon_stoklari_v1';

const VARSAYILAN_PORSIYONLAR: Record<string, { toplam: number; kalan: number }> = {};

function depoGetir(): Record<string, { toplam: number; kalan: number }> {
  try {
    const ham = localStorage.getItem(PORSIYON_DEPO_KEY);
    if (ham) {
      return { ...VARSAYILAN_PORSIYONLAR, ...JSON.parse(ham) };
    }
  } catch {}
  return VARSAYILAN_PORSIYONLAR;
}

function depoyaKaydet(veri: Record<string, { toplam: number; kalan: number }>): void {
  try {
    localStorage.setItem(PORSIYON_DEPO_KEY, JSON.stringify(veri));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('afyon_porsiyon_guncellendi'));
    }
  } catch {}
}


export function porsiyonBelirle(
  yemekId: string,
  toplam: number,
  kalan: number,
  birim?: string,
  sinirsizMi: boolean = false
): void {
  const depo = depoGetir();
  depo[yemekId] = {
    toplam: Math.max(1, toplam),
    kalan: Math.max(0, kalan),
    ...(birim ? { birim } : {}),
    ...(sinirsizMi ? { sinirsizMi: true } : {}),
  } as any;
  depoyaKaydet(depo);
}
