import { canliFirebaseAktifMi, belgeGetir, belgeKaydet, koleksiyonGetir } from '@/src/veritabani/VeritabaniServisi';
import { HakedisCekimTalebi } from '@/src/veritabani/GercekVeriYardimcisi';
import { KomisyonAyarTipi } from '@/src/veritabani/VeriTipleri';
import { tumSiparisleriGetir, subeSiparisiMi } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/tumSiparisleriBirlestir';
import {
  HakedisHareketi,
  belgeIdTemizle,
  hakedisHareketiNormalizeEt,
  hakedisHareketleriniTekillestir,
  hakedisKaydiSiparisIcinVarMi,
  hareketSiparisAnahtarlari,
  kayitKimligiEslesirMi,
  kimlikAdaylariUret,
  siparisKuryeUcretiBul,
  telefonNormallestir,
} from './hakedisDefteriTipleri';
import { siparisMutfakFinansiniCoz, siparisTeslimEdildiMi } from './hakedisBakiyeYardimcisi';

export type { HakedisHareketi, HakedisHareketTipi, HakedisHareketYon, HakedisRolTipi } from './hakedisDefteriTipleri';
export { hareketlerdenBakiyeHesapla, siparisKuryeUcretiBul } from './hakedisDefteriTipleri';
export { siparisTeslimEdildiMi } from './hakedisBakiyeYardimcisi';

async function tabanKuryeUcretiGetir(): Promise<number> {
  if (!canliFirebaseAktifMi()) return 70;
  const genel = await belgeGetir<any>('genel_ayarlar', 'genel_ayarlar').catch(() => null);
  return Number(genel?.taban_ucret || 70);
}

export interface HakedisIslemeBaglami {
  komisyonAyarlari?: KomisyonAyarTipi[];
  tabanUcret?: number;
  mutfaklar?: any[];
  kullanicilar?: any[];
}

function mutfakCoz(siparis: any, mutfaklar: any[]): { mutfakId: string; mutfak?: any; mutfakAdi: string } {
  if (subeSiparisiMi(siparis)) {
    return { mutfakId: '', mutfakAdi: String(siparis?.sube_adi || 'Şube') };
  }
  const dogrudanId = String(siparis?.mutfak_id || siparis?.mutfakId || '').trim();
  const siparisMutfakAdi = String(siparis?.mutfak_adi || siparis?.mutfakAdi || siparis?.mutfak || '').trim();
  if (dogrudanId) {
    const mutfak = mutfaklar.find((m: any) => kayitKimligiEslesirMi(kimlikAdaylariUret(m), [dogrudanId]));
    return {
      mutfakId: mutfak ? String(mutfak.id || mutfak.kimlik || dogrudanId).trim() : dogrudanId,
      mutfak,
      mutfakAdi: siparisMutfakAdi || String(mutfak?.ad || mutfak?.isim || 'Yöresel Mutfak'),
    };
  }
  if (siparisMutfakAdi) {
    const aranan = siparisMutfakAdi.toLowerCase();
    const mutfak = mutfaklar.find(
      (m: any) =>
        String(m.ad || '').trim().toLowerCase() === aranan ||
        String(m.isim || '').trim().toLowerCase() === aranan
    );
    if (mutfak) {
      return {
        mutfakId: String(mutfak.id || mutfak.kimlik || '').trim(),
        mutfak,
        mutfakAdi: siparisMutfakAdi,
      };
    }
  }
  return { mutfakId: '', mutfakAdi: siparisMutfakAdi || 'Yöresel Mutfak' };
}

function kuryeCoz(siparis: any, kullanicilar: any[]): { kuryeId: string; kuryeAdi: string } {
  const dogrudanId = String(siparis?.kurye_id || siparis?.atanan_kurye_id || siparis?.kuryeId || '').trim();
  const siparisKuryeAdi = String(siparis?.kurye_adi || siparis?.atananKurye || '').trim();
  const siparisKuryeTel = telefonNormallestir(siparis?.kurye_telefon || siparis?.kuryeTelefon);
  const kuryeler = (kullanicilar || []).filter((k: any) => k?.rol === 'kurye');

  if (dogrudanId) {
    const eslesen = kuryeler.find((k: any) =>
      kayitKimligiEslesirMi(kimlikAdaylariUret(k), [dogrudanId], siparisKuryeTel)
    );
    return {
      kuryeId: eslesen ? String(eslesen.id || eslesen.kimlik || dogrudanId).trim() : dogrudanId,
      kuryeAdi: siparisKuryeAdi || String(eslesen?.ad_soyad || 'Kurye'),
    };
  }
  if (siparisKuryeTel) {
    const eslesen = kuryeler.find((k: any) => telefonNormallestir(k.telefon) === siparisKuryeTel);
    if (eslesen) {
      return {
        kuryeId: String(eslesen.id || eslesen.kimlik || '').trim(),
        kuryeAdi: siparisKuryeAdi || String(eslesen.ad_soyad || 'Kurye'),
      };
    }
  }
  if (siparisKuryeAdi && siparisKuryeAdi.toLowerCase() !== 'kurye') {
    const aranan = siparisKuryeAdi.toLowerCase();
    const eslesen = kuryeler.find((k: any) => String(k.ad_soyad || '').trim().toLowerCase() === aranan);
    if (eslesen) {
      return {
        kuryeId: String(eslesen.id || eslesen.kimlik || '').trim(),
        kuryeAdi: String(eslesen.ad_soyad || siparisKuryeAdi),
      };
    }
  }
  return { kuryeId: '', kuryeAdi: siparisKuryeAdi || 'Kurye' };
}

