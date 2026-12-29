/**
 * Afyon Ev Lezzetleri — Türkiye (Europe/Istanbul, +03:00) Tarih ve Saat Yardımcısı
 * Saat dilimi eki olmayan MySQL YYYY-MM-DD HH:mm:ss metinlerini +03:00 olarak yorumlar.
 */

export const TURKIYE_SAAT_DILIMI = 'Europe/Istanbul';

function metniTurkiyeTarihineCevir(ham: string): Date | null {
  const metin = ham.trim();
  if (!metin) return null;

  // TR formatı: DD.MM.YYYY [HH:mm[:ss]]
  const trEslesme = metin.match(
    /^(\d{2})\.(\d{2})\.(\d{4})(?:[\s,]+(\d{2}):(\d{2})(?::(\d{2}))?)?/
  );
  if (trEslesme) {
    const [, gun, ay, yil, saat = '00', dakika = '00', saniye = '00'] = trEslesme;
    const d = new Date(`${yil}-${ay}-${gun}T${saat}:${dakika}:${saniye}+03:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // Saat dilimi eki olmayan MySQL YYYY-MM-DD veya YYYY-MM-DD HH:mm:ss(.sss)
  if (/^\d{4}-\d{2}-\d{2}$/.test(metin)) {
    const d = new Date(`${metin}T00:00:00+03:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const mysqlEslesme = metin.match(
    /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)$/
  );
  if (mysqlEslesme) {
    const d = new Date(`${mysqlEslesme[1]}T${mysqlEslesme[2]}+03:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const d = new Date(metin);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function turkiyeTarihiCoz(deger: unknown): Date | null {
  if (!deger) return null;
  if (deger instanceof Date) return Number.isNaN(deger.getTime()) ? null : deger;

  const nesne = deger as any;
  if (typeof nesne?.toDate === 'function') {
    const d = nesne.toDate();
    return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
  }
  if (typeof nesne?.seconds === 'number') {
    return new Date(nesne.seconds * 1000);
  }
  if (typeof deger === 'number') {
    const d = new Date(deger);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof deger === 'string') {
    return metniTurkiyeTarihineCevir(deger);
  }
  return null;
}

export function turkiyeTarihSaatBicimlendir(
  deger: unknown,
  secenek?: Intl.DateTimeFormatOptions,
  varsayilan = ''
): string {
  const tarih = turkiyeTarihiCoz(deger);
  if (!tarih) return varsayilan || (typeof deger === 'string' ? deger : '');
  return tarih.toLocaleString('tr-TR', {
    timeZone: TURKIYE_SAAT_DILIMI,
    ...secenek,
  });
}

export function turkiyeTarihBicimlendir(
  deger: unknown,
  secenek?: Intl.DateTimeFormatOptions,
  varsayilan = ''
): string {
  const tarih = turkiyeTarihiCoz(deger);
  if (!tarih) return varsayilan || (typeof deger === 'string' ? deger : '');
  return tarih.toLocaleDateString('tr-TR', {
    timeZone: TURKIYE_SAAT_DILIMI,
    ...secenek,
  });
}

export function turkiyeSaatBicimlendir(
  deger: unknown,
  saniyeDahil = false,
  varsayilan = '--:--'
): string {
  const tarih = turkiyeTarihiCoz(deger);
  if (!tarih) return varsayilan;
  return tarih.toLocaleTimeString('tr-TR', {
    timeZone: TURKIYE_SAAT_DILIMI,
    hour: '2-digit',
    minute: '2-digit',
    ...(saniyeDahil ? { second: '2-digit' } : {}),
  });
}

export function turkiyeTakvimParcalari(deger: unknown): {
  yil: number;
  ay: number;
  gun: number;
} | null {
  const tarih = turkiyeTarihiCoz(deger);
  if (!tarih) return null;
  const parcalar = new Intl.DateTimeFormat('en-CA', {
    timeZone: TURKIYE_SAAT_DILIMI,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(tarih);
  const yil = Number(parcalar.find((p) => p.type === 'year')?.value || 0);
  const ay = Number(parcalar.find((p) => p.type === 'month')?.value || 0);
  const gun = Number(parcalar.find((p) => p.type === 'day')?.value || 0);
  return yil && ay && gun ? { yil, ay, gun } : null;
}
