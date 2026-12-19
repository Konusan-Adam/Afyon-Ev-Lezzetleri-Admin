const DEPO_ANAHTARI = 'afyon_gorulen_alarm_kimlikleri_v1';
const MAKS_KAYIT = 400;

let yuklendi = false;
const hafizaSeti = new Set<string>();
const siraListesi: string[] = [];

function depoyuYukle() {
  if (yuklendi) return;
  yuklendi = true;
  if (typeof window === 'undefined') return;
  try {
    const ham = localStorage.getItem(DEPO_ANAHTARI);
    if (!ham) return;
    const dizi = JSON.parse(ham);
    if (!Array.isArray(dizi)) return;
    for (const item of dizi) {
      const k = String(item || '').trim();
      if (k && !hafizaSeti.has(k)) {
        hafizaSeti.add(k);
        siraListesi.push(k);
      }
    }
  } catch {}
}

function depoyuKaydet() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DEPO_ANAHTARI, JSON.stringify(siraListesi));
  } catch {}
}

export function alarmKimligiGorulduMu(anahtar: string): boolean {
  depoyuYukle();
  return hafizaSeti.has(anahtar);
}

export function alarmKimliginiKaydet(anahtar: string): boolean {
  depoyuYukle();
  const temiz = String(anahtar || '').trim();
  if (!temiz || hafizaSeti.has(temiz)) return false;

  hafizaSeti.add(temiz);
  siraListesi.push(temiz);
  while (siraListesi.length > MAKS_KAYIT) {
    const eski = siraListesi.shift();
    if (eski) hafizaSeti.delete(eski);
  }
  depoyuKaydet();
  return true;
}

export function alarmKimlikleriniTopluKaydet(anahtarlar: string[]): void {
  depoyuYukle();
  let degisti = false;
  for (const ham of anahtarlar) {
    const temiz = String(ham || '').trim();
    if (!temiz || hafizaSeti.has(temiz)) continue;
    hafizaSeti.add(temiz);
    siraListesi.push(temiz);
    degisti = true;
  }
  while (siraListesi.length > MAKS_KAYIT) {
    const eski = siraListesi.shift();
    if (eski) hafizaSeti.delete(eski);
  }
  if (degisti) depoyuKaydet();
}
