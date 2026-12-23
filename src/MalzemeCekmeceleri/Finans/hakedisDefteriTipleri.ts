import {
  belgeIdTemizle,
  hakedisHareketleriniTekillestir,
  hareketIddenSiparisKoduCikar,
  kayitKimligiEslesirMi,
  kimlikAdaylariUret,
} from './hakedisTekillestirme';

export {
  belgeIdTemizle,
  hakedisHareketleriniTekillestir,
  hareketIddenSiparisKoduCikar,
  hareketSiparisAnahtarlari,
  kayitKimligiEslesirMi,
  kimlikAdaylariUret,
  telefonNormallestir,
} from './hakedisTekillestirme';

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

function sonluSayi(deger: unknown): number | undefined {
  if (deger === undefined || deger === null || deger === '') return undefined;
  const sayi = Number(deger);
  return Number.isFinite(sayi) ? sayi : undefined;
}

export const siparisKuryeUcretiBul = (siparis: any, tabanUcret = 70): number => {
  const acikKurye =
    sonluSayi(siparis?.kurye_payi) ??
    sonluSayi(siparis?.kuryePayi) ??
    sonluSayi(siparis?.kurye_hakedis) ??
    sonluSayi(siparis?.kurye_ucreti);
  const teslimat = sonluSayi(siparis?.teslimat_ucreti) ?? sonluSayi(siparis?.teslimatUcreti);

  if (acikKurye !== undefined && acikKurye > 0) return Number(acikKurye.toFixed(2));
  if (teslimat !== undefined && teslimat > 0) return Number(teslimat.toFixed(2));
  if (acikKurye === 0 || teslimat === 0) return 0;
  return Number(tabanUcret || 70);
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
  const sId = String(siparisId || '').trim().toLowerCase();
  const sKod = String(siparisKodu || '').trim().toLowerCase();
  const temizKod = sKod ? belgeIdTemizle(sKod).toLowerCase() : '';
  const temizHam = temizId.toLowerCase();
  const temizSet = new Set(Array.from(siparisSeti).filter(Boolean).map((x) => String(x).trim().toLowerCase()));
  if (sId && temizSet.has(sId)) return true;
  if (sKod && temizSet.has(sKod)) return true;
  if (temizKod && temizSet.has(temizKod)) return true;
  if (temizHam && temizSet.has(temizHam)) return true;
  return false;
}

export const hakedisHareketiNormalizeEt = (ham: any): HakedisHareketi => {
  const hamId = String(ham?.id || '');
  const hamRol = String(ham?.rol || '').toLowerCase();
  const rol: HakedisRolTipi =
    hamRol === 'kurye' || hamRol === 'mutfak'
      ? (hamRol as HakedisRolTipi)
      : hamRol === 'sube'
      ? 'mutfak'
      : hamId.startsWith('hakedis_kurye_') || hamId.startsWith('hak_kurye_') || hamId.startsWith('hak_iptal_kurye_')
      ? 'kurye'
      : ham?.kurye_id && !ham?.mutfak_id && !ham?.sube_id
      ? 'kurye'
      : 'mutfak';

  const hamTip = String(ham?.hareket_tipi || ham?.islem_turu || ham?.tip || '').toLowerCase();
  const hamNetSayi = Number(ham?.net_tutar ?? ham?.net_hakedis ?? ham?.tutar ?? 0);
  const negatifMi = Number.isFinite(hamNetSayi) && hamNetSayi < 0;

  const hareketTipi: HakedisHareketTipi = hamTip.includes('odeme')
    ? 'odeme_cikisi'
    : hamTip.includes('iptal') || hamTip.includes('kesinti') || negatifMi
    ? 'iptal_kesintisi'
    : 'siparis_hakedis';

  const yon: HakedisHareketYon =
    ham?.yon === 'giris' || ham?.yon === 'cikis'
      ? ham.yon
      : hareketTipi === 'siparis_hakedis'
      ? 'giris'
      : 'cikis';

  const hamKomisyon = Math.max(0, Number(ham?.komisyon_tutari || 0));
  const platformBedeli = Math.max(0, Number(ham?.platform_bedeli || 0));
  const toplamKomisyon = Number((hamKomisyon + platformBedeli).toFixed(2));
  const acikNet = ham?.net_tutar ?? ham?.net_hakedis;

  const toplamTutar = Number(ham?.toplam_tutar || ham?.toplamTutar || 0);
  const teslimatUcreti = Math.max(0, Number(ham?.teslimat_ucreti || ham?.teslimatUcreti || 0));
  const hesaplananUrunTutari = toplamTutar > 0 ? Math.max(0, toplamTutar - teslimatUcreti) : 0;

  const acikBrut = sonluSayi(ham?.brut_tutar) ?? sonluSayi(ham?.urun_tutari) ?? sonluSayi(ham?.ara_toplam);
  const hamTutarMutlak = Math.abs(Number(ham?.tutar ?? 0)) || 0;

  const netTutar = Math.max(
    0,
    Math.abs(
      Number(
        acikNet !== undefined && acikNet !== null
          ? acikNet
          : ham?.tutar !== undefined && ham?.tutar !== null
          ? ham.tutar
          : yon === 'giris' && (acikBrut || hesaplananUrunTutari) > 0
          ? Math.max(0, (acikBrut ?? hesaplananUrunTutari) - toplamKomisyon)
          : 0
      )
    )
  );

  const brutTutar = Math.max(
    0,
    acikBrut !== undefined
      ? acikBrut
      : hesaplananUrunTutari > 0
      ? hesaplananUrunTutari
      : rol === 'mutfak' && yon === 'giris' && netTutar > 0 && toplamKomisyon > 0
      ? Number((netTutar + toplamKomisyon).toFixed(2))
      : hamTutarMutlak || netTutar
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
  aliciKimlikleri?: string | string[],
  rol?: HakedisRolTipi
): DefterBakiyeOzeti => {
  const adaylar = Array.isArray(aliciKimlikleri)
    ? aliciKimlikleri.filter(Boolean)
    : aliciKimlikleri
    ? [aliciKimlikleri]
    : [];
  const tekilHareketler = hakedisHareketleriniTekillestir((hareketler || []).map(hakedisHareketiNormalizeEt));

  const ilgili = tekilHareketler.filter((h) => {
    const rolEslesir = !rol || h.rol === rol;
    if (!rolEslesir) return false;
    if (adaylar.length === 0) return true;
    return kayitKimligiEslesirMi(adaylar, [h.alici_id, (h as any).kurye_id, (h as any).mutfak_id]);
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
    hareketSayisi: ilgili.length,
  };
};
