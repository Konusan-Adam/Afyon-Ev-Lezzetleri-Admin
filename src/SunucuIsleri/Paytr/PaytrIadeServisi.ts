import { mariaDbBelgeGetir } from '../../veritabani/MariaDbServisi';
import { paytrApiIadeYap } from './PaytrApiIstemcisi';
import { paytrAnahtarlariTamMi, paytrAyarlariniOku, paytrCanliPosAktifMi } from './PaytrAyarOkuyucu';
import type { PaytrIslemKaydi } from './PaytrDurumHafizasi';
import {
  kurusuTlMetnineCevir,
  merchantOidTemizle,
  tutarKurusaCevir,
} from './PaytrImzaYardimcisi';
import { siparisOdemeDurumunuGuncelle } from './PaytrSiparisSenkronYardimcisi';
import {
  paytrKaydiGetir,
  paytrKaydiKaliciSakla,
  paytrKaydiSiparistenBul,
} from './PaytrVeritabaniDeposu';

export interface PaytrIadeIstegi {
  merchantOid?: string;
  siparisId?: string;
  iadeTutarTl?: number;
  gerekce?: string;
}

export interface PaytrIadeSonucu {
  basarili: boolean;
  durumKodu: number;
  mesaj: string;
  merchantOid?: string;
  iadeTutarTl?: number;
  referansNo?: string;
  demoMod?: boolean;
}

async function siparistenPaytrOidBul(siparisId: string): Promise<string> {
  for (const tablo of ['siparisler', 'sube_siparisleri', 'tamamlanan_siparisler']) {
    const sip = await mariaDbBelgeGetir<Record<string, any>>(tablo, siparisId);
    const oid = sip?.paytr_oid || sip?.paytrOid;
    if (oid) return String(oid);
  }
  return '';
}

async function hedefKaydiCoz(istek: PaytrIadeIstegi): Promise<PaytrIslemKaydi | null> {
  if (istek.merchantOid) {
    const kayit = await paytrKaydiGetir(merchantOidTemizle(istek.merchantOid));
    if (kayit) return kayit;
  }
  if (istek.siparisId) {
    const dbKayit = await paytrKaydiSiparistenBul(istek.siparisId);
    if (dbKayit) return dbKayit;
    const oid = await siparistenPaytrOidBul(istek.siparisId);
    if (oid) return paytrKaydiGetir(oid);
  }
  return null;
}

