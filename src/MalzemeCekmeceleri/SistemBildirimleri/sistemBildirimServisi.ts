import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  MYSQL_API_URL,
  mariaDbYerelYenile,
  phpApiBasliklariniOlustur,
} from '@/src/veritabani/MariaDbServisi';
import {
  belgeKaydet,
  belgeSil,
  koleksiyonGetir,
  koleksiyonuCanliDinle,
} from '@/src/veritabani/VeritabaniServisi';
import { patronBildirimiEkle } from '@/src/MalzemeCekmeceleri/PatronBildirimServisi';
import type {
  HedefSecenegi,
  SistemBildirimKaydi,
  SistemBildirimYayinFormu,
  SistemBildirimYayinSonucu,
} from './sistemBildirimTipleri';

function bitisTarihiBicimlendir(girdi?: string): string | null {
  const temiz = String(girdi || '').trim();
  if (!temiz) return null;
  if (temiz.includes('T') && temiz.length === 16) {
    return `${temiz.replace('T', ' ')}:00`;
  }
  return temiz;
}

function sayiOku(deger: unknown): number {
  const sayi = Number(deger);
  return Number.isFinite(sayi) && sayi >= 0 ? Math.round(sayi) : 0;
}

function bildirimKaydiNormallestir(ham: any): SistemBildirimKaydi {
  const aktifDeger =
    ham?.aktif === false || ham?.aktif === 0 || ham?.aktif === '0' || ham?.aktif_mi === false ? 0 : 1;
  return {
    id: String(ham?.id || ham?.kimlik || ''),
    baslik: String(ham?.baslik || ''),
    mesaj: String(ham?.mesaj || ''),
    tur: String(ham?.tur || 'duyuru'),
    oncelik: String(ham?.oncelik || 'normal'),
    hedef_rol: String(ham?.hedef_rol || 'tumu'),
    hedef_id: ham?.hedef_id ? String(ham.hedef_id) : null,
    tiklama_eylemi: ham?.tiklama_eylemi ? String(ham.tiklama_eylemi) : null,
    hedef_url: ham?.hedef_url ? String(ham.hedef_url) : null,
    aktif: aktifDeger,
    fcm_gonderilen:
      ham?.fcm_gonderilen !== undefined ? sayiOku(ham.fcm_gonderilen) : undefined,
    fcm_basarili:
      ham?.fcm_basarili !== undefined ? sayiOku(ham.fcm_basarili) : undefined,
    bitis_tarihi: ham?.bitis_tarihi ? String(ham.bitis_tarihi) : null,
    olusturma_tarihi: ham?.olusturma_tarihi ? String(ham.olusturma_tarihi) : undefined,
    guncellenme_tarihi: ham?.guncellenme_tarihi ? String(ham.guncellenme_tarihi) : undefined,
  };
}

export async function sistemBildirimiYayinla(
  form: SistemBildirimYayinFormu
): Promise<SistemBildirimYayinSonucu> {
  const baslik = form.baslik.trim();
  const mesaj = form.mesaj.trim();
  if (!baslik || !mesaj) {
    return {
      basarili: false,
      mesaj: 'Başlık ve mesaj alanları zorunludur.',
      fcmGonderilen: 0,
      fcmBasarili: 0,
    };
  }

  const veri: Record<string, unknown> = {
    baslik,
    mesaj,
    tur: form.tur,
    oncelik: form.oncelik,
    hedef_rol: form.hedef_rol,
    hedef_id: form.hedef_rol === 'tumu' ? null : String(form.hedef_id || '').trim() || null,
    tiklama_eylemi: String(form.tiklama_eylemi || '').trim() || null,
    hedef_url: String(form.hedef_url || '').trim() || null,
    bitis_tarihi: bitisTarihiBicimlendir(form.bitis_tarihi),
    fcm_gonder: form.fcm_gonder !== false,
  };

  try {
    const yanit = await fetch(`${MYSQL_API_URL}?islem=sistem_bildirimi_yayinla`, {
      method: 'POST',
      headers: phpApiBasliklariniOlustur({ json: true, yetkiliPanel: true }),
      body: JSON.stringify({
        islem: 'sistem_bildirimi_yayinla',
        koleksiyon: 'sistem_bildirimleri',
        ...veri,
        veri,
      }),
    });

    const json = (await yanit.json().catch(() => null)) as Record<string, any> | null;
    if (!yanit.ok || json?.durum === 'hata' || json?.basarili === false) {
      return {
        basarili: false,
        mesaj: String(json?.mesaj || `Bildirim yayınlanamadı (HTTP ${yanit.status}).`),
        fcmGonderilen: 0,
        fcmBasarili: 0,
      };
    }

    const detay = (json?.veri && typeof json.veri === 'object' ? json.veri : json?.sonuc) || json;
    const fcmGonderilen = sayiOku(json?.fcm_gonderilen ?? detay?.fcm_gonderilen ?? 0);
    const fcmBasarili = sayiOku(json?.fcm_basarili ?? detay?.fcm_basarili ?? 0);
    const bildirimId = json?.id || json?.bildirim_id || detay?.id || detay?.bildirim_id;

    mariaDbYerelYenile('sistem_bildirimleri', false);

    if (form.tur === 'toplu_ihale') {
      patronBildirimiEkle(
        'toplu_ihale',
        `📢 Toplu İhale Yayını: ${baslik}`,
        mesaj,
        bildirimId ? String(bildirimId) : undefined,
        { hedefSekme: 'toplu_siparisler' }
      );
    }

    return {
      basarili: true,
      mesaj: String(json?.mesaj || 'Sistem bildirimi yayınlandı.'),
      bildirimId: bildirimId ? String(bildirimId) : undefined,
      fcmGonderilen,
      fcmBasarili,
    };
  } catch (hata: any) {
    return {
      basarili: false,
      mesaj: hata?.message || 'Sunucuya bağlanılamadı.',
      fcmGonderilen: 0,
      fcmBasarili: 0,
    };
  }
}

