import { HakedisCekimTalebi } from '@/src/veritabani/GercekVeriYardimcisi';
import { KomisyonAyarTipi } from '@/src/veritabani/VeriTipleri';
import { komisyonHesapla, mutfakGirisUcretiBilgisiAl } from '@/src/MalzemeCekmeceleri/komisyonServisi';
import { siparisUrunTutariBul, subeSiparisiMi } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/tumSiparisleriBirlestir';
import {
  belgeIdTemizle,
  HakedisHareketi,
  hareketlerdenBakiyeHesapla,
  kayitKimligiEslesirMi,
  kimlikAdaylariUret,
  siparisKuryeUcretiBul,
} from './hakedisDefteriTipleri';

const VARSAYILAN_KOMISYON_ORANI = 10;

function sayisalDeger(deger: unknown): number | undefined {
  if (deger === undefined || deger === null || deger === '') return undefined;
  const sayi = Number(deger);
  return Number.isFinite(sayi) ? sayi : undefined;
}

export function siparisTeslimEdildiMi(siparis: any): boolean {
  if (!siparis || typeof siparis !== 'object') return false;
  if (siparis.iptal_mi === true || siparis.iade_mi === true) return false;
  const durum = String(siparis.durum || '').trim().toLowerCase();
  const asama = String(siparis.asama || '').trim().toLowerCase();
  if (
    durum.includes('iptal') ||
    asama.includes('iptal') ||
    durum.includes('iade') ||
    asama.includes('iade') ||
    durum.includes('reddedildi') ||
    asama.includes('reddedildi')
  ) {
    return false;
  }
  if (siparis.teslim_edildi_mi === true) return true;
  return (
    durum === 'teslim_edildi' ||
    durum === 'teslim' ||
    durum === 'tamamlandi' ||
    asama === 'teslim_edildi' ||
    asama === 'teslim' ||
    asama === 'tamamlandi'
  );
}

export function siparisAnahtarKumesiUret(siparis: any): string[] {
  const hamlar = [siparis?.id, siparis?.siparis_kodu, siparis?.siparisKodu];
  const sonuc = new Set<string>();
  for (const h of hamlar) {
    const ham = String(h || '').trim().toLowerCase();
    if (!ham) continue;
    sonuc.add(ham);
    const temiz = belgeIdTemizle(ham).toLowerCase();
    if (temiz) sonuc.add(temiz);
  }
  return Array.from(sonuc);
}

export function siparisMutfakFinansiniCoz(
  siparis: any,
  komisyonAyarlari: KomisyonAyarTipi[],
  mutfak?: any
): { brutTutar: number; komisyonOrani: number; komisyonTutari: number; platformBedeli: number; netTutar: number } {
  const brutTutar = siparisUrunTutariBul(siparis);
  const kayitliNet =
    sayisalDeger(siparis?.net_hakedis) ??
    sayisalDeger(siparis?.mutfak_net_hakedis) ??
    sayisalDeger(siparis?.mutfak_hakedis);
  const kayitliKomisyon = sayisalDeger(siparis?.komisyon_tutari);
  const kayitliPlatform = Math.max(0, sayisalDeger(siparis?.platform_bedeli) ?? 0);
  const kayitliOran = sayisalDeger(siparis?.komisyon_orani);

  if (kayitliNet !== undefined && (kayitliNet > 0 || brutTutar === 0)) {
    const komisyon =
      kayitliKomisyon !== undefined
        ? Math.max(0, Number(kayitliKomisyon.toFixed(2)))
        : Math.max(0, Number((brutTutar - kayitliNet - kayitliPlatform).toFixed(2)));
    const oran =
      kayitliOran !== undefined
        ? kayitliOran
        : brutTutar > 0
        ? Math.round((komisyon / brutTutar) * 1000) / 10
        : 0;
    return {
      brutTutar,
      komisyonOrani: oran,
      komisyonTutari: komisyon,
      platformBedeli: kayitliPlatform,
      netTutar: Math.max(0, Number(kayitliNet.toFixed(2))),
    };
  }

  if (kayitliKomisyon !== undefined && kayitliKomisyon > 0) {
    const netTutar = Math.max(0, Number((brutTutar - kayitliKomisyon - kayitliPlatform).toFixed(2)));
    const oran =
      kayitliOran !== undefined
        ? kayitliOran
        : brutTutar > 0
        ? Math.round((kayitliKomisyon / brutTutar) * 1000) / 10
        : 0;
    return {
      brutTutar,
      komisyonOrani: oran,
      komisyonTutari: Number(kayitliKomisyon.toFixed(2)),
      platformBedeli: kayitliPlatform,
      netTutar,
    };
  }

  const mutfakId = String(siparis?.mutfak_id || mutfak?.id || mutfak?.kimlik || '');
  const aktifAyar =
    komisyonAyarlari.find((a) => a.tip === 'mutfak' && a.hedefId === mutfakId && a.aktif_mi) ||
    komisyonAyarlari.find((a) => a.tip === 'genel' && a.aktif_mi);

  if (aktifAyar || (mutfak?.komisyon_orani !== undefined && mutfak?.komisyon_orani !== null)) {
    const k = komisyonHesapla(brutTutar, komisyonAyarlari, mutfakId, mutfak);
    return {
      brutTutar,
      komisyonOrani: k.komisyonOrani,
      komisyonTutari: k.komisyonTutari,
      platformBedeli: k.platformBedeli,
      netTutar: Math.max(0, Number(k.netHakedis.toFixed(2))),
    };
  }

  const komisyonTutari = Number(((brutTutar * VARSAYILAN_KOMISYON_ORANI) / 100).toFixed(2));
  return {
    brutTutar,
    komisyonOrani: VARSAYILAN_KOMISYON_ORANI,
    komisyonTutari,
    platformBedeli: 0,
    netTutar: Math.max(0, Number((brutTutar - komisyonTutari).toFixed(2))),
  };
}