export async function siparisTeslimHakedisKaydet(
  siparis: any,
  baglam?: HakedisIslemeBaglami
): Promise<{ kuryeHakedis: number; mutfakHakedis: number }> {
  const hamId = String(siparis?.id || siparis?.siparis_kodu || siparis?.siparisKodu || '').trim();
  const temizId = belgeIdTemizle(hamId);
  if (!temizId || !canliFirebaseAktifMi()) return { kuryeHakedis: 0, mutfakHakedis: 0 };

  const [komisyonAyarlari, tabanUcret, mutfaklar, kullanicilar] = await Promise.all([
    baglam?.komisyonAyarlari
      ? Promise.resolve(baglam.komisyonAyarlari)
      : koleksiyonGetir<KomisyonAyarTipi>('komisyon_ayarlari').catch(() => []),
    baglam?.tabanUcret !== undefined ? Promise.resolve(baglam.tabanUcret) : tabanKuryeUcretiGetir(),
    baglam?.mutfaklar ? Promise.resolve(baglam.mutfaklar) : koleksiyonGetir<any>('mutfaklar').catch(() => []),
    baglam?.kullanicilar
      ? Promise.resolve(baglam.kullanicilar)
      : koleksiyonGetir<any>('kullanicilar').catch(() => []),
  ]);

  const siparisKodu = String(siparis?.siparis_kodu || siparis?.siparisKodu || hamId);
  const simdi = String(siparis?.teslim_tarihi || siparis?.guncellenme_tarihi || new Date().toISOString());
  let mutfakHakedis = 0;
  let kuryeHakedis = 0;

  const { mutfakId, mutfak, mutfakAdi } = mutfakCoz(siparis, mutfaklar || []);
  if (!subeSiparisiMi(siparis) && mutfakId && !mutfakId.startsWith('sube-')) {
    const pay = siparisMutfakFinansiniCoz({ ...siparis, mutfak_id: mutfakId }, komisyonAyarlari || [], mutfak);
    const toplamKomisyon = Number((pay.komisyonTutari + pay.platformBedeli).toFixed(2));
    if (pay.netTutar > 0) {
      const hareketId = `hak_mutfak_${temizId}`;
      const kayit: HakedisHareketi = {
        id: hareketId,
        alici_id: mutfakId,
        alici_adi: mutfakAdi,
        rol: 'mutfak',
        hareket_tipi: 'siparis_hakedis',
        yon: 'giris',
        brut_tutar: pay.brutTutar,
        komisyon_orani: pay.komisyonOrani,
        komisyon_tutari: toplamKomisyon,
        net_tutar: pay.netTutar,
        siparis_id: hamId,
        siparis_kodu: siparisKodu,
        aciklama: `#${siparisKodu} sipariş teslimat mutfak net hakedişi`,
        olusturma_tarihi: simdi,
      };
      const basarili = await belgeKaydet('hakedis_hareketleri', hareketId, kayit);
      if (basarili) mutfakHakedis = pay.netTutar;
    }
  }

  const { kuryeId, kuryeAdi } = kuryeCoz(siparis, kullanicilar || []);
  if (kuryeId) {
    const ucret = siparisKuryeUcretiBul(siparis, tabanUcret);
    if (ucret > 0) {
      const hareketId = `hak_kurye_${temizId}`;
      const kayit: HakedisHareketi = {
        id: hareketId,
        alici_id: kuryeId,
        alici_adi: kuryeAdi,
        rol: 'kurye',
        hareket_tipi: 'siparis_hakedis',
        yon: 'giris',
        brut_tutar: ucret,
        komisyon_orani: 0,
        komisyon_tutari: 0,
        net_tutar: ucret,
        siparis_id: hamId,
        siparis_kodu: siparisKodu,
        aciklama: `#${siparisKodu} sipariş kurye teslimat hakedişi`,
        olusturma_tarihi: simdi,
      };
      const basarili = await belgeKaydet('hakedis_hareketleri', hareketId, kayit);
      if (basarili) kuryeHakedis = ucret;
    }
  }

  return { kuryeHakedis, mutfakHakedis };
}

