import { paytrKartIadesiYap } from '@/src/MalzemeCekmeceleri/Finans/paytrIslemServisi';
import { hukukiDelilDamgalaVeKaydet } from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/hukukiDelilServisi';

export async function iptalSonrasiPaytrIadesiUygula(param: {
  siparisId: string;
  hamSiparis?: Record<string, any>;
  gerekce: string;
}): Promise<{ islemYapildi: boolean; basarili: boolean; mesaj?: string }> {
  const s = param.hamSiparis || {};
  const paytrOid = String(s.paytr_oid || s.paytrOid || '').trim();
  const odemeDurumu = String(s.odeme_durumu || s.odemeDurumu || '').toLowerCase();
  const iadeDurumu = String(s.iade_durumu || '').toLowerCase();

  if (!paytrOid || odemeDurumu !== 'odendi' || iadeDurumu === 'iade_edildi') {
    return { islemYapildi: false, basarili: true };
  }

  const sonuc = await paytrKartIadesiYap({
    merchantOid: paytrOid,
    siparisId: param.siparisId,
    gerekce: param.gerekce,
  });

  if (sonuc.basarili) {
    void hukukiDelilDamgalaVeKaydet({
      islemTuru: 'iptal',
      sozlesmeTuru: 'paytr_kart_iadesi',
      sozlesmeVersiyonu: '1.0.0',
      ilgiliKayitId: param.siparisId,
      onaylandiMi: true,
      ekDetay: {
        paytrOid,
        iadeTutarTl: sonuc.iadeTutarTl,
        gerekce: param.gerekce,
      },
    });
  }

  return {
    islemYapildi: true,
    basarili: sonuc.basarili,
    mesaj: sonuc.mesaj,
  };
}
