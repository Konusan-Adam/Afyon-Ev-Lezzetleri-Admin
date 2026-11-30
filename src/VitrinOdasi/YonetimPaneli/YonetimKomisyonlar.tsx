import React, { useState } from 'react';
import { useKomisyonYonetimi } from '@/src/MalzemeCekmeceleri/useKomisyonYonetimi';
import { mutfaklariGetir } from '@/src/MalzemeCekmeceleri/Mutfak/mutfaklariGetir';
import { KomisyonAyarTipi, MutfakTipi } from '@/src/veritabani/VeriTipleri';
import { belgeKaydet, belgeSil } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { hukukiDelilDamgalaVeKaydet } from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/hukukiDelilServisi';
import { GenelKomisyonKarti } from './KomisyonBilesenleri/GenelKomisyonKarti';
import { KomisyonKuralFormu } from './KomisyonBilesenleri/KomisyonKuralFormu';
import { MutfakKomisyonTablosu } from './KomisyonBilesenleri/MutfakKomisyonTablosu';
import type { MutfakKomisyonSatiri } from './KomisyonBilesenleri/MutfakKomisyonYardimcisi';

export const YonetimKomisyonlar: React.FC = () => {
  const { ayarlar } = useKomisyonYonetimi();
  const { mutfaklar } = mutfaklariGetir();
  const [duzenlenenAyar, setDuzenlenenAyar] = useState<Partial<KomisyonAyarTipi> | null>(null);

  const genelAyar = ayarlar.find((a) => a.tip === 'genel' && a.aktif_mi) || ayarlar.find((a) => a.tip === 'genel');

  const kaydet = async () => {
    if (!duzenlenenAyar) return;
    if (duzenlenenAyar.tip === 'mutfak' && !duzenlenenAyar.hedefId) return;

    const girisUcreti = Math.max(0, Number(duzenlenenAyar.girisUcreti || 0));
    const girisDurumu =
      girisUcreti <= 0 ? 'muaf' : duzenlenenAyar.girisUcretiDurumu || 'hakedisten_kesilecek';
    const mevcutMutfakKurali =
      duzenlenenAyar.tip === 'mutfak'
        ? ayarlar.find((a) => a.tip === 'mutfak' && a.hedefId === duzenlenenAyar.hedefId)
        : undefined;
    const ayarId =
      duzenlenenAyar.id ||
      mevcutMutfakKurali?.id ||
      (duzenlenenAyar.tip === 'mutfak' ? `kom_mutfak_${duzenlenenAyar.hedefId}` : genelAyar?.id || 'genel_komisyon');

    const secilenMutfak = mutfaklar.find((x) => x.id === duzenlenenAyar.hedefId);
    const hedefAdi =
      duzenlenenAyar.tip === 'mutfak'
        ? secilenMutfak?.ad || secilenMutfak?.mutfak_adi || duzenlenenAyar.hedefAdi || ''
        : '';

    const kayitVerisi: KomisyonAyarTipi = {
      id: ayarId,
      tip: duzenlenenAyar.tip || 'genel',
      hedefId: duzenlenenAyar.tip === 'mutfak' ? duzenlenenAyar.hedefId : '',
      hedefAdi,
      oran: Math.max(0, Number(duzenlenenAyar.oran ?? 0)),
      platformSabitUcret: Math.max(0, Number(duzenlenenAyar.platformSabitUcret ?? 0)),
      girisUcreti,
      girisUcretiDurumu: girisDurumu,
      aktif_mi: duzenlenenAyar.aktif_mi !== false,
      guncellenme_tarihi: new Date().toISOString(),
    };

    await belgeKaydet('komisyon_ayarlari', ayarId, kayitVerisi);
    if (kayitVerisi.tip === 'mutfak' && kayitVerisi.hedefId) {
      await belgeKaydet('mutfaklar', kayitVerisi.hedefId, {
        komisyon_orani: kayitVerisi.oran,
        giris_ucreti: girisUcreti,
        giris_ucreti_durumu: girisDurumu,
      });
    }

    void hukukiDelilDamgalaVeKaydet({
      islemTuru: 'ozel_onay',
      sozlesmeTuru: 'finansal_ayar_degisikligi',
      sozlesmeVersiyonu: '1.0.0',
      ilgiliKayitId: ayarId,
      onaylandiMi: true,
      ekDetay: {
        ayarGrubu: 'komisyon_ayarlari',
        aksiyon: duzenlenenAyar.id ? 'guncelleme' : 'ekleme',
        tip: kayitVerisi.tip,
        oran: kayitVerisi.oran,
        platformSabitUcret: kayitVerisi.platformSabitUcret,
        girisUcreti,
        girisUcretiDurumu: girisDurumu,
        hedefId: kayitVerisi.hedefId || null,
      },
    });
    setDuzenlenenAyar(null);
  };

  const kuralSil = async (ayar: KomisyonAyarTipi) => {
    await belgeSil('komisyon_ayarlari', ayar.id);
    if (ayar.tip === 'mutfak' && ayar.hedefId) {
      await belgeKaydet('mutfaklar', ayar.hedefId, {
        komisyon_orani: null,
        giris_ucreti: null,
        giris_ucreti_durumu: null,
      });
    }
    void hukukiDelilDamgalaVeKaydet({
      islemTuru: 'ozel_onay',
      sozlesmeTuru: 'finansal_ayar_degisikligi',
      sozlesmeVersiyonu: '1.0.0',
      ilgiliKayitId: ayar.id,
      onaylandiMi: true,
      ekDetay: { ayarGrubu: 'komisyon_ayarlari', aksiyon: 'silme' },
    });
  };

  const odendiYap = async (satir: MutfakKomisyonSatiri) => {
    if (satir.ozelKural) {
      await belgeKaydet('komisyon_ayarlari', satir.ozelKural.id, {
        girisUcretiDurumu: 'odendi',
        guncellenme_tarihi: new Date().toISOString(),
      });
    } else {
      const ayarId = `kom_mutfak_${satir.mutfak.id}`;
      await belgeKaydet('komisyon_ayarlari', ayarId, {
        id: ayarId,
        tip: 'mutfak',
        hedefId: satir.mutfak.id,
        hedefAdi: satir.ad,
        oran: satir.oran,
        platformSabitUcret: satir.sabitBedel,
        girisUcreti: satir.girisUcreti,
        girisUcretiDurumu: 'odendi',
        aktif_mi: true,
        guncellenme_tarihi: new Date().toISOString(),
      });
    }
    await belgeKaydet('mutfaklar', satir.mutfak.id, { giris_ucreti_durumu: 'odendi' });
  };

  const mutfakDuzenleAc = (mutfak: MutfakTipi, mevcut?: KomisyonAyarTipi) => {
    setDuzenlenenAyar(
      mevcut || {
        tip: 'mutfak',
        hedefId: mutfak.id,
        hedefAdi: mutfak.ad || mutfak.mutfak_adi,
        oran: mutfak.komisyon_orani ?? genelAyar?.oran ?? 10,
        platformSabitUcret: genelAyar?.platformSabitUcret ?? 0,
        girisUcreti: mutfak.giris_ucreti ?? genelAyar?.girisUcreti ?? 0,
        girisUcretiDurumu: mutfak.giris_ucreti_durumu || genelAyar?.girisUcretiDurumu || 'hakedisten_kesilecek',
        aktif_mi: true,
      }
    );
  };

  return (
    <div className="space-y-5">
      <GenelKomisyonKarti
        genelAyar={genelAyar}
        onDuzenle={() =>
          setDuzenlenenAyar(
            genelAyar || {
              tip: 'genel',
              oran: 10,
              platformSabitUcret: 0,
              girisUcreti: 0,
              girisUcretiDurumu: 'muaf',
              aktif_mi: true,
            }
          )
        }
      />

      {duzenlenenAyar && (
        <KomisyonKuralFormu
          ayar={duzenlenenAyar}
          mutfaklar={mutfaklar}
          onDegistir={setDuzenlenenAyar}
          onKaydet={kaydet}
          onIptal={() => setDuzenlenenAyar(null)}
        />
      )}

      <MutfakKomisyonTablosu
        mutfaklar={mutfaklar}
        ayarlar={ayarlar}
        genelAyar={genelAyar}
        onMutfakDuzenle={mutfakDuzenleAc}
        onKuralSil={kuralSil}
        onOdendiYap={odendiYap}
        onYeniKuralAc={() =>
          setDuzenlenenAyar({
            tip: 'mutfak',
            hedefId: '',
            oran: genelAyar?.oran ?? 10,
            platformSabitUcret: genelAyar?.platformSabitUcret ?? 0,
            girisUcreti: genelAyar?.girisUcreti ?? 0,
            girisUcretiDurumu: 'hakedisten_kesilecek',
            aktif_mi: true,
          })
        }
      />
    </div>
  );
};
