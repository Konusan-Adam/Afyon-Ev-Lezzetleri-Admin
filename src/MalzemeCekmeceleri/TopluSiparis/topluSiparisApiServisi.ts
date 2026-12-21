import {
  MYSQL_API_URL,
  mariaDbBelgeKaydet,
  mariaDbKoleksiyonGetirDetayli,
  phpApiBasliklariniOlustur,
} from '@/src/veritabani/MariaDbServisi';
import { hamPayiCoz, hamTalebiCoz } from './topluSiparisDonusturucu';
import type {
  KuryeSecenegi,
  TopluPayDurumu,
  TopluSiparisPayi,
  TopluSiparisTalebi,
  TopluTalepGuncellemeVerisi,
} from './topluSiparisTipleri';

export async function topluSiparisVerileriniGetir(varsayilanKomisyon = 15): Promise<{
  talepler: TopluSiparisTalebi[];
  paylar: TopluSiparisPayi[];
  hataOlustu: boolean;
}> {
  const [talepSonuc, paySonuc] = await Promise.all([
    mariaDbKoleksiyonGetirDetayli<Record<string, any>>('toplu_siparis_talepleri', 300),
    mariaDbKoleksiyonGetirDetayli<Record<string, any>>('toplu_siparis_paylari', 600),
  ]);

  const talepler = talepSonuc.veriler
    .map((t) => hamTalebiCoz(t, varsayilanKomisyon))
    .filter((t) => Boolean(t.id));

  const komisyonHaritasi = new Map<string, number>();
  for (const t of talepler) komisyonHaritasi.set(t.id, t.komisyon_orani);

  const paylar = paySonuc.veriler
    .map((p) => {
      const talepId = String(p.talep_id || p.toplu_siparis_id || '');
      return hamPayiCoz(p, komisyonHaritasi.get(talepId) ?? varsayilanKomisyon);
    })
    .filter((p) => Boolean(p.id && p.talep_id));

  return {
    talepler,
    paylar,
    hataOlustu: talepSonuc.hataOlustu || paySonuc.hataOlustu,
  };
}

export async function topluSiparisPayAlIstegi(param: {
  talepId: string;
  mutfakId: string;
  mutfakAdi: string;
  mutfakTipi: string;
  miktar: number;
  birimFiyat: number;
}): Promise<{ basarili: boolean; mesaj: string }> {
  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=toplu_siparis_pay_al`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({
        koleksiyon: 'toplu_siparis_talepleri',
        talep_id: param.talepId,
        mutfak_id: param.mutfakId,
        mutfak_adi: param.mutfakAdi,
        mutfak_tipi: param.mutfakTipi,
        alinan_miktar: param.miktar,
        miktar: param.miktar,
        ustlenilen_miktar: param.miktar,
        birim_fiyat: param.birimFiyat,
        standart_onaylandi_mi: true,
        atayan: 'patron',
      }),
    });
    const json = await yanit.json().catch(() => null);
    if (yanit.ok && json?.durum === 'basarili') {
      return {
        basarili: true,
        mesaj: String(json?.mesaj || 'Kalan miktar mutfağa/şubeye başarıyla atandı.'),
      };
    }
    return {
      basarili: false,
      mesaj: String(json?.mesaj || `Atama başarısız (HTTP ${yanit.status})`),
    };
  } catch (err: any) {
    return { basarili: false, mesaj: err?.message || 'Pay atama sunucu bağlantı hatası.' };
  }
}

export async function topluSiparisTalepGuncelle(
  talepId: string,
  guncelleme: TopluTalepGuncellemeVerisi
): Promise<boolean> {
  return mariaDbBelgeKaydet(
    'toplu_siparis_talepleri',
    talepId,
    {
      durum: guncelleme.durum,
      birim_fiyat: guncelleme.birim_fiyat,
      toplam_tutar: guncelleme.toplam_tutar,
      teslim_tarihi: guncelleme.teslim_tarihi,
      hedef_tarih: guncelleme.teslim_tarihi,
      teslim_saati: guncelleme.teslim_saati,
      komisyon_orani: guncelleme.komisyon_orani,
      notlar: guncelleme.notlar,
      guncellenme_tarihi: new Date().toISOString(),
    },
    true
  );
}

export async function topluSiparisOdemeDurumuGuncelle(
  talepId: string,
  onayliMi: boolean,
  onaylayan = 'Patron'
): Promise<boolean> {
  const simdi = new Date().toISOString();
  return mariaDbBelgeKaydet(
    'toplu_siparis_talepleri',
    talepId,
    {
      odeme_durumu: onayliMi ? 'onaylandi' : 'bekliyor',
      odeme_onay_tarihi: onayliMi ? simdi : '',
      odeme_onaylayan: onayliMi ? onaylayan : '',
      guncellenme_tarihi: simdi,
    },
    true
  );
}

export async function topluSiparisPayDurumuGuncelle(
  payId: string,
  yeniDurum: TopluPayDurumu
): Promise<boolean> {
  return mariaDbBelgeKaydet(
    'toplu_siparis_paylari',
    payId,
    {
      durum: yeniDurum,
      guncellenme_tarihi: new Date().toISOString(),
    },
    true
  );
}

export async function topluSiparisKuryeAta(
  talepId: string,
  kurye: KuryeSecenegi
): Promise<boolean> {
  return mariaDbBelgeKaydet(
    'toplu_siparis_talepleri',
    talepId,
    {
      kurye_id: kurye.id,
      kurye_adi: kurye.ad_soyad,
      kurye_telefon: kurye.telefon,
      kurye_atama_tarihi: new Date().toISOString(),
      guncellenme_tarihi: new Date().toISOString(),
    },
    true
  );
}

export async function topluSiparisTeslimTamamla(
  talepId: string,
  payIdleri: string[]
): Promise<boolean> {
  const simdi = new Date().toISOString();
  const talepOk = await mariaDbBelgeKaydet(
    'toplu_siparis_talepleri',
    talepId,
    {
      durum: 'teslim_edildi',
      teslim_tamamlanma_tarihi: simdi,
      guncellenme_tarihi: simdi,
    },
    true
  );
  if (talepOk && payIdleri.length > 0) {
    await Promise.allSettled(
      payIdleri.map((payId) =>
        mariaDbBelgeKaydet(
          'toplu_siparis_paylari',
          payId,
          { durum: 'teslim_edildi', guncellenme_tarihi: simdi },
          true
        )
      )
    );
  }
  return talepOk;
}
