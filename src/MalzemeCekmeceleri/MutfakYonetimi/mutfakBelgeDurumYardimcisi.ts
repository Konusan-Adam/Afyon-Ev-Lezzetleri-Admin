export type BeyanDurumu = 'var' | 'alacagim' | 'belirsiz';

const ALACAGIM_DEGERLER = new Set(['alacagim', 'hayir', 'yok', 'yok_alacagim', 'hayir_alacagim']);
const GECERSIZ_DURUMLAR = new Set(['yuklenmedi', 'reddedildi', 'belge_yok']);

export function hijyenBeyaniOku(belgeler: any, mutfak?: any): BeyanDurumu {
  const hamBeyan = String(belgeler?.hijyenBeyan ?? mutfak?.hijyenBeyan ?? '').toLowerCase();
  const varMiBayrak = belgeler?.hijyenBelgesiVarMi ?? mutfak?.hijyenBelgesiVarMi;
  if (varMiBayrak === false || ALACAGIM_DEGERLER.has(hamBeyan)) {
    return 'alacagim';
  }
  if (varMiBayrak === true || Boolean(belgeler?.hijyenBarkodNo) || Boolean(belgeler?.hijyenBelgeGorseliUrl)) {
    return 'var';
  }
  return 'belirsiz';
}

export function muafiyetBeyaniOku(belgeler: any, mutfak?: any): BeyanDurumu {
  const hamBeyan = String(belgeler?.muafiyetBeyan ?? mutfak?.muafiyetBeyan ?? '').toLowerCase();
  const varMiBayrak = belgeler?.esnafMuafiyetVarMi ?? mutfak?.esnafMuafiyetVarMi;
  if (varMiBayrak === false || ALACAGIM_DEGERLER.has(hamBeyan)) {
    return 'alacagim';
  }
  if (varMiBayrak === true || Boolean(belgeler?.vergiMuafiyetNo) || Boolean(belgeler?.muafiyetBelgeGorseliUrl)) {
    return 'var';
  }
  return 'belirsiz';
}

export function gidaKayitBeyaniOku(belgeler: any, mutfak?: any): BeyanDurumu {
  const hamBeyan = String(belgeler?.gidaKayitBeyan ?? mutfak?.gidaKayitBeyan ?? '').toLowerCase();
  const varMiBayrak = belgeler?.gidaKayitVarMi ?? mutfak?.gidaKayitVarMi;
  if (varMiBayrak === false || ALACAGIM_DEGERLER.has(hamBeyan)) {
    return 'alacagim';
  }
  if (varMiBayrak === true || Boolean(belgeler?.gidaKayitNo) || Boolean(belgeler?.gidaKayitBelgeGorseliUrl)) {
    return 'var';
  }
  return 'belirsiz';
}

export function hijyenGercektenOnayliMi(mutfak: { hijyen_onayli_mi?: boolean; belgeler?: any }): boolean {
  const beyan = hijyenBeyaniOku(mutfak.belgeler, mutfak);
  if (beyan === 'alacagim') return false;
  const durum = String(mutfak.belgeler?.hijyenOnayDurumu ?? '').toLowerCase();
  if (GECERSIZ_DURUMLAR.has(durum)) return false;
  return Boolean(mutfak.hijyen_onayli_mi);
}

export function muafiyetGercektenOnayliMi(mutfak: { esnaf_muafiyet_onayli_mi?: boolean; belgeler?: any }): boolean {
  const beyan = muafiyetBeyaniOku(mutfak.belgeler, mutfak);
  if (beyan === 'alacagim') return false;
  const durum = String(mutfak.belgeler?.muafiyetOnayDurumu ?? '').toLowerCase();
  if (GECERSIZ_DURUMLAR.has(durum)) return false;
  return Boolean(mutfak.esnaf_muafiyet_onayli_mi);
}

export function gidaKayitGercektenOnayliMi(mutfak: { gida_kayit_onayli_mi?: boolean; belgeler?: any }): boolean {
  const beyan = gidaKayitBeyaniOku(mutfak.belgeler, mutfak);
  if (beyan === 'alacagim') return false;
  const durum = String(mutfak.belgeler?.gidaKayitOnayDurumu ?? '').toLowerCase();
  if (GECERSIZ_DURUMLAR.has(durum)) return false;
  return Boolean(mutfak.gida_kayit_onayli_mi);
}
