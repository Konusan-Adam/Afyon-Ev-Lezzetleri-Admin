export type HakedisHareketTipi = 'siparis_hakedis' | 'odeme_cikisi' | 'iptal_kesintisi';
export type HakedisHareketYon = 'giris' | 'cikis';
export type HakedisRolTipi = 'mutfak' | 'kurye';

export interface HakedisHareketi {
  id: string;
  alici_id: string;
  alici_adi: string;
  rol: HakedisRolTipi;
  hareket_tipi: HakedisHareketTipi;
  yon: HakedisHareketYon;
  brut_tutar: number;
  komisyon_orani?: number;
  komisyon_tutari?: number;
  net_tutar: number;
  siparis_id?: string;
  siparis_kodu?: string;
  talep_id?: string;
  aciklama: string;
  olusturma_tarihi: string;
}

export const belgeIdTemizle = (deger: string): string =>
  String(deger || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96);

export const siparisKuryeUcretiBul = (siparis: any, tabanUcret = 70): number => {
  const kayitli = Number(
    siparis?.kurye_hakedis ||
      siparis?.kurye_ucreti ||
      siparis?.teslimat_ucreti ||
      siparis?.teslimatUcreti ||
      0
  );
  return kayitli > 0 ? Number(kayitli.toFixed(2)) : Number(tabanUcret || 70);
};

export const hakedisHareketiNormalizeEt = (ham: any): HakedisHareketi => {
  const rol: HakedisRolTipi =
    ham?.rol === 'kurye' || ham?.rol === 'mutfak'
      ? ham.rol
      : ham?.kurye_id && !ham?.mutfak_id
      ? 'kurye'
      : 'mutfak';

  const hamTip = String(ham?.hareket_tipi || ham?.islem_turu || ham?.tip || '').toLowerCase();
  const hareketTipi: HakedisHareketTipi = hamTip.includes('odeme')
    ? 'odeme_cikisi'
    : hamTip.includes('iptal') || hamTip.includes('kesinti')
    ? 'iptal_kesintisi'
    : 'siparis_hakedis';

  const yon: HakedisHareketYon =
    ham?.yon === 'giris' || ham?.yon === 'cikis'
      ? ham.yon
      : hareketTipi === 'siparis_hakedis'
      ? 'giris'
      : 'cikis';

  const toplamTutar = Number(ham?.toplam_tutar || ham?.toplamTutar || 0);
  const teslimatUcreti = Math.max(0, Number(ham?.teslimat_ucreti || ham?.teslimatUcreti || 0));
  const hesaplananUrunTutari = toplamTutar > 0 ? Math.max(0, toplamTutar - teslimatUcreti) : 0;

  const brutTutar = Math.max(
    0,
    Number(
      ham?.brut_tutar ??
        ham?.urun_tutari ??
        ham?.ara_toplam ??
        (hesaplananUrunTutari > 0 ? hesaplananUrunTutari : ham?.tutar ?? 0)
    )
  );

  const hamKomisyon = Number(ham?.komisyon_tutari || 0);
  const platformBedeli = Number(ham?.platform_bedeli || 0);
  const toplamKomisyon = Number((hamKomisyon + platformBedeli).toFixed(2));
  const netTutar = Math.max(
    0,
    Number(ham?.net_tutar ?? ham?.net_hakedis ?? (yon === 'giris' && brutTutar > 0 ? Math.max(0, brutTutar - toplamKomisyon) : ham?.tutar ?? 0))
  );

  return {
    id: String(ham?.id || ''),
    alici_id: String(ham?.alici_id || (rol === 'kurye' ? ham?.kurye_id : ham?.mutfak_id) || ''),
    alici_adi: String(
      ham?.alici_adi || ham?.mutfak_adi || ham?.kurye_adi || (rol === 'kurye' ? 'Kurye' : 'Yöresel Mutfak')
    ),
    rol,
    hareket_tipi: hareketTipi,
    yon,
    brut_tutar: Number(brutTutar.toFixed(2)),
    komisyon_orani: Number(ham?.komisyon_orani ?? 0),
    komisyon_tutari: toplamKomisyon,
    net_tutar: Number(netTutar.toFixed(2)),
    siparis_id: ham?.siparis_id,
    siparis_kodu: ham?.siparis_kodu,
    talep_id: ham?.talep_id,
    aciklama: String(
      ham?.aciklama || (ham?.siparis_kodu ? `#${ham.siparis_kodu} sipariş hakediş hareketi` : 'Hakediş defteri hareketi')
    ),
    olusturma_tarihi: String(ham?.olusturma_tarihi || ham?.tarih || ham?.created_at || ''),
  };
};

export interface DefterBakiyeOzeti {
  toplamGiris: number;
  iptalKesintisi: number;
  netHakEdilen: number;
  odenenCikis: number;
  kalanBakiye: number;
  hareketSayisi: number;
}

export const hareketlerdenBakiyeHesapla = (
  hareketler: HakedisHareketi[],
  aliciId?: string,
  rol?: HakedisRolTipi
): DefterBakiyeOzeti => {
  const ilgili = (hareketler || [])
    .map(hakedisHareketiNormalizeEt)
    .filter((h) => {
      const idEslesir = !aliciId || h.alici_id === aliciId;
      const rolEslesir = !rol || h.rol === rol;
      return idEslesir && rolEslesir;
    });

  const toplamGiris = ilgili
    .filter((h) => h.yon === 'giris')
    .reduce((acc, h) => acc + Number(h.net_tutar || 0), 0);

  const iptalKesintisi = ilgili
    .filter((h) => h.hareket_tipi === 'iptal_kesintisi')
    .reduce((acc, h) => acc + Number(h.net_tutar || 0), 0);

  const odenenCikis = ilgili
    .filter((h) => h.hareket_tipi === 'odeme_cikisi')
    .reduce((acc, h) => acc + Number(h.net_tutar || 0), 0);

  const netHakEdilen = Math.max(0, Number((toplamGiris - iptalKesintisi).toFixed(2)));
  const kalanBakiye = Math.max(0, Number((netHakEdilen - odenenCikis).toFixed(2)));

  return {
    toplamGiris: Number(toplamGiris.toFixed(2)),
    iptalKesintisi: Number(iptalKesintisi.toFixed(2)),
    netHakEdilen,
    odenenCikis: Number(odenenCikis.toFixed(2)),
    kalanBakiye,
    hareketSayisi: ilgili.length
  };
};
