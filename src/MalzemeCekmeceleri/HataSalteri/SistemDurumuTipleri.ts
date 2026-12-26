export interface SistemDurumuAyari {
  id?: string;
  bakim_modu_aktif: boolean;
  baslik: string;
  mesaj: string;
  tahmini_sure: string;
  otomatik_hata_bildirimi: boolean;
  son_hata_ozeti?: string;
  son_hata_kaynagi?: string;
  son_hata_zamani?: string;
  son_hata_kodu?: string;
  guncellenme_tarihi?: string;
}

export const VARSAYILAN_SISTEM_DURUMU: SistemDurumuAyari = {
  id: 'sistem_durumu',
  bakim_modu_aktif: false,
  baslik: 'Kısa Bir Bakımdayız',
  mesaj:
    'Sizlere daha hızlı ve kesintisiz hizmet verebilmek için sistemimizde anlık iyileştirme yapıyoruz. Kısa süre içinde tekrar yayında olacağız.',
  tahmini_sure: '10 - 15 dakika',
  otomatik_hata_bildirimi: true,
  son_hata_ozeti: '',
  son_hata_kaynagi: '',
  son_hata_zamani: '',
  son_hata_kodu: '',
};

export interface HataBildirimVerisi {
  mesaj: string;
  detay?: string;
  kaynak?: string;
  uygulama?: string;
  tur?: 'ekran_hatasi' | 'beklenmeyen_hata' | 'soz_hatasi' | 'sunucu_hatasi' | 'test';
}
