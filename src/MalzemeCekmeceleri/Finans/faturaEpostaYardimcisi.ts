import { faturaEpostasiGonder } from '@/src/MalzemeCekmeceleri/Eposta/epostaServisi';
import { EpostaIslemSonucu, epostaGecerliMi } from '@/src/MalzemeCekmeceleri/Eposta/epostaTipleri';
import { FaturaKaydi, faturaGuncelle } from './faturaServisi';

export async function faturaEpostasiHazirlaVeGonder(
  fatura: FaturaKaydi,
  ozelAliciEposta?: string
): Promise<EpostaIslemSonucu> {
  const elleEposta = String(ozelAliciEposta ?? '').trim();
  const kayitliEposta = String(fatura.alici_eposta ?? '').trim();
  const seciliEposta = epostaGecerliMi(elleEposta)
    ? elleEposta
    : epostaGecerliMi(kayitliEposta)
      ? kayitliEposta
      : '';

  if (!seciliEposta && !fatura.alici_kullanici_id && !fatura.alici_telefon) {
    return {
      basarili: false,
      mesaj: 'Alıcı için kayıtlı e-posta adresi veya kullanıcı bilgisi bulunamadı. Lütfen e-posta adresini yazınız.',
    };
  }

  const sonuc = await faturaEpostasiGonder({
    aliciEposta: seciliEposta || undefined,
    hedefId: fatura.alici_kullanici_id || undefined,
    telefon: fatura.alici_telefon || undefined,
    aliciAdi: fatura.tip === 'kurye_makbuz' ? fatura.kesen_unvan : fatura.alan_unvan,
    faturaVeri: {
      fatura_no: fatura.fatura_no,
      tip: fatura.tip,
      tarih: fatura.tarih,
      durum: fatura.durum,
      ettn: fatura.ettn || '',
      kesen_unvan: fatura.kesen_unvan,
      kesen_vergi_no: fatura.kesen_vergi_no || '',
      alan_unvan: fatura.alan_unvan,
      alan_vergi_no: fatura.alan_vergi_no || '',
      vergi_dairesi: fatura.vergi_dairesi || '',
      aciklama: fatura.aciklama,
      tutar: fatura.tutar,
      net_tutar: fatura.net_tutar,
      kdv_orani: fatura.kdv_orani,
      kdv_tutari: fatura.kdv_tutari,
      stopaj_orani: fatura.stopaj_orani || 0,
      stopaj_tutari: fatura.stopaj_tutari || 0,
      yemek_tutari: fatura.yemek_tutari || 0,
      yemek_kdv_tutari: fatura.yemek_kdv_tutari || 0,
      teslimat_tutari: fatura.teslimat_tutari || 0,
      teslimat_kdv_tutari: fatura.teslimat_kdv_tutari || 0,
    },
  });

  if (sonuc.basarili) {
    await faturaGuncelle(fatura.id, {
      eposta_gonderildi_mi: true,
      son_eposta_tarihi: new Date().toISOString(),
      ...(seciliEposta ? { alici_eposta: seciliEposta } : {}),
    });
  }
  return sonuc;
}
