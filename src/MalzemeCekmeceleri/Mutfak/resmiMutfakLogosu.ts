import { gorselUrlGuvenliYap } from '@/src/MalzemeCekmeceleri/sunucuGorselYukleyici';

export const RESMI_MUTFAK_LOGOSU = '/resmi-mutfak-logosu.jpg';

export function mutfakGorseliniSabitle<T extends { gorsel_url?: string }>(mutfak: T): T {
  const temizUrl = mutfak.gorsel_url ? gorselUrlGuvenliYap(mutfak.gorsel_url) : '';
  return {
    ...mutfak,
    gorsel_url: temizUrl,
  };
}
