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
    siparis?.kurye_payi ||
      siparis?.kuryePayi ||
      siparis?.kurye_hakedis ||
      siparis?.kurye_ucreti ||
      siparis?.teslimat_ucreti ||
      siparis?.teslimatUcreti ||
      0
  );
  return kayitli > 0 ? Number(kayitli.toFixed(2)) : Number(tabanUcret || 70);
};

export function hakedisKaydiSiparisIcinVarMi(
  mevcutIdler: Set<string>,
  siparisSeti: Set<string | undefined>,
  rol: HakedisRolTipi,
  temizId: string,
  siparisId?: string,
  siparisKodu?: string
): boolean {
  if (rol === 'mutfak') {
    if (mevcutIdler.has(`hak_mutfak_${temizId}`) || mevcutIdler.has(`hakedis_mutfak_${temizId}`)) {
      return true;
    }
  } else {
    if (mevcutIdler.has(`hak_kurye_${temizId}`) || mevcutIdler.has(`hakedis_kurye_${temizId}`)) {
      return true;
    }
  }
  if (siparisId && siparisSeti.has(siparisId)) return true;
  if (siparisKodu && siparisSeti.has(siparisKodu)) return true;
  return false;
}

function hareketIddenSiparisKoduCikar(id: string): string | undefined {
  const onekler = ['hakedis_mutfak_', 'hakedis_kurye_', 'hak_mutfak_', 'hak_kurye_'];
  for (const onek of onekler) {
    if (id.startsWith(onek) && id.length > onek.length) {
      return id.slice(onek.length);
    }
  }
  return undefined;
}

export const hakedisHareketiNormalizeEt = (ham: any): HakedisHareketi => {
  const hamId = String(ham?.id || '');
  const hamRol = String(ham?.rol || '').toLowerCase();
  const rol: HakedisRolTipi =
    hamRol === 'kurye' || hamRol === 'mutfak'
      ? (hamRol as HakedisRolTipi)
      : hamRol === 'sube'
      ? 'mutfak'
      : hamId.startsWith('hakedis_kurye_') || hamId.startsWith('hak_kurye_')
      ? 'kurye'
      : ham?.kurye_id && !ham?.mutfak_id && !ham?.sube_id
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
  const acikNet = ham?.net_tutar ?? ham?.net_hakedis;
  // Kurye uygulaması tutar alanında zaten net tutarı (kuryePayi veya netHakedis) gönderiyor; tekrar komisyon düşme!
  const netTutar = Math.max(
    0,
    Number(
      acikNet !== undefined && acikNet !== null
        ? acikNet
        : ham?.tutar !== undefined && ham?.tutar !== null
        ? ham.tutar
        : yon === 'giris' && brutTutar > 0
        ? Math.max(0, brutTutar - toplamKomisyon)
        : 0
    )
  );

  const cikarilanSiparisId = ham?.siparis_id || hareketIddenSiparisKoduCikar(hamId);

  return {
    id: hamId,
    alici_id: String(
      ham?.alici_id ||
        (rol === 'kurye' ? ham?.kurye_id : ham?.mutfak_id || ham?.sube_id) ||
        ''
    ),
    alici_adi: String(
      ham?.alici_adi ||
        ham?.mutfak_adi ||
        ham?.sube_adi ||
        ham?.kurye_adi ||
        (rol === 'kurye' ? 'Kurye' : 'Yöresel Mutfak')
    ),
    rol,
    hareket_tipi: hareketTipi,
    yon,
    brut_tutar: Number(brutTutar.toFixed(2)),
    komisyon_orani: Number(ham?.komisyon_orani ?? 0),
    komisyon_tutari: toplamKomisyon,
    net_tutar: Number(netTutar.toFixed(2)),
    siparis_id: cikarilanSiparisId,
    siparis_kodu: ham?.siparis_kodu || ham?.siparisKodu || cikarilanSiparisId,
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
