import { useState, useEffect } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import {
  koleksiyonGetirDetayli,
  koleksiyonuCanliDinle,
  belgeKaydet
} from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { HakedisCekimTalebi } from '@/src/veritabani/GercekVeriYardimcisi';
import { hakedistenFaturaKes } from './otomatikFaturaUretici';
import { talepOdemeHareketiKaydet } from './hakedisDefteriServisi';
import { hukukiDelilDamgalaVeKaydet } from '../HukukVeSozlesmeler/hukukiDelilServisi';

export interface TedarikciHakedisi {
  id: string;
  sube_id?: string;
  sube_adi?: string;
  tedarikci_id?: string;
  tedarikci_adi?: string;
  yemek_id?: string;
  yemek_adi?: string;
  adet?: number;
  birim_alis_fiyati?: number;
  toplam_tutar?: number;
  tutar?: number;
  durum: 'beklemede' | 'onaylandi' | 'odendi' | 'reddedildi';
  iban?: string;
  banka_adi?: string;
  hesap_sahibi?: string;
  tckn_vkn?: string;
  aciklama?: string;
  gonderen_mudur_adi?: string;
  gonderen_mudur_telefon?: string;
  talep_tarihi?: string;
  olusturma_tarihi?: string;
  onay_tarihi?: string;
  odeme_tarihi?: string;
  dekont_notu?: string;
  red_gerekcesi?: string;
  otomatik_fatura_id?: string;
}

function hakedisTutariniAl(h: TedarikciHakedisi): number {
  return Number(h.toplam_tutar ?? h.tutar ?? 0);
}

export function useCanliTedarikciHakedisleri() {
  const [kayitlar, setKayitlar] = useState<TedarikciHakedisi[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [yetkiHatasi, setYetkiHatasi] = useState(false);

  useEffect(() => {
    let iptal = false;
    let durdur = () => {};

    async function baslat() {
      if (!canliFirebaseAktifMi()) {
        setYukleniyor(false);
        return;
      }

      const sonuc = await koleksiyonGetirDetayli<TedarikciHakedisi>('tedarikci_hakedisleri');
      if (iptal) return;

      if (sonuc.yetkiHatasi) {
        setYetkiHatasi(true);
        setKayitlar([]);
        setYukleniyor(false);
        return;
      }

      setYetkiHatasi(false);
      setKayitlar(sonuc.veriler || []);
      setYukleniyor(false);

      durdur = koleksiyonuCanliDinle<TedarikciHakedisi>(
        'tedarikci_hakedisleri',
        (guncel) => {
          if (!iptal) {
            setYetkiHatasi(false);
            setKayitlar(guncel || []);
          }
        },
        (yetkiYok) => {
          if (!iptal && yetkiYok) setYetkiHatasi(true);
        }
      );
    }

    baslat();
    return () => {
      iptal = true;
      durdur();
    };
  }, []);

  const durumGuncelle = async (
    hakedisId: string,
    yeniDurum: 'onaylandi' | 'odendi' | 'reddedildi',
    not?: string
  ): Promise<boolean> => {
    const hedef = kayitlar.find((k) => k.id === hakedisId);
    if (!hedef || !canliFirebaseAktifMi()) return false;

    const simdi = new Date().toLocaleString('tr-TR');
    const guncel: Partial<TedarikciHakedisi> = {
      durum: yeniDurum,
      ...(yeniDurum === 'onaylandi' ? { onay_tarihi: simdi } : {}),
      ...(yeniDurum === 'odendi' ? { odeme_tarihi: simdi, dekont_notu: not || hedef.dekont_notu || 'Patron onayı ile ödendi' } : {}),
      ...(yeniDurum === 'reddedildi' ? { red_gerekcesi: not || 'Yönetici tarafından reddedildi' } : {})
    };

    const kaydedildi = await belgeKaydet('tedarikci_hakedisleri', hakedisId, guncel);
    if (!kaydedildi) {
      setYetkiHatasi(true);
      return false;
    }

    const guncelKayit: TedarikciHakedisi = { ...hedef, ...guncel };
    setKayitlar((prev) => prev.map((k) => (k.id === hakedisId ? guncelKayit : k)));

    if (yeniDurum === 'odendi') {
      const talepFormati: HakedisCekimTalebi = {
        id: hakedisId,
        mutfak_id: hedef.tedarikci_id || hakedisId,
        mutfak_adi: hedef.tedarikci_adi || 'Tedarikçi Mutfak',
        tutar: hakedisTutariniAl(hedef),
        iban: hedef.iban || '',
        banka_adi: hedef.banka_adi || '',
        hesap_sahibi: hedef.hesap_sahibi || hedef.tedarikci_adi || 'Tedarikçi',
        tckn_vkn: hedef.tckn_vkn || '',
        durum: 'odendi',
        talep_tarihi: hedef.talep_tarihi || hedef.olusturma_tarihi || simdi,
        odeme_tarihi: simdi,
        dekont_notu: guncel.dekont_notu
      };

      const fatura = await hakedistenFaturaKes(talepFormati).catch(() => null);
      if (fatura?.id) {
        await belgeKaydet('tedarikci_hakedisleri', hakedisId, { otomatik_fatura_id: fatura.id });
      }
      talepOdemeHareketiKaydet(talepFormati).catch(() => {});
    }

    if (yeniDurum === 'odendi' || yeniDurum === 'reddedildi') {
      void hukukiDelilDamgalaVeKaydet({
        islemTuru: 'hakedis',
        sozlesmeTuru: 'tedarikci_hakedis_mutabakati',
        sozlesmeVersiyonu: '1.0.0',
        ilgiliKayitId: hakedisId,
        onaylandiMi: yeniDurum === 'odendi',
        ekDetay: {
          aksiyon: yeniDurum,
          tutar: hakedisTutariniAl(hedef),
          aliciAdi: hedef.tedarikci_adi || hedef.hesap_sahibi || '',
          subeAdi: hedef.sube_adi || '',
          iban: hedef.iban || '',
          not: not || ''
        }
      });
    }

    return true;
  };

  return {
    kayitlar,
    yukleniyor,
    yetkiHatasi,
    onayla: (id: string, not?: string) => durumGuncelle(id, 'onaylandi', not),
    ode: (id: string, not?: string) => durumGuncelle(id, 'odendi', not),
    reddet: (id: string, gerekce: string) => durumGuncelle(id, 'reddedildi', gerekce)
  };
}