export function mutfakCuzdanOzetiHesapla(params: {
  mutfak: any;
  siparisler: any[];
  tekilHareketler: HakedisHareketi[];
  mutfakDefterSiparisSeti: Set<string>;
  talepler: HakedisCekimTalebi[];
  komisyonAyarlari: KomisyonAyarTipi[];
}) {
  const { mutfak, siparisler, tekilHareketler, mutfakDefterSiparisSeti, talepler, komisyonAyarlari } = params;
  const mId = String(mutfak.id || mutfak.kimlik || '');
  const mAd = mutfak.ad || mutfak.mutfak_adi || 'Yöresel Mutfak';
  const adaylar = kimlikAdaylariUret(mutfak);
  const defter = hareketlerdenBakiyeHesapla(tekilHareketler, adaylar, 'mutfak');

  const kayitsizMutfakSip = siparisler.filter((s) => {
    if (!siparisTeslimEdildiMi(s) || subeSiparisiMi(s)) return false;
    const eslesir = kayitKimligiEslesirMi(
      adaylar,
      [s.mutfak_id, s.mutfakId],
      undefined,
      mAd,
      s.mutfak_adi || s.mutfakAdi || s.mutfak,
      true
    );
    if (!eslesir) return false;
    return !siparisAnahtarKumesiUret(s).some((anahtar) => mutfakDefterSiparisSeti.has(anahtar));
  });

  const kayitsizHakEdilen = kayitsizMutfakSip.reduce(
    (acc, s) => acc + siparisMutfakFinansiniCoz(s, komisyonAyarlari, mutfak).netTutar,
    0
  );

  const girisBilgisi = mutfakGirisUcretiBilgisiAl(komisyonAyarlari, mId, mutfak);
  const aktifAyarVarMi = Boolean(
    komisyonAyarlari.find((a) => a.tip === 'mutfak' && a.hedefId === mId && a.aktif_mi) ||
      komisyonAyarlari.find((a) => a.tip === 'genel' && a.aktif_mi) ||
      (mutfak?.komisyon_orani !== undefined && mutfak?.komisyon_orani !== null)
  );
  const ornekOran = aktifAyarVarMi
    ? komisyonHesapla(100, komisyonAyarlari, mId, mutfak).komisyonOrani
    : VARSAYILAN_KOMISYON_ORANI;
  const toplamHakEdilen = Math.round(defter.netHakEdilen + kayitsizHakEdilen);

  const ilgiliTalepler = talepler.filter((t) => {
    const mutfakTalebi = t.rol_tipi === 'mutfak' || (!t.kurye_id && Boolean(t.mutfak_id || t.mutfak_adi));
    if (!mutfakTalebi) return false;
    return kayitKimligiEslesirMi(adaylar, [t.mutfak_id], undefined, mAd, t.mutfak_adi || t.hesap_sahibi, true);
  });

  const talepOdenenToplam = ilgiliTalepler.filter((t) => t.durum === 'odendi').reduce((a, t) => a + Number(t.tutar || 0), 0);
  const odenenToplam = Math.max(defter.odenenCikis, talepOdenenToplam);
  const bekleyenToplam = ilgiliTalepler.filter((t) => t.durum === 'beklemede').reduce((a, t) => a + Number(t.tutar || 0), 0);
  const cekilebilirBakiye = Math.max(
    0,
    Math.round(toplamHakEdilen - girisBilgisi.kesilecekTutar - odenenToplam - bekleyenToplam)
  );

  return {
    id: mId,
    ad: mAd,
    toplamHakEdilen,
    odenenToplam,
    bekleyenToplam,
    cekilebilirBakiye,
    ilgiliTalepler,
    komisyonOrani: ornekOran || VARSAYILAN_KOMISYON_ORANI,
    girisUcretiKesintisi: girisBilgisi.kesilecekTutar,
  };
}