export async function siparisIptalHakedisGeriAl(siparisId: string, gerekce: string): Promise<number> {
  const temizId = belgeIdTemizle(siparisId);
  if (!temizId || !canliFirebaseAktifMi()) return 0;

  const hamHareketler = await koleksiyonGetir<HakedisHareketi>('hakedis_hareketleri').catch(() => []);
  const hedefler = hakedisHareketleriniTekillestir(hamHareketler.map(hakedisHareketiNormalizeEt)).filter(
    (h) => h.hareket_tipi === 'siparis_hakedis' && (h.siparis_id === siparisId || h.siparis_kodu === siparisId)
  );
  if (hedefler.length === 0) return 0;

  let yazilan = 0;
  const simdi = new Date().toISOString();
  for (const h of hedefler) {
    const iptalId = `hak_iptal_${h.rol}_${belgeIdTemizle(h.siparis_id || temizId)}`;
    const kesinti: HakedisHareketi = {
      id: iptalId,
      alici_id: h.alici_id,
      alici_adi: h.alici_adi,
      rol: h.rol,
      hareket_tipi: 'iptal_kesintisi',
      yon: 'cikis',
      brut_tutar: h.brut_tutar,
      komisyon_orani: h.komisyon_orani || 0,
      komisyon_tutari: h.komisyon_tutari || 0,
      net_tutar: h.net_tutar,
      siparis_id: h.siparis_id || siparisId,
      siparis_kodu: h.siparis_kodu || siparisId,
      aciklama: `#${h.siparis_kodu || siparisId} iptal kesintisi (${gerekce})`,
      olusturma_tarihi: simdi,
    };
    const ok = await belgeKaydet('hakedis_hareketleri', iptalId, kesinti);
    if (ok) yazilan++;
  }
  return yazilan;
}

export async function talepOdemeHareketiKaydet(talep: HakedisCekimTalebi): Promise<boolean> {
  if (!talep?.id || talep.durum !== 'odendi' || !canliFirebaseAktifMi()) return false;
  const temizId = belgeIdTemizle(talep.id);
  const kuryeMi = talep.rol_tipi === 'kurye' || (!talep.mutfak_id && Boolean(talep.kurye_id || (talep as any).rol === 'kurye'));
  const aliciId = String(kuryeMi ? talep.kurye_id : talep.mutfak_id) || temizId;
  const aliciAdi = String(kuryeMi ? talep.kurye_adi || talep.hesap_sahibi : talep.mutfak_adi || talep.hesap_sahibi) || 'Alıcı';
  const tutar = Math.max(0, Number(talep.tutar || 0));
  if (!aliciId || tutar <= 0) return false;

  const hareketId = `hak_odeme_${temizId}`;
  const kayit: HakedisHareketi = {
    id: hareketId,
    alici_id: aliciId,
    alici_adi: aliciAdi,
    rol: kuryeMi ? 'kurye' : 'mutfak',
    hareket_tipi: 'odeme_cikisi',
    yon: 'cikis',
    brut_tutar: tutar,
    komisyon_orani: 0,
    komisyon_tutari: 0,
    net_tutar: tutar,
    talep_id: talep.id,
    aciklama: talep.toplu_parti_no
      ? `Banka EFT/FAST ödemesi (${talep.toplu_parti_no})`
      : `Banka EFT/FAST ödemesi (${talep.iban})`,
    olusturma_tarihi: new Date().toISOString(),
  };
  return belgeKaydet('hakedis_hareketleri', hareketId, kayit);
}