export async function sistemBildirimiPasiflestir(
  id: string,
  yeniAktif: 0 | 1
): Promise<boolean> {
  if (!id) return false;
  return belgeKaydet('sistem_bildirimleri', id, {
    aktif: yeniAktif,
    guncellenme_tarihi: new Date().toISOString(),
  });
}

export async function sistemBildirimiSil(id: string): Promise<boolean> {
  if (!id) return false;
  return belgeSil('sistem_bildirimleri', id);
}

export function useCanliSistemBildirimleri() {
  const [bildirimler, setBildirimler] = useState<SistemBildirimKaydi[]>([]);
  const [okumalar, setOkumalar] = useState<any[]>([]);
  const [mutfakSecenekleri, setMutfakSecenekleri] = useState<HedefSecenegi[]>([]);
  const [subeSecenekleri, setSubeSecenekleri] = useState<HedefSecenegi[]>([]);
  const [kuryeSecenekleri, setKuryeSecenekleri] = useState<HedefSecenegi[]>([]);
  const [musteriSecenekleri, setMusteriSecenekleri] = useState<HedefSecenegi[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [yenileniyor, setYenileniyor] = useState(false);

  useEffect(() => {
    const durdurBildirim = koleksiyonuCanliDinle<any>('sistem_bildirimleri', (veriler) => {
      const sirali = (veriler || [])
        .map(bildirimKaydiNormallestir)
        .filter((b) => b.id)
        .sort((a, b) => String(b.olusturma_tarihi || '').localeCompare(String(a.olusturma_tarihi || '')));
      setBildirimler(sirali);
      setYukleniyor(false);
    });

    const durdurOkuma = koleksiyonuCanliDinle<any>('sistem_bildirim_okumalari', (veriler) => {
      setOkumalar(veriler || []);
    });

    void Promise.allSettled([
      koleksiyonGetir<any>('mutfaklar'),
      koleksiyonGetir<any>('gel_al_subeleri'),
      koleksiyonGetir<any>('kullanicilar'),
    ]).then(([mutfakRes, subeRes, kullaniciRes]) => {
      if (mutfakRes.status === 'fulfilled') {
        setMutfakSecenekleri(
          (mutfakRes.value || [])
            .map((m) => ({
              id: String(m?.id || ''),
              ad: String(m?.mutfak_adi || m?.ad || m?.id || 'Mutfak'),
              altBilgi: m?.telefon ? String(m.telefon) : undefined,
            }))
            .filter((x) => x.id)
            .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
        );
      }

      if (subeRes.status === 'fulfilled') {
        setSubeSecenekleri(
          (subeRes.value || [])
            .map((s) => ({
              id: String(s?.id || ''),
              ad: String(s?.sube_adi || s?.ad || s?.id || 'Şube'),
              altBilgi: s?.ilce || s?.adres ? String(s.ilce || s.adres) : undefined,
            }))
            .filter((x) => x.id)
            .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
        );
      }

      if (kullaniciRes.status === 'fulfilled') {
        const tum = kullaniciRes.value || [];
        setKuryeSecenekleri(
          tum
            .filter((k) => k?.rol === 'kurye')
            .map((k) => ({
              id: String(k?.id || k?.kimlik || ''),
              ad: String(k?.ad_soyad || 'Kurye'),
              altBilgi: k?.telefon ? String(k.telefon) : undefined,
            }))
            .filter((x) => x.id)
            .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
        );
        setMusteriSecenekleri(
          tum
            .filter((k) => k?.rol === 'musteri')
            .map((k) => ({
              id: String(k?.id || k?.kimlik || ''),
              ad: String(k?.ad_soyad || 'Müşteri'),
              altBilgi: k?.telefon ? String(k.telefon) : undefined,
            }))
            .filter((x) => x.id)
            .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
        );
      }
    });

    return () => {
      durdurBildirim();
      durdurOkuma();
    };
  }, []);

  const okunmaSayilari = useMemo(() => {
    const harita = new Map<string, number>();
    for (const o of okumalar) {
      const bId = String(o?.bildirim_id || '').trim();
      if (!bId) continue;
      harita.set(bId, (harita.get(bId) || 0) + 1);
    }
    return harita;
  }, [okumalar]);

  const listeyiYenile = useCallback(async () => {
    setYenileniyor(true);
    try {
      const [yeniBildirimler, yeniOkumalar] = await Promise.all([
        koleksiyonGetir<any>('sistem_bildirimleri'),
        koleksiyonGetir<any>('sistem_bildirim_okumalari'),
      ]);
      const sirali = (yeniBildirimler || [])
        .map(bildirimKaydiNormallestir)
        .filter((b) => b.id)
        .sort((a, b) => String(b.olusturma_tarihi || '').localeCompare(String(a.olusturma_tarihi || '')));
      setBildirimler(sirali);
      setOkumalar(yeniOkumalar || []);
      mariaDbYerelYenile('sistem_bildirimleri', false);
    } finally {
      setYenileniyor(false);
    }
  }, []);

  return {
    bildirimler,
    okunmaSayilari,
    mutfakSecenekleri,
    subeSecenekleri,
    kuryeSecenekleri,
    musteriSecenekleri,
    yukleniyor,
    yenileniyor,
    listeyiYenile,
  };
}