export function kuryeCuzdanOzetiHesapla(params: {
  kurye: any;
  siparisler: any[];
  tekilHareketler: HakedisHareketi[];
  kuryeDefterSiparisSeti: Set<string>;
  talepler: HakedisCekimTalebi[];
  tabanKuryeUcreti: number;
}) {
  const { kurye, siparisler, tekilHareketler, kuryeDefterSiparisSeti, talepler, tabanKuryeUcreti } = params;
  const kId = String(kurye.id || kurye.kimlik || '');
  const kAd = kurye.ad_soyad || kurye.ad || 'Kurye';
  const adaylar = kimlikAdaylariUret(kurye);
  const defter = hareketlerdenBakiyeHesapla(tekilHareketler, adaylar, 'kurye');

  const kayitsizKuryeSip = siparisler.filter((s) => {
    if (!siparisTeslimEdildiMi(s)) return false;
    const eslesir = kayitKimligiEslesirMi(
      adaylar,
      [s.kurye_id, s.atanan_kurye_id, s.kuryeId],
      s.kurye_telefon || s.kuryeTelefon,
      kAd,
      s.kurye_adi || s.atananKurye,
      true
    );
    if (!eslesir) return false;
    return !siparisAnahtarKumesiUret(s).some((anahtar) => kuryeDefterSiparisSeti.has(anahtar));
  });

  const kayitsizHakEdilen = kayitsizKuryeSip.reduce(
    (acc, s) => acc + siparisKuryeUcretiBul(s, tabanKuryeUcreti),
    0
  );

  const ilgiliTalepler = talepler.filter((t) => {
    const kuryeTalebi = t.rol_tipi === 'kurye' || (!t.mutfak_id && Boolean(t.kurye_id || (t as any).rol === 'kurye'));
    if (!kuryeTalebi) return false;
    return kayitKimligiEslesirMi(adaylar, [t.kurye_id], (t as any).telefon, kAd, t.kurye_adi || t.hesap_sahibi, true);
  });

  const talepOdenenToplam = ilgiliTalepler.filter((t) => t.durum === 'odendi').reduce((a, t) => a + Number(t.tutar || 0), 0);
  const odenenToplam = Math.max(defter.odenenCikis, talepOdenenToplam);
  const bekleyenToplam = ilgiliTalepler.filter((t) => t.durum === 'beklemede').reduce((a, t) => a + Number(t.tutar || 0), 0);

  const kazancVeyaIptalVarMi = defter.toplamGiris > 0 || defter.iptalKesintisi > 0 || kayitsizHakEdilen > 0;
  const toplamHakEdilen = kazancVeyaIptalVarMi
    ? Math.round(defter.netHakEdilen + kayitsizHakEdilen)
    : Math.round(Number(kurye.bakiye || 0));

  const cekilebilirBakiye = Math.max(0, Math.round(toplamHakEdilen - odenenToplam - bekleyenToplam));

  return {
    id: kId,
    ad: kAd,
    toplamHakEdilen,
    odenenToplam,
    bekleyenToplam,
    cekilebilirBakiye,
    ilgiliTalepler,
  };
}
