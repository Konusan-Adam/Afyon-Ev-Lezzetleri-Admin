import { SiparisDegerlendirmesi } from './DegerlendirmeTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/VeritabaniServisi';
import {
  koleksiyonGetir,
  koleksiyonuCanliDinle,
  belgeKaydet,
  belgeSil,
} from '@/src/veritabani/VeritabaniServisi';

const DEPOLAMA_ANAHTARI = 'afyon_ev_lezzetleri_degerlendirmeler_v1';
const SILINENLER_ANAHTARI = 'afyon_ev_lezzetleri_silinen_degerlendirmeler_v1';

// Hafızada tutulan değerlendirmeler (Önbellek)
let yerelDegerlendirmeler: SiparisDegerlendirmesi[] = [];

function silinenleriGetir(): string[] {
  try {
    const k = localStorage.getItem(SILINENLER_ANAHTARI);
    if (k) {
      const parsed = JSON.parse(k);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function silinenlereEkle(kimlik: string) {
  try {
    const liste = silinenleriGetir();
    if (!liste.includes(kimlik)) {
      liste.push(kimlik);
      localStorage.setItem(SILINENLER_ANAHTARI, JSON.stringify(liste));
    }
  } catch {}
}

function yerelHafizadanYukle(): SiparisDegerlendirmesi[] {
  try {
    const kayit = localStorage.getItem(DEPOLAMA_ANAHTARI);
    if (kayit) {
      const parsed = JSON.parse(kayit);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const silinenler = silinenleriGetir();
        return parsed.filter((d: any) => !silinenler.includes(d.kimlik));
      }
    }
  } catch {
    // Hata toleransı
  }
  return [];
}

yerelDegerlendirmeler = yerelHafizadanYukle();

function fbDegerlendirmeleriBirlestir(fbDegerlendirmeler: any[]): SiparisDegerlendirmesi[] {
  const silinenler = silinenleriGetir();
  const donusturulen: SiparisDegerlendirmesi[] = (fbDegerlendirmeler || [])
    .filter((d: any) => !silinenler.includes(d.id || d.kimlik))
    .map((d: any) => {
      const subeId = String(d.sube_id || '').trim();
      const tur: 'mutfak' | 'sube' = d.tur === 'sube' || subeId !== '' ? 'sube' : 'mutfak';
      const hijyenSayi = Number(d.hijyen_puani);
      return {
        kimlik: d.id || d.kimlik || `deg-${Math.random()}`,
        tur,
        siparis_kimligi: d.siparis_id || d.siparis_kimligi || '',
        siparis_kodu: d.siparis_kodu ? String(d.siparis_kodu) : undefined,
        mutfak_id: d.mutfak_id || '',
        mutfak_adi: d.mutfak_adi ? String(d.mutfak_adi) : undefined,
        sube_id: subeId || undefined,
        sube_adi: d.sube_adi ? String(d.sube_adi) : undefined,
        musteri_adi: d.musteri_adi || 'Afyonlu Misafir',
        lezzet_puani: Number(d.lezzet_puani ?? d.puan) || 5,
        kurye_puani: Number(d.kurye_puani) || 0,
        hijyen_puani: Number.isFinite(hijyenSayi) && hijyenSayi > 0 ? hijyenSayi : undefined,
        yorum_metni: d.yorum_metni || d.yorum || '',
        yemek_basliklari: Array.isArray(d.yemek_basliklari) ? d.yemek_basliklari.map(String) : undefined,
        tarih: d.olusturma_tarihi
          ? (typeof d.olusturma_tarihi === 'string' ? d.olusturma_tarihi : new Date(d.olusturma_tarihi).toLocaleDateString('tr-TR'))
          : (d.tarih || 'Bugün'),
        onayli_mi: Boolean(d.onayli_mi),
        yonetici_yaniti: d.yonetici_yaniti ? String(d.yonetici_yaniti) : undefined,
        yonetici_yanit_tarihi: d.yonetici_yanit_tarihi ? String(d.yonetici_yanit_tarihi) : undefined,
      };
    });

  const harita = new Map<string, SiparisDegerlendirmesi>();
  donusturulen.forEach((item) => {
    if (!silinenler.includes(item.kimlik)) {
      harita.set(item.siparis_kimligi || item.kimlik, item);
    }
  });
  yerelDegerlendirmeler.forEach((item) => {
    const anahtar = item.siparis_kimligi || item.kimlik;
    if (!harita.has(anahtar) && !silinenler.includes(item.kimlik)) {
      harita.set(anahtar, item);
    }
  });

  const birlesik = Array.from(harita.values()).filter((item) => !silinenler.includes(item.kimlik));
  yerelDegerlendirmeler = birlesik;
  try {
    localStorage.setItem(DEPOLAMA_ANAHTARI, JSON.stringify(birlesik));
  } catch {
    // Hata toleransı
  }
  return birlesik;
}

export async function canliDegerlendirmeleriCek(): Promise<SiparisDegerlendirmesi[]> {
  const silinenler = silinenleriGetir();

  if (!canliFirebaseAktifMi()) {
    return yerelDegerlendirmeler.filter((d) => !silinenler.includes(d.kimlik));
  }

  try {
    const fbDegerlendirmeler = await koleksiyonGetir<any>('degerlendirmeler');
    if (fbDegerlendirmeler && Array.isArray(fbDegerlendirmeler)) {
      return fbDegerlendirmeleriBirlestir(fbDegerlendirmeler);
    }
  } catch (err) {
    console.warn('Canlı değerlendirme senkronizasyon hatası:', err);
  }

  return yerelDegerlendirmeler.filter((d) => !silinenler.includes(d.kimlik));
}

export function canliDegerlendirmeleriDinle(
  geriCagirim: (degerlendirmeler: SiparisDegerlendirmesi[]) => void
): () => void {
  if (!canliFirebaseAktifMi()) {
    geriCagirim(degerlendirmeleriGetir());
    return () => {};
  }

  return koleksiyonuCanliDinle<any>('degerlendirmeler', (fbListe) => {
    const guncel = fbDegerlendirmeleriBirlestir(fbListe || []);
    geriCagirim(guncel);
  });
}

export function degerlendirmeleriGetir(): SiparisDegerlendirmesi[] {
  if (yerelDegerlendirmeler.length === 0) {
    yerelDegerlendirmeler = yerelHafizadanYukle();
  }
  const silinenler = silinenleriGetir();
  return yerelDegerlendirmeler.filter((d) => !silinenler.includes(d.kimlik));
}

async function hedefPuaniSenkronizeEt(
  referans: SiparisDegerlendirmesi | undefined,
  guncelListe: SiparisDegerlendirmesi[]
): Promise<void> {
  if (!referans || !canliFirebaseAktifMi()) return;
  const subeMi = referans.tur === 'sube' || Boolean(referans.sube_id);
  const hedefId = String(subeMi ? referans.sube_id || '' : referans.mutfak_id || '').trim();
  if (!hedefId) return;

  const onaylilar = guncelListe.filter((d) => {
    if (!d.onayli_mi) return false;
    const dSubeMi = d.tur === 'sube' || Boolean(d.sube_id);
    if (subeMi) return dSubeMi && String(d.sube_id || '').trim() === hedefId;
    return !dSubeMi && String(d.mutfak_id || '').trim() === hedefId;
  });

  const sayi = onaylilar.length;
  const ortalama =
    sayi > 0
      ? Number(
          (
            onaylilar.reduce((top, d) => top + Math.min(5, Math.max(1, Number(d.lezzet_puani) || 5)), 0) / sayi
          ).toFixed(1)
        )
      : 5;

  const hedefKoleksiyon = subeMi ? 'gel_al_subeleri' : 'mutfaklar';
  await belgeKaydet(hedefKoleksiyon, hedefId, {
    puan: ortalama,
    degerlendirme_sayisi: sayi,
    guncellenme_tarihi: new Date().toISOString(),
  }).catch(() => {});
}

export async function degerlendirmeOnayGuncelle(kimlik: string, onayliMi: boolean): Promise<boolean> {
  if (canliFirebaseAktifMi()) {
    const basarili = await belgeKaydet('degerlendirmeler', kimlik, { onayli_mi: onayliMi });
    if (!basarili) return false;
  }
  const hedef = yerelDegerlendirmeler.find((d) => d.kimlik === kimlik);
  yerelDegerlendirmeler = yerelDegerlendirmeler.map((d) => (d.kimlik === kimlik ? { ...d, onayli_mi: onayliMi } : d));
  try {
    localStorage.setItem(DEPOLAMA_ANAHTARI, JSON.stringify(yerelDegerlendirmeler));
  } catch {}
  await hedefPuaniSenkronizeEt(hedef, yerelDegerlendirmeler);
  return true;
}

export async function degerlendirmeDuzenle(kimlik: string, yeniMetin: string): Promise<boolean> {
  if (canliFirebaseAktifMi()) {
    const basarili = await belgeKaydet('degerlendirmeler', kimlik, { yorum_metni: yeniMetin, yorum: yeniMetin });
    if (!basarili) return false;
  }
  yerelDegerlendirmeler = yerelDegerlendirmeler.map((d) => (d.kimlik === kimlik ? { ...d, yorum_metni: yeniMetin } : d));
  try {
    localStorage.setItem(DEPOLAMA_ANAHTARI, JSON.stringify(yerelDegerlendirmeler));
  } catch {}
  return true;
}

export async function degerlendirmeYanitKaydet(kimlik: string, yanitMetni: string): Promise<boolean> {
  const temiz = yanitMetni.trim();
  const simdiIso = new Date().toISOString();
  if (canliFirebaseAktifMi()) {
    const basarili = await belgeKaydet('degerlendirmeler', kimlik, {
      yonetici_yaniti: temiz,
      yonetici_yanit_tarihi: temiz ? simdiIso : '',
    });
    if (!basarili) return false;
  }
  yerelDegerlendirmeler = yerelDegerlendirmeler.map((d) =>
    d.kimlik === kimlik
      ? { ...d, yonetici_yaniti: temiz || undefined, yonetici_yanit_tarihi: temiz ? simdiIso : undefined }
      : d
  );
  try {
    localStorage.setItem(DEPOLAMA_ANAHTARI, JSON.stringify(yerelDegerlendirmeler));
  } catch {}
  return true;
}

export async function degerlendirmeSil(kimlik: string): Promise<boolean> {
  if (canliFirebaseAktifMi()) {
    const basarili = await belgeSil('degerlendirmeler', kimlik);
    if (!basarili) return false;
  }
  const hedef = yerelDegerlendirmeler.find((d) => d.kimlik === kimlik);
  silinenlereEkle(kimlik);
  yerelDegerlendirmeler = yerelDegerlendirmeler.filter((d) => d.kimlik !== kimlik);
  try {
    localStorage.setItem(DEPOLAMA_ANAHTARI, JSON.stringify(yerelDegerlendirmeler));
  } catch {}
  await hedefPuaniSenkronizeEt(hedef, yerelDegerlendirmeler);
  return true;
}
