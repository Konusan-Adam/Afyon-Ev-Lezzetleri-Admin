import type { HakedisHareketi } from './hakedisDefteriTipleri';

const JENERIK_ADLAR = new Set(['', 'kurye', 'yöresel mutfak', 'yoresel mutfak', 'mutfak', 'alıcı', 'alici']);

export function belgeIdTemizle(deger: string): string {
  return String(deger || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96);
}

export function telefonNormallestir(deger: unknown): string {
  const rakamlar = String(deger ?? '').replace(/\D/g, '');
  if (rakamlar.length < 10) return '';
  return rakamlar.slice(-10);
}

export function kimlikAdaylariUret(kayit: any): string[] {
  if (!kayit || typeof kayit !== 'object') return [];
  const hamlar = [
    kayit.id,
    kayit.kimlik,
    kayit.kullanici_id,
    kayit.sahip_id,
    kayit.mutfak_id,
    kayit.kurye_id,
  ];
  const sonuc = new Set<string>();
  for (const h of hamlar) {
    const temiz = String(h || '').trim();
    if (temiz) sonuc.add(temiz);
  }
  const tel10 = telefonNormallestir(kayit.telefon || kayit.kurye_telefon || kayit.id || kayit.kimlik);
  if (tel10) {
    sonuc.add(tel10);
    sonuc.add(`0${tel10}`);
    sonuc.add(`tel_0${tel10}`);
    sonuc.add(`tel_${tel10}`);
  }
  return Array.from(sonuc);
}

export function adNormallestir(ad: unknown): string {
  const temiz = String(ad ?? '').trim().toLowerCase();
  return JENERIK_ADLAR.has(temiz) ? '' : temiz;
}

export function kayitKimligiEslesirMi(
  kayitAdaylari: string[],
  hedefKimlikler: unknown[],
  hedefTelefon?: unknown,
  kayitAd?: unknown,
  hedefAd?: unknown,
  adFallbackAktif = false
): boolean {
  const adaySeti = new Set(kayitAdaylari.map((a) => a.trim().toLowerCase()).filter(Boolean));
  const adayTelSeti = new Set(kayitAdaylari.map((a) => telefonNormallestir(a)).filter(Boolean));

  let hedefIdVar = false;
  for (const h of hedefKimlikler) {
    const temiz = String(h ?? '').trim().toLowerCase();
    if (!temiz) continue;
    hedefIdVar = true;
    if (adaySeti.has(temiz)) return true;
    const hTel = telefonNormallestir(temiz);
    if (hTel && adayTelSeti.has(hTel)) return true;
  }

  const telHedef = telefonNormallestir(hedefTelefon);
  if (telHedef && adayTelSeti.has(telHedef)) return true;

  if (adFallbackAktif && !hedefIdVar) {
    const kAd = adNormallestir(kayitAd);
    const hAd = adNormallestir(hedefAd);
    if (kAd && hAd && kAd === hAd) return true;
  }
  return false;
}

export function hareketIddenSiparisKoduCikar(id: string): string | undefined {
  const onekler = ['hakedis_mutfak_', 'hakedis_kurye_', 'hak_mutfak_', 'hak_kurye_', 'hak_iptal_mutfak_', 'hak_iptal_kurye_'];
  for (const onek of onekler) {
    if (id.startsWith(onek) && id.length > onek.length) {
      return id.slice(onek.length);
    }
  }
  return undefined;
}

export function hareketSiparisAnahtarlari(h: Pick<HakedisHareketi, 'id' | 'siparis_id' | 'siparis_kodu'>): string[] {
  const parcalar = [h.siparis_id, h.siparis_kodu, hareketIddenSiparisKoduCikar(h.id)];
  const anahtarlar = new Set<string>();
  for (const p of parcalar) {
    const ham = String(p || '').trim();
    if (!ham) continue;
    anahtarlar.add(ham.toLowerCase());
    const temiz = belgeIdTemizle(ham).toLowerCase();
    if (temiz) anahtarlar.add(temiz);
  }
  return Array.from(anahtarlar);
}

function hareketOncelikPuani(h: HakedisHareketi): number {
  let puan = 0;
  if (h.net_tutar > 0) puan += 10;
  if (h.alici_id) puan += 5;
  if (h.brut_tutar > 0) puan += 3;
  if (h.id.startsWith('hakedis_')) puan += 4;
  if (h.siparis_kodu) puan += 2;
  return puan;
}

function ikiHareketiBirlestir(a: HakedisHareketi, b: HakedisHareketi): HakedisHareketi {
  const birincil = hareketOncelikPuani(b) > hareketOncelikPuani(a) ? b : a;
  const ikincil = birincil === a ? b : a;
  return {
    ...ikincil,
    ...birincil,
    alici_id: birincil.alici_id || ikincil.alici_id,
    alici_adi: birincil.alici_adi && birincil.alici_adi !== 'Kurye' && birincil.alici_adi !== 'Yöresel Mutfak'
      ? birincil.alici_adi
      : ikincil.alici_adi || birincil.alici_adi,
    brut_tutar: birincil.brut_tutar > 0 ? birincil.brut_tutar : ikincil.brut_tutar,
    komisyon_tutari: (birincil.komisyon_tutari || 0) > 0 ? birincil.komisyon_tutari : ikincil.komisyon_tutari,
    komisyon_orani: (birincil.komisyon_orani || 0) > 0 ? birincil.komisyon_orani : ikincil.komisyon_orani,
    siparis_id: birincil.siparis_id || ikincil.siparis_id,
    siparis_kodu: birincil.siparis_kodu || ikincil.siparis_kodu,
    olusturma_tarihi: birincil.olusturma_tarihi || ikincil.olusturma_tarihi,
  };
}

export function hakedisHareketleriniTekillestir(hareketler: HakedisHareketi[]): HakedisHareketi[] {
  const sonuc: HakedisHareketi[] = [];
  const anahtarIndeksi = new Map<string, number>();

  for (const h of hareketler || []) {
    if (!h) continue;
    let eslesenIndeks: number | undefined;
    const adayAnahtarlar: string[] = [];

    if (h.id) adayAnahtarlar.push(`id:${h.id}`);
    if (h.hareket_tipi === 'odeme_cikisi' && h.talep_id) {
      adayAnahtarlar.push(`odeme:${h.rol}:${String(h.talep_id).trim().toLowerCase()}`);
    } else {
      const sipAnahtarlar = hareketSiparisAnahtarlari(h);
      for (const sa of sipAnahtarlar) {
        adayAnahtarlar.push(`${h.hareket_tipi}:${h.rol}:${sa}`);
      }
    }

    for (const anahtar of adayAnahtarlar) {
      const idx = anahtarIndeksi.get(anahtar);
      if (idx !== undefined) {
        eslesenIndeks = idx;
        break;
      }
    }

    if (eslesenIndeks !== undefined) {
      sonuc[eslesenIndeks] = ikiHareketiBirlestir(sonuc[eslesenIndeks], h);
      for (const anahtar of adayAnahtarlar) {
        anahtarIndeksi.set(anahtar, eslesenIndeks);
      }
    } else {
      const yeniIdx = sonuc.length;
      sonuc.push(h);
      for (const anahtar of adayAnahtarlar) {
        anahtarIndeksi.set(anahtar, yeniIdx);
      }
    }
  }

  return sonuc;
}
