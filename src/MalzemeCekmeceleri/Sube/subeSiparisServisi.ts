import { useState, useEffect, useRef } from 'react';
import { SubeSiparisi } from '@/src/veritabani/VeriTipleri';
import {
  canliVeritabaniAktifMi,
  belgeKaydet,
  koleksiyonuCanliDinle,
  mariaDbSiparisOlusturAtomik,
} from '@/src/veritabani/VeritabaniServisi';
import { patronZilSesiCal, patronBildirimiEkle } from '@/src/MalzemeCekmeceleri/PatronBildirimServisi';
import { siparistenOtomatikBelgeKes } from '@/src/MalzemeCekmeceleri/Finans/otomatikFaturaUretici';
import {
  siparisiTamamlananlaraArsivle,
  siparisTamamlandiMi,
  tamamlananListedenEskileriTemizle,
} from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/siparisArsivServisi';
import { mariaDbSorgula, mariaDbSubeStokIslem } from '@/src/veritabani/MariaDbServisi';

function subeSiparisleriBirlestir(aktifListe: SubeSiparisi[], tamamlananListe: any[]): SubeSiparisi[] {
  const harita = new Map<string, SubeSiparisi & { _kaynakKoleksiyonlar?: string[] }>();

  for (const s of aktifListe || []) {
    if (!s?.id) continue;
    harita.set(s.id, { ...s, _kaynakKoleksiyonlar: ['sube_siparisleri'] });
  }

  for (const s of tamamlananListe || []) {
    const subeAitMi = s?.kaynak_koleksiyon === 'sube_siparisleri' || (Boolean(s?.sube_id) && !s?.mutfak_id);
    if (!subeAitMi || !s?.id) continue;
    const mevcut = harita.get(s.id);
    const kaynaklar = mevcut?._kaynakKoleksiyonlar
      ? Array.from(new Set([...mevcut._kaynakKoleksiyonlar, 'tamamlanan_siparisler']))
      : ['tamamlanan_siparisler'];
    harita.set(s.id, { ...(mevcut || {}), ...s, _kaynakKoleksiyonlar: kaynaklar });
  }

  return Array.from(harita.values()).sort((a, b) =>
    String(b.olusturma_tarihi || '').localeCompare(String(a.olusturma_tarihi || ''))
  );
}