export async function kuryeBakiyesiniOdemeSonrasiDus(talep: HakedisCekimTalebi): Promise<boolean> {
  if (!talep || talep.durum !== 'odendi' || !canliFirebaseAktifMi()) return false;
  const kuryeMi =
    talep.rol_tipi === 'kurye' || (!talep.mutfak_id && Boolean(talep.kurye_id || (talep as any).rol === 'kurye'));
  if (!kuryeMi) return false;
  const tutar = Math.max(0, Number(talep.tutar || 0));
  if (tutar <= 0) return false;

  const kullanicilar = await koleksiyonGetir<any>('kullanicilar').catch(() => []);
  const kuryeler = (kullanicilar || []).filter((u: any) => u?.rol === 'kurye');
  const eslesen = kuryeler.find((u: any) =>
    kayitKimligiEslesirMi(
      kimlikAdaylariUret(u),
      [talep.kurye_id],
      (talep as any).telefon,
      u.ad_soyad || u.ad,
      talep.kurye_adi || talep.hesap_sahibi,
      true
    )
  );
  if (!eslesen) return false;

  const hedefId = String(eslesen.id || eslesen.kimlik || talep.kurye_id || '').trim();
  if (!hedefId) return false;
  const mevcutBakiye = Math.max(0, Number(eslesen.bakiye || 0));
  const yeniBakiye = Math.max(0, Number((mevcutBakiye - tutar).toFixed(2)));
  return belgeKaydet('kullanicilar', hedefId, {
    bakiye: yeniBakiye,
    guncellenme_tarihi: new Date().toISOString(),
  });
}

export async function gecmisKayitlariDeftereSenkronizeEt(): Promise<number> {
  if (!canliFirebaseAktifMi()) return 0;
  const [siparisler, talepler, mevcutHareketler, komisyonAyarlari, tabanUcret, mutfaklar, kullanicilar] =
    await Promise.all([
      tumSiparisleriGetir({ subelerDahilMi: true }).catch(() => []),
      koleksiyonGetir<HakedisCekimTalebi>('hakedis_talepleri').catch(() => []),
      koleksiyonGetir<HakedisHareketi>('hakedis_hareketleri').catch(() => []),
      koleksiyonGetir<KomisyonAyarTipi>('komisyon_ayarlari').catch(() => []),
      tabanKuryeUcretiGetir(),
      koleksiyonGetir<any>('mutfaklar').catch(() => []),
      koleksiyonGetir<any>('kullanicilar').catch(() => []),
    ]);

  const baglam: HakedisIslemeBaglami = { komisyonAyarlari, tabanUcret, mutfaklar, kullanicilar };
  const normalizeHareketler = hakedisHareketleriniTekillestir((mevcutHareketler || []).map(hakedisHareketiNormalizeEt));
  const mevcutIdler = new Set(normalizeHareketler.map((h) => h.id));
  const mevcutOdemeTalepIdler = new Set(
    normalizeHareketler.filter((h) => h.hareket_tipi === 'odeme_cikisi' && h.talep_id).map((h) => h.talep_id)
  );
  const mevcutMutfakSipIdler = new Set(
    normalizeHareketler
      .filter((h) => h.rol === 'mutfak' && h.hareket_tipi === 'siparis_hakedis')
      .flatMap(hareketSiparisAnahtarlari)
  );
  const mevcutKuryeSipIdler = new Set(
    normalizeHareketler
      .filter((h) => h.rol === 'kurye' && h.hareket_tipi === 'siparis_hakedis')
      .flatMap(hareketSiparisAnahtarlari)
  );
  let eklenen = 0;

  for (const s of siparisler) {
    if (!siparisTeslimEdildiMi(s)) continue;
    const temiz = belgeIdTemizle(String(s.id || s.siparis_kodu || s.siparisKodu || ''));
    if (!temiz) continue;
    const kod = s.siparis_kodu || s.siparisKodu;
    const mutfakKayitliMi = hakedisKaydiSiparisIcinVarMi(
      mevcutIdler,
      mevcutMutfakSipIdler,
      'mutfak',
      temiz,
      s.id,
      kod
    );
    const kuryeKayitliMi = hakedisKaydiSiparisIcinVarMi(
      mevcutIdler,
      mevcutKuryeSipIdler,
      'kurye',
      temiz,
      s.id,
      kod
    );

    const { mutfakId } = mutfakCoz(s, mutfaklar || []);
    const { kuryeId } = kuryeCoz(s, kullanicilar || []);
    const eksikMutfak = Boolean(!subeSiparisiMi(s) && mutfakId && !mutfakId.startsWith('sube-') && !mutfakKayitliMi);
    const eksikKurye = Boolean(kuryeId && !kuryeKayitliMi);
    if (eksikMutfak || eksikKurye) {
      const sonuc = await siparisTeslimHakedisKaydet(s, baglam);
      if (sonuc.mutfakHakedis > 0 && eksikMutfak) eklenen++;
      if (sonuc.kuryeHakedis > 0 && eksikKurye) eklenen++;
    }
  }

  for (const t of talepler) {
    const temiz = belgeIdTemizle(t.id);
    if (t.durum === 'odendi' && temiz && !mevcutIdler.has(`hak_odeme_${temiz}`) && !mevcutOdemeTalepIdler.has(t.id)) {
      if (await talepOdemeHareketiKaydet(t)) eklenen++;
    }
  }

  return eklenen;
}
