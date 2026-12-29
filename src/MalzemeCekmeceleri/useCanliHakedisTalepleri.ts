import { useState, useEffect } from 'react';
import { HakedisCekimTalebi } from '@/src/veritabani/GercekVeriYardimcisi';
import {
  koleksiyonuCanliDinle,
  belgeKaydet,
  belgeSil
} from '@/src/veritabani/VeritabaniServisi';
import { patronBildirimiEkle, patronZilSesiCal, masaustuBildirimGonder } from './PatronBildirimServisi';
import {
  alarmKimliginiKaydet,
  alarmKimlikleriniTopluKaydet,
} from './Bildirim/kaliciBildirimHafizasi';
import { hakedistenFaturaKes } from './Finans/otomatikFaturaUretici';
import {
  kuryeBakiyesiniOdemeSonrasiDus,
  talepOdemeHareketiKaydet,
} from './Finans/hakedisDefteriServisi';
import { hukukiDelilDamgalaVeKaydet } from './HukukVeSozlesmeler/hukukiDelilServisi';
import { hakedisDekontEpostasiGonder } from './Eposta/epostaServisi';
import { turkiyeTarihSaatBicimlendir } from './Yardimcilar/turkiyeTarihYardimcisi';

let ornekTaleplerTemizlendi = false;
let ilkHakedisYuklendi = false;