export async function paytrIadeIslemiCalistir(istek: PaytrIadeIstegi): Promise<PaytrIadeSonucu> {
  const kayit = await hedefKaydiCoz(istek);
  if (!kayit) {
    return {
      basarili: false,
      durumKodu: 404,
      mesaj: 'İade edilecek PayTR ödeme oturumu bulunamadı.',
    };
  }
  if (kayit.durum === 'iade_edildi') {
    return {
      basarili: true,
      durumKodu: 200,
      mesaj: 'Bu ödeme zaten daha önce tamamen iade edilmiş.',
      merchantOid: kayit.merchantOid,
      iadeTutarTl: Number(((kayit.iadeEdilenKurus || kayit.toplamKurus) / 100).toFixed(2)),
    };
  }
  if (kayit.durum === 'iade_bekliyor') {
    return { basarili: false, durumKodu: 409, mesaj: 'Bu işlem için iade süreci zaten devam ediyor.' };
  }
  if (kayit.durum !== 'odendi' && kayit.durum !== 'kismi_iade') {
    return {
      basarili: false,
      durumKodu: 400,
      mesaj: `Sadece ödenmiş işlemler iade edilebilir (Mevcut durum: ${kayit.durum}).`,
    };
  }

  const oncekiIadeKurus = Number(kayit.iadeEdilenKurus || 0);
  const kalanKurus = Math.max(0, Number(kayit.toplamKurus || 0) - oncekiIadeKurus);
  const talepKurus = istek.iadeTutarTl ? tutarKurusaCevir(istek.iadeTutarTl) : kalanKurus;

  if (talepKurus <= 0 || talepKurus > kalanKurus) {
    return {
      basarili: false,
      durumKodu: 400,
      mesaj: `İade tutarı kalan ödenebilir tutarı (${kurusuTlMetnineCevir(kalanKurus)} TL) aşamaz.`,
    };
  }

  const iadeTutarTlMetni = kurusuTlMetnineCevir(talepKurus);
  const referansNo = `IAD${Date.now()}`.slice(0, 32);
  const gerekce = String(istek.gerekce || 'Sipariş iptali nedeniyle iade').slice(0, 200);
  const ayar = paytrAyarlariniOku(kayit.testModu);

  if (kayit.demoMod && !paytrCanliPosAktifMi(ayar)) {
    const yeniToplamIade = oncekiIadeKurus + talepKurus;
    const tamIadeMi = yeniToplamIade >= kayit.toplamKurus;
    await paytrKaydiKaliciSakla({
      ...kayit,
      durum: tamIadeMi ? 'iade_edildi' : 'kismi_iade',
      iadeEdilenKurus: yeniToplamIade,
      iadeReferansNo: referansNo,
      iadeGerekcesi: gerekce,
      iadeTarihi: new Date().toISOString(),
      guncellemeZamani: Date.now(),
    });
    await siparisOdemeDurumunuGuncelle({
      siparisId: kayit.siparis_id || istek.siparisId,
      koleksiyon: kayit.siparisKoleksiyon,
      alanlar: {
        iade_durumu: tamIadeMi ? 'iade_edildi' : 'kismi_iade',
        iade_tutari: Number(kurusuTlMetnineCevir(yeniToplamIade)),
        iade_referans_no: referansNo,
        iade_tarihi: new Date().toISOString(),
        iade_gerekcesi: gerekce,
      },
    });
    return {
      basarili: true,
      durumKodu: 200,
      demoMod: true,
      merchantOid: kayit.merchantOid,
      iadeTutarTl: Number(iadeTutarTlMetni),
      referansNo,
      mesaj: `Demo ödeme kaydı üzerinden ${iadeTutarTlMetni} TL iade işlendi.`,
    };
  }

  if (!paytrAnahtarlariTamMi(ayar)) {
    return {
      basarili: false,
      durumKodu: 503,
      mesaj: 'PayTR mağaza anahtarları tanımlı olmadığı için gerçek kart iadesi yapılamadı.',
    };
  }

  await paytrKaydiKaliciSakla({ ...kayit, durum: 'iade_bekliyor', guncellemeZamani: Date.now() });

  try {
    const yanit = await paytrApiIadeYap({
      ayar,
      merchantOid: kayit.merchantOid,
      returnAmountTl: iadeTutarTlMetni,
      referansNo,
    });

    if (yanit?.status === 'success') {
      const yeniToplamIade = oncekiIadeKurus + talepKurus;
      const tamIadeMi = yeniToplamIade >= kayit.toplamKurus;
      const tarih = new Date().toISOString();

      await paytrKaydiKaliciSakla({
        ...kayit,
        durum: tamIadeMi ? 'iade_edildi' : 'kismi_iade',
        iadeEdilenKurus: yeniToplamIade,
        iadeReferansNo: String(yanit.reference_no || referansNo),
        iadeGerekcesi: gerekce,
        iadeTarihi: tarih,
        guncellemeZamani: Date.now(),
      });
      await siparisOdemeDurumunuGuncelle({
        siparisId: kayit.siparis_id || istek.siparisId,
        koleksiyon: kayit.siparisKoleksiyon,
        alanlar: {
          iade_durumu: tamIadeMi ? 'iade_edildi' : 'kismi_iade',
          iade_tutari: Number(kurusuTlMetnineCevir(yeniToplamIade)),
          iade_referans_no: String(yanit.reference_no || referansNo),
          iade_tarihi: tarih,
          iade_gerekcesi: gerekce,
        },
      });
      return {
        basarili: true,
        durumKodu: 200,
        merchantOid: kayit.merchantOid,
        iadeTutarTl: Number(iadeTutarTlMetni),
        referansNo: String(yanit.reference_no || referansNo),
        mesaj: `PayTR üzerinden ${iadeTutarTlMetni} TL kart iadesi başarıyla tamamlandı.`,
      };
    }

    await paytrKaydiKaliciSakla({
      ...kayit,
      durum: oncekiIadeKurus > 0 ? 'kismi_iade' : 'odendi',
      hataNedeni: String(yanit?.err_msg || 'PayTR iade talebi reddedildi.'),
      guncellemeZamani: Date.now(),
    });
    return {
      basarili: false,
      durumKodu: 400,
      mesaj: `PayTR iade reddedildi: ${yanit?.err_msg || 'Bilinmeyen PayTR yanıtı'}`,
    };
  } catch (err: any) {
    await paytrKaydiKaliciSakla({
      ...kayit,
      durum: oncekiIadeKurus > 0 ? 'kismi_iade' : 'odendi',
      guncellemeZamani: Date.now(),
    });
    return {
      basarili: false,
      durumKodu: 502,
      mesaj: `PayTR iade sunucusuna bağlanılamadı: ${err?.message || 'Bağlantı hatası'}`,
    };
  }
}