export function subeSiparisServisi(seciliSubeId?: string) {
  const [siparisler, setSiparisler] = useState<SubeSiparisi[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [islemHatasi, setIslemHatasi] = useState<string | null>(null);
  const aktifSiparisIdSetRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let iptal = false;
    let aktifler: SubeSiparisi[] = [];
    let tamamlananlar: any[] = [];
    let durdur1 = () => {};
    let durdur2 = () => {};

    const yayinla = () => {
      if (iptal) return;
      setSiparisler(subeSiparisleriBirlestir(aktifler, tamamlananlar));
      setYukleniyor(false);
    };

    if (canliVeritabaniAktifMi()) {
      durdur1 = koleksiyonuCanliDinle<SubeSiparisi>(
        'sube_siparisleri',
        (guncel) => {
          aktifler = Array.isArray(guncel) ? guncel : [];
          aktifSiparisIdSetRef.current = new Set(aktifler.map((s) => String(s.id)));
          yayinla();
          void tamamlananListedenEskileriTemizle('sube_siparisleri', aktifler, 180);
        },
        () => {
          if (!iptal) setYukleniyor(false);
        }
      );

      durdur2 = koleksiyonuCanliDinle<any>(
        'tamamlanan_siparisler',
        (guncel) => {
          tamamlananlar = Array.isArray(guncel) ? guncel : [];
          yayinla();
        },
        () => {}
      );
    } else {
      setSiparisler([]);
      setYukleniyor(false);
    }

    return () => {
      iptal = true;
      durdur1();
      durdur2();
    };
  }, []);

  const durumGuncelle = async (siparisId: string, durum: SubeSiparisi['durum']) => {
    const hedef = siparisler.find((s) => s.id === siparisId) as (SubeSiparisi & {
      _kaynakKoleksiyonlar?: string[];
      stok_dusuldu_mu?: boolean;
    }) | undefined;
    const onceki = siparisler;
    const guncelZaman = new Date().toISOString();

    setIslemHatasi(null);
    setSiparisler((prev) => prev.map((s) => (s.id === siparisId ? { ...s, durum } : s)));

    if (!canliVeritabaniAktifMi()) return;

    const tamamlandi = durum === 'teslim_edildi' || durum === 'iptal';
    if (tamamlandi) {
      const arsiv = await siparisiTamamlananlaraArsivle({
        id: siparisId,
        kaynakKoleksiyon: 'sube_siparisleri',
        tamVeri: hedef as Record<string, any> | undefined,
        guncellemeAlani: {
          durum,
          asama: durum,
          guncellenme_tarihi: guncelZaman,
        },
      });
      if (!arsiv.arsivlendi) {
        setSiparisler(onceki);
        setIslemHatasi(`#${siparisId} MariaDB arşivine yazılamadı. İşlem geri alındı.`);
        return;
      }

      if (durum === 'iptal' && hedef?.stok_dusuldu_mu && Array.isArray(hedef.urunler)) {
        const kalemler = hedef.urunler
          .map((u: any) => ({
            urunId: String(u.urunId || u.urun_id || ''),
            adet: Number(u.adet || 0),
          }))
          .filter((k) => k.urunId && k.adet > 0);
        if (kalemler.length > 0) {
          await mariaDbSubeStokIslem('sube_stok_iade', kalemler).catch(() => {});
        }
      }
    }

    // Aktif siparis belgesi varsa hemen silme (Vitrin puanlama/durum ekrani icin), yalnizca guncelle
    const aktifMi =
      aktifSiparisIdSetRef.current.has(siparisId) ||
      !hedef?._kaynakKoleksiyonlar ||
      hedef._kaynakKoleksiyonlar.includes('sube_siparisleri');

    if (aktifMi) {
      await belgeKaydet('sube_siparisleri', siparisId, {
        durum,
        asama: durum,
        guncellenme_tarihi: guncelZaman,
      });
    }

    if (durum === 'teslim_edildi' && hedef) {
      siparistenOtomatikBelgeKes({ ...hedef, durum: 'teslim_edildi' }).catch(() => {});
    }
  };

  const siparisEkle = async (
    yeni: Partial<SubeSiparisi> &
      Pick<SubeSiparisi, 'sube_id' | 'sube_adi' | 'musteri_adi' | 'musteri_telefon' | 'toplam_tutar'>
  ) => {
    const id = `subesip-${Date.now()}`;
    const kod = `SB-${Math.floor(1000 + Math.random() * 9000)}`;
    const pin = String(Math.floor(1000 + Math.random() * 9000));

    const kalemler = (yeni.urunler || [])
      .map((u: any) => ({
        urunId: String(u.urunId || u.urun_id || ''),
        adet: Number(u.adet || 0),
      }))
      .filter((k) => k.urunId && k.adet > 0);

    let stokDusuldu = false;
    if (kalemler.length > 0) {
      const eslesenStoklar = await mariaDbSorgula<any>({
        koleksiyon: 'sube_stoklari',
        belge_idleri: kalemler.map((k) => k.urunId),
        maks: 50,
      }).catch(() => []);

      if (eslesenStoklar.length > 0) {
        const eslesenSet = new Set(eslesenStoklar.map((s: any) => String(s.id)));
        const gercekKalemler = kalemler.filter((k) => eslesenSet.has(k.urunId));
        if (gercekKalemler.length > 0) {
          const dusum = await mariaDbSubeStokIslem('sube_stok_dus', gercekKalemler);
          if (!dusum.basarili) {
            setIslemHatasi(dusum.mesaj || 'Şube stoğu yetersiz.');
            return;
          }
          stokDusuldu = true;
        }
      }
    }

    const veri: SubeSiparisi & { stok_dusuldu_mu?: boolean } = {
      id,
      siparis_kodu: kod,
      siparis_no: kod,
      sube_id: yeni.sube_id,
      sube_adi: yeni.sube_adi,
      musteri_adi: yeni.musteri_adi,
      musteri_telefon: yeni.musteri_telefon,
      durum: yeni.durum || 'hazirlaniyor',
      toplam_tutar: yeni.toplam_tutar,
      odeme_yontemi: yeni.odeme_yontemi || 'kapida_nakit',
      pin_kodu: yeni.pin_kodu || pin,
      tahmini_hazirlanma_dakika: yeni.tahmini_hazirlanma_dakika || 15,
      olusturma_tarihi: new Date().toISOString(),
      urunler: yeni.urunler || [],
      ...(stokDusuldu ? { stok_dusuldu_mu: true } : {}),
    };

    setSiparisler((prev) => [veri, ...prev]);
    if (canliVeritabaniAktifMi()) {
      const atomikSonuc = await mariaDbSiparisOlusturAtomik({
        koleksiyon: 'sube_siparisleri',
        belge_id: id,
        siparis: veri,
      });
      if (!atomikSonuc.basarili) {
        await belgeKaydet('sube_siparisleri', id, veri);
      }
    }

    patronZilSesiCal();
    patronBildirimiEkle(
      'yeni_siparis',
      `🛍️ Yeni Şube Siparişi: #${kod}`,
      `${veri.sube_adi} için ${veri.toplam_tutar} ₺ sipariş alındı.`,
      id,
      { hedefSekme: 'sube_siparisleri', subeId: veri.sube_id }
    );
  };

  const filtrelenmis = seciliSubeId
    ? siparisler.filter((s) => s.sube_id === seciliSubeId)
    : siparisler;

  const arsivlenebilirAktifSayisi = filtrelenmis.filter((s: any) => {
    const kaynak = s._kaynakKoleksiyonlar as string[] | undefined;
    return siparisTamamlandiMi(s) && (!kaynak || kaynak.includes('sube_siparisleri'));
  }).length;

  return {
    siparisler: filtrelenmis,
    yukleniyor,
    islemHatasi,
    arsivlenebilirAktifSayisi,
    durumGuncelle,
    siparisEkle,
  };
}