export function useCanliHakedisTalepleri() {
  const [talepler, setTalepler] = useState<HakedisCekimTalebi[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let aktif = true;
    const abonelikDurdur = koleksiyonuCanliDinle<HakedisCekimTalebi>(
      'hakedis_talepleri',
      (guncel) => {
        if (!aktif) return;
        if (!ornekTaleplerTemizlendi && guncel?.some(t => t.id === 'hak-1' || t.id === 'hak-2')) {
          ornekTaleplerTemizlendi = true;
          belgeSil('hakedis_talepleri', 'hak-1').catch(() => {});
          belgeSil('hakedis_talepleri', 'hak-2').catch(() => {});
        }
        const gecerliler = (guncel || []).filter(t => t.id !== 'hak-1' && t.id !== 'hak-2');

        if (!ilkHakedisYuklendi) {
          alarmKimlikleriniTopluKaydet(gecerliler.filter((t) => t?.id).map((t) => `hakedis:${t.id}`));
          ilkHakedisYuklendi = true;
        } else {
          gecerliler.forEach((t) => {
            if (t?.id && alarmKimliginiKaydet(`hakedis:${t.id}`)) {
              if (t.durum === 'beklemede' || !t.durum) {
                const baslik = '💰 Yeni Hakediş Çekim Talebi!';
                const detay = `${t.mutfak_adi || t.kurye_adi || 'Mutfak'} — ₺${Number(t.tutar || 0).toFixed(2)}`;
                patronZilSesiCal(baslik, detay);
                masaustuBildirimGonder(baslik, detay, `hakedis-${t.id}`);
              }
            }
          });
        }

        setTalepler(gecerliler);
        setYukleniyor(false);
      },
      () => {
        if (aktif) setYukleniyor(false);
      }
    );

    return () => { aktif = false; abonelikDurdur(); };
  }, []);

  const talepDurumGuncelle = async (
    talepId: string,
    yeniDurum: 'odendi' | 'reddedildi' | 'beklemede',
    not?: string,
    otomatikPusulaKes = true
  ): Promise<boolean> => {
    const guncel = talepler.find(t => t.id === talepId);
    if (!guncel) return false;

    const oncekiListe = talepler;
    const paket: HakedisCekimTalebi = {
      ...guncel,
      durum: yeniDurum,
      odeme_tarihi: yeniDurum === 'odendi' ? turkiyeTarihSaatBicimlendir(new Date()) : guncel.odeme_tarihi,
      dekont_notu: yeniDurum === 'odendi' ? (not || guncel.dekont_notu) : guncel.dekont_notu,
      red_gerekcesi: yeniDurum === 'reddedildi' ? not : undefined
    };

    try {
      const kaydedildi = await belgeKaydet('hakedis_talepleri', talepId, paket);
      if (!kaydedildi) {
        setTalepler(oncekiListe);
        return false;
      }

      if (yeniDurum === 'odendi' && otomatikPusulaKes) {
        const fatura = await hakedistenFaturaKes(paket);
        paket.otomatik_fatura_id = fatura.id;
        await belgeKaydet('hakedis_talepleri', talepId, { otomatik_fatura_id: fatura.id });
      }

      setTalepler(onceki => onceki.map(t => t.id === talepId ? paket : t));

      if (yeniDurum === 'odendi') {
        talepOdemeHareketiKaydet(paket).catch(() => {});
        await kuryeBakiyesiniOdemeSonrasiDus(paket).catch(() => false);
      }
      if (yeniDurum === 'odendi' || yeniDurum === 'reddedildi') {
        void hukukiDelilDamgalaVeKaydet({
          islemTuru: 'hakedis',
          sozlesmeTuru: 'tedarikci_hakedis_mutabakati',
          sozlesmeVersiyonu: '1.0.0',
          ilgiliKayitId: talepId,
          onaylandiMi: yeniDurum === 'odendi',
          ekDetay: {
            aksiyon: yeniDurum,
            tutar: guncel.tutar,
            aliciAdi: guncel.mutfak_adi || guncel.kurye_adi || guncel.hesap_sahibi || '',
            iban: guncel.iban || '',
            not: not || '',
          },
        });
        void hakedisDekontEpostasiGonder({
          aliciEposta: (guncel as any).eposta || undefined,
          hedefId: guncel.kurye_id || guncel.mutfak_id || undefined,
          telefon: (guncel as any).telefon || (guncel as any).kurye_telefon || undefined,
          aliciAdi: guncel.mutfak_adi || guncel.kurye_adi || guncel.hesap_sahibi || 'İş Ortağımız',
          rolEtiketi: guncel.kurye_id ? 'Kurye' : 'Mutfak',
          tutar: Number(guncel.tutar || 0),
          iban: guncel.iban,
          bankaAdi: guncel.banka_adi,
          dekontNotu: not || '',
          durum: yeniDurum,
        });
      }
      return true;
    } catch (err) {
      setTalepler(oncekiListe);
      console.warn('Hakediş durum güncelleme hatası:', err);
      return false;
    }
  };

  const topluTalepOde = async (
    seciliIdler: string[],
    partiNo: string,
    dekontNotu: string,
    otomatikPusulaKes = true
  ): Promise<number> => {
    const tarihMetni = turkiyeTarihSaatBicimlendir(new Date());
    let islenenSayi = 0;

    for (const id of seciliIdler) {
      const hedef = talepler.find(t => t.id === id && t.durum === 'beklemede');
      if (!hedef) continue;

      const paket: HakedisCekimTalebi = {
        ...hedef,
        durum: 'odendi',
        odeme_tarihi: tarihMetni,
        toplu_parti_no: partiNo,
        dekont_notu: dekontNotu || `Toplu Banka Ödemesi (${partiNo})`
      };

      if (otomatikPusulaKes) {
        const fatura = await hakedistenFaturaKes(paket, partiNo);
        paket.otomatik_fatura_id = fatura.id;
      }

      await belgeKaydet('hakedis_talepleri', id, paket);
      talepOdemeHareketiKaydet(paket).catch(() => {});
      await kuryeBakiyesiniOdemeSonrasiDus(paket).catch(() => false);
      void hukukiDelilDamgalaVeKaydet({
        islemTuru: 'hakedis',
        sozlesmeTuru: 'tedarikci_hakedis_mutabakati',
        sozlesmeVersiyonu: '1.0.0',
        ilgiliKayitId: id,
        onaylandiMi: true,
        ekDetay: {
          aksiyon: 'toplu_odeme',
          partiNo,
          tutar: hedef.tutar,
          aliciAdi: hedef.mutfak_adi || hedef.kurye_adi || hedef.hesap_sahibi || '',
          iban: hedef.iban || '',
          not: dekontNotu || '',
        },
      });
      void hakedisDekontEpostasiGonder({
        aliciEposta: (hedef as any).eposta || undefined,
        hedefId: hedef.kurye_id || hedef.mutfak_id || undefined,
        telefon: (hedef as any).telefon || (hedef as any).kurye_telefon || undefined,
        aliciAdi: hedef.mutfak_adi || hedef.kurye_adi || hedef.hesap_sahibi || 'İş Ortağımız',
        rolEtiketi: hedef.kurye_id ? 'Kurye' : 'Mutfak',
        tutar: Number(hedef.tutar || 0),
        iban: hedef.iban,
        bankaAdi: hedef.banka_adi,
        dekontNotu: dekontNotu || '',
        partiNo,
        durum: 'odendi',
      });
      setTalepler(onceki => onceki.map(t => t.id === id ? paket : t));
      islenenSayi++;
    }
    return islenenSayi;
  };

  const yeniTalepOlustur = async (yeni: HakedisCekimTalebi): Promise<boolean> => {
    setTalepler(onceki => [yeni, ...onceki]);
    try {
      await belgeKaydet('hakedis_talepleri', yeni.id, yeni);
      patronBildirimiEkle(
        'hakedis_talebi',
        'Yeni Hakediş Çekim Talebi 💰',
        `${yeni.mutfak_adi || yeni.kurye_adi || 'Mutfak / Kurye'} tarafından ${yeni.tutar} ₺ çekim talebi iletildi.`,
        yeni.id
      );
      return true;
    } catch (err) {
      console.warn('Yeni hakediş talebi kaydetme hatası:', err);
      return false;
    }
  };

  return { talepler, yukleniyor, talepDurumGuncelle, topluTalepOde, yeniTalepOlustur };
}
