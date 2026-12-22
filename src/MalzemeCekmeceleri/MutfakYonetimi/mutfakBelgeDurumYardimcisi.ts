export type BeyanDurumu = 'var' | 'alacagim' | 'belirsiz';

const ALACAGIM_DEGERLER = new Set(['alacagim', 'hayir', 'yok', 'yok_alacagim', 'hayir_alacagim']);
const GECERSIZ_DURUMLAR = new Set(['yuklenmedi', 'reddedildi', 'belge_yok']);

function metinDoluMu(deger: unknown): boolean {
  return typeof deger === 'string' && deger.trim().length > 0;
}

export function hijyenBeyaniOku(belgeler: any, mutfak?: any): BeyanDurumu {
  const hamBeyan = String(belgeler?.hijyenBeyan ?? mutfak?.hijyenBeyan ?? '').toLowerCase();
  const varMiBayrak = belgeler?.hijyenBelgesiVarMi ?? mutfak?.hijyenBelgesiVarMi;
  if (varMiBayrak === false || ALACAGIM_DEGERLER.has(hamBeyan)) {
    return 'alacagim';
  }
  if (varMiBayrak === true || metinDoluMu(belgeler?.hijyenBarkodNo) || metinDoluMu(belgeler?.hijyenBelgeGorseliUrl)) {
    return 'var';
  }
  return 'belirsiz';
}

export type VergiBelgeTipi = 'vergi_levhasi' | 'gvk_muafiyet';

export function vergiBelgeTipiCoz(belgeler: any, mutfak?: any): VergiBelgeTipi {
  const hamTip = String(
    belgeler?.vergiBelgeTipi ?? belgeler?.belgeTipi ?? mutfak?.vergi_belge_tipi ?? ''
  ).toLowerCase();
  if (hamTip.includes('vergi') && hamTip.includes('levha')) return 'vergi_levhasi';
  if (metinDoluMu(belgeler?.vergiLevhasiNo) || metinDoluMu(belgeler?.vergiLevhasiUrl) || metinDoluMu(belgeler?.vergiLevhasiGorseliUrl)) {
    return 'vergi_levhasi';
  }
  const mutfakTipi = String(mutfak?.tip ?? mutfak?.mutfak_tipi ?? '').toLowerCase();
  if (mutfakTipi === 'ticari' || mutfakTipi === 'ticari_restoran' || mutfakTipi === 'ticari_mutfak') {
    return 'vergi_levhasi';
  }
  return 'gvk_muafiyet';
}

export function vergiBelgeEtiketiAl(belgeler: any, mutfak?: any): string {
  return vergiBelgeTipiCoz(belgeler, mutfak) === 'vergi_levhasi'
    ? 'Vergi Levhalı'
    : 'GVK Onaylı';
}

export function muafiyetBeyaniOku(belgeler: any, mutfak?: any): BeyanDurumu {
  const hamBeyan = String(belgeler?.muafiyetBeyan ?? belgeler?.vergiBeyan ?? mutfak?.muafiyetBeyan ?? '').toLowerCase();
  const varMiBayrak = belgeler?.esnafMuafiyetVarMi ?? belgeler?.vergiLevhasiVarMi ?? mutfak?.esnafMuafiyetVarMi;
  if (varMiBayrak === false || ALACAGIM_DEGERLER.has(hamBeyan)) {
    return 'alacagim';
  }
  if (
    varMiBayrak === true ||
    metinDoluMu(belgeler?.vergiMuafiyetNo) ||
    metinDoluMu(belgeler?.muafiyetBelgeGorseliUrl) ||
    metinDoluMu(belgeler?.vergiLevhasiNo) ||
    metinDoluMu(belgeler?.vergiLevhasiUrl) ||
    metinDoluMu(belgeler?.vergiLevhasiGorseliUrl)
  ) {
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
  if (varMiBayrak === true || metinDoluMu(belgeler?.gidaKayitNo) || metinDoluMu(belgeler?.gidaKayitBelgeGorseliUrl)) {
    return 'var';
  }
  return 'belirsiz';
}

export function hijyenBelgesiMevcutMu(belgeler: any, mutfak?: any): boolean {
  const beyan = hijyenBeyaniOku(belgeler, mutfak);
  if (beyan !== 'var') return false;
  return metinDoluMu(belgeler?.hijyenBarkodNo) || metinDoluMu(belgeler?.hijyenBelgeGorseliUrl);
}

export function muafiyetBelgesiMevcutMu(belgeler: any, mutfak?: any): boolean {
  const beyan = muafiyetBeyaniOku(belgeler, mutfak);
  if (beyan !== 'var') return false;
  return (
    metinDoluMu(belgeler?.vergiMuafiyetNo) ||
    metinDoluMu(belgeler?.muafiyetBelgeGorseliUrl) ||
    metinDoluMu(belgeler?.vergiLevhasiNo) ||
    metinDoluMu(belgeler?.vergiLevhasiUrl) ||
    metinDoluMu(belgeler?.vergiLevhasiGorseliUrl)
  );
}

export function gidaKayitBelgesiMevcutMu(belgeler: any, mutfak?: any): boolean {
  const beyan = gidaKayitBeyaniOku(belgeler, mutfak);
  if (beyan !== 'var') return false;
  return metinDoluMu(belgeler?.gidaKayitNo) || metinDoluMu(belgeler?.gidaKayitBelgeGorseliUrl);
}

export function hijyenGercektenOnayliMi(mutfak: { hijyen_onayli_mi?: boolean; belgeler?: any }): boolean {
  if (!hijyenBelgesiMevcutMu(mutfak.belgeler, mutfak)) return false;
  const durum = String(mutfak.belgeler?.hijyenOnayDurumu ?? '').toLowerCase();
  if (GECERSIZ_DURUMLAR.has(durum)) return false;
  return Boolean(mutfak.hijyen_onayli_mi);
}

export function muafiyetGercektenOnayliMi(mutfak: { esnaf_muafiyet_onayli_mi?: boolean; belgeler?: any }): boolean {
  if (!muafiyetBelgesiMevcutMu(mutfak.belgeler, mutfak)) return false;
  const durum = String(mutfak.belgeler?.muafiyetOnayDurumu ?? '').toLowerCase();
  if (GECERSIZ_DURUMLAR.has(durum)) return false;
  return Boolean(mutfak.esnaf_muafiyet_onayli_mi);
}

export function gidaKayitGercektenOnayliMi(mutfak: { gida_kayit_onayli_mi?: boolean; belgeler?: any }): boolean {
  if (!gidaKayitBelgesiMevcutMu(mutfak.belgeler, mutfak)) return false;
  const durum = String(mutfak.belgeler?.gidaKayitOnayDurumu ?? '').toLowerCase();
  if (GECERSIZ_DURUMLAR.has(durum)) return false;
  return Boolean(mutfak.gida_kayit_onayli_mi);
}
