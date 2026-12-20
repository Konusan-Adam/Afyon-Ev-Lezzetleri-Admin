import { yetkiliFetch } from '@/src/MalzemeCekmeceleri/Kimlik/yonetimOturumHafizasi';

export interface PaytrIslemOzeti {
  merchantOid: string;
  siparis_id?: string;
  durum: 'beklemede' | 'odendi' | 'basarisiz' | 'iade_bekliyor' | 'iade_edildi' | 'kismi_iade';
  toplamKurus: number;
  toplamTl?: number;
  iadeEdilenKurus?: number;
  iadeReferansNo?: string;
  iadeGerekcesi?: string;
  iadeTarihi?: string;
  musteriAdi?: string;
  demoMod?: boolean;
  testModu?: boolean;
  hataNedeni?: string;
  guncellemeZamani: number;
}

export async function paytrIslemleriListele(maks = 50): Promise<PaytrIslemOzeti[]> {
  try {
    const yanit = await yetkiliFetch(`/api/paytr/islemler?maks=${encodeURIComponent(String(maks))}`);
    const veri = await yanit.json();
    return Array.isArray(veri?.islemler) ? veri.islemler : [];
  } catch {
    return [];
  }
}

export async function paytrCanliDurumSorgula(merchantOid: string): Promise<{
  basarili: boolean;
  mesaj: string;
}> {
  try {
    const yanit = await yetkiliFetch(`/api/paytr/sorgula/${encodeURIComponent(merchantOid)}`);
    const veri = await yanit.json();
    return { basarili: Boolean(veri?.basarili), mesaj: String(veri?.mesaj || 'Sorgu tamamlandı.') };
  } catch (err: any) {
    return { basarili: false, mesaj: err?.message || 'Durum sorgulanamadı.' };
  }
}

export async function paytrKartIadesiYap(param: {
  merchantOid?: string;
  siparisId?: string;
  iadeTutarTl?: number;
  gerekce?: string;
}): Promise<{ basarili: boolean; mesaj: string; iadeTutarTl?: number }> {
  try {
    const yanit = await yetkiliFetch('/api/paytr/iade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(param),
    });
    const veri = await yanit.json();
    return {
      basarili: Boolean(veri?.basarili),
      mesaj: String(veri?.mesaj || 'İade yanıtı alınamadı.'),
      iadeTutarTl: typeof veri?.iadeTutarTl === 'number' ? veri.iadeTutarTl : undefined,
    };
  } catch (err: any) {
    return { basarili: false, mesaj: err?.message || 'PayTR iade isteği gönderilemedi.' };
  }
}
