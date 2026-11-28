import React, { useState, useEffect } from 'react';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { gelAlSubeleriGetir } from '@/src/MalzemeCekmeceleri/gelAlSubeleriGetir';
import { subeStokServisi } from '@/src/MalzemeCekmeceleri/Sube/subeStokServisi';
import { subeSiparisServisi } from '@/src/MalzemeCekmeceleri/Sube/subeSiparisServisi';
import { GelAlSubesi } from '@/src/veritabani/VeriTipleri';
import { SubeOzetIstatistikleri } from './SubeOzetIstatistikleri';
import { SubeAltNavigasyon, SubeAltSekme } from './SubeAltNavigasyon';
import { SubeIcerikGorunumu } from './SubeIcerikGorunumu';
import { SubeYonetimModallari } from './SubeYonetimModallari';
import { subeMuduruMu } from '@/src/MalzemeCekmeceleri/Kimlik/kullaniciAnahtarYardimcisi';

export interface SubeYonlendirmeBilgisi {
  altSekme: SubeAltSekme;
  subeId?: string;
  metinIpucu?: string;
  anahtar: number;
}

interface SubeYonetimSekmesiProps {
  subeYonlendirme?: SubeYonlendirmeBilgisi | null;
}

export const SubeYonetimSekmesi: React.FC<SubeYonetimSekmesiProps> = ({ subeYonlendirme }) => {
  const { aktifKullanici } = kullaniciHafizasiKullan();
  const { subeler, subeEkle, subeGuncelle, subeSil } = gelAlSubeleriGetir();
  const { stoklar } = subeStokServisi();
  const { siparisler } = subeSiparisServisi();

  const subeAdminMi = subeMuduruMu(aktifKullanici?.rol) && Boolean(aktifKullanici?.sube_id);
  const goruntulenenSubeler = subeAdminMi ? subeler.filter(s => (s.id || s.kimlik) === aktifKullanici?.sube_id) : subeler;
  const varsayilanId = subeAdminMi
    ? (aktifKullanici?.sube_id || '')
    : (goruntulenenSubeler[0]?.id || goruntulenenSubeler[0]?.kimlik || '');

  const [seciliSubeId, setSeciliSubeId] = useState<string>(varsayilanId);
  const [altSekme, setAltSekme] = useState<SubeAltSekme>(
    subeYonlendirme?.altSekme || (subeAdminMi ? 'stoklar' : 'genel_bakis')
  );
  const [duzenleModalAcik, setDuzenleModalAcik] = useState(false);
  const [duzenlenenSube, setDuzenlenenSube] = useState<GelAlSubesi | null>(null);
  const [mudurModalSube, setMudurModalSube] = useState<GelAlSubesi | null>(null);
  const [silinecekSube, setSilinecekSube] = useState<GelAlSubesi | null>(null);
  const [siliniyorMu, setSiliniyorMu] = useState(false);

  useEffect(() => {
    if (subeAdminMi) return;
    if (goruntulenenSubeler.length === 0) {
      if (seciliSubeId !== '') setSeciliSubeId('');
      return;
    }
    const mevcutHalaVar = goruntulenenSubeler.some((s) => (s.id || s.kimlik) === seciliSubeId);
    if (!seciliSubeId || !mevcutHalaVar) {
      setSeciliSubeId(goruntulenenSubeler[0]?.id || goruntulenenSubeler[0]?.kimlik || '');
    }
  }, [goruntulenenSubeler, seciliSubeId, subeAdminMi]);

  useEffect(() => {
    if (!subeYonlendirme) return;
    setAltSekme(subeYonlendirme.altSekme);
    if (subeYonlendirme.subeId) {
      setSeciliSubeId(subeYonlendirme.subeId);
    } else if (subeYonlendirme.metinIpucu && goruntulenenSubeler.length > 0) {
      const ipucuKucuk = subeYonlendirme.metinIpucu.toLocaleLowerCase('tr-TR');
      const eslesen = goruntulenenSubeler.find((s) =>
        s.ad && ipucuKucuk.includes(s.ad.toLocaleLowerCase('tr-TR'))
      );
      if (eslesen) {
        setSeciliSubeId(eslesen.id || eslesen.kimlik || varsayilanId);
      }
    }
  }, [subeYonlendirme?.anahtar, goruntulenenSubeler.length]);

  const seciliSube = goruntulenenSubeler.find(s => (s.id || s.kimlik) === seciliSubeId) || goruntulenenSubeler[0];
  const aktifSubeId = seciliSube?.id || seciliSube?.kimlik || '';
  const gecerliSubeIdSet = new Set(goruntulenenSubeler.map(s => s.id || s.kimlik).filter(Boolean));
  const gecerliStoklar = stoklar.filter(s => gecerliSubeIdSet.has(s.sube_id));
  const gecerliSiparisler = siparisler.filter(s => gecerliSubeIdSet.has(s.sube_id));
  const teslimEdilenler = gecerliSiparisler.filter(s => s.durum === 'teslim_edildi');
  const gunlukCiro = teslimEdilenler.reduce((toplam, s) => toplam + s.toplam_tutar, 0);

  return (
    <div className="space-y-5">
      <SubeOzetIstatistikleri
        toplamSube={goruntulenenSubeler.length}
        acikSube={goruntulenenSubeler.filter(s => s.acik_mi !== false).length}
        canliYayinSube={goruntulenenSubeler.filter(s => s.canli_yayin_aktif_mi === true).length}
        kritikStokSayisi={gecerliStoklar.filter(s => s.stok_adedi <= (s.kritik_esik ?? 5)).length}
        gunlukCiro={gunlukCiro}
        gunlukTeslimat={teslimEdilenler.length}
      />
      <SubeAltNavigasyon
        aktifAltSekme={altSekme} onSekmeDegistir={setAltSekme} seciliSubeAdi={seciliSube?.ad || 'Şube'}
        onYeniSubeAc={() => { setDuzenlenenSube(null); setDuzenleModalAcik(true); }}
      />
      <SubeIcerikGorunumu
        altSekme={altSekme} subeler={goruntulenenSubeler} seciliSubeId={aktifSubeId} seciliSubeAdi={seciliSube?.ad || 'Şube'}
        siparisler={gecerliSiparisler} onSubeSec={id => { setSeciliSubeId(id); setAltSekme('stoklar'); }}
        onDurumDegistir={s => subeGuncelle(s.id || s.kimlik || '', { acik_mi: !(s.acik_mi !== false) })}
        onSaatVeDurumKaydet={(s, veri) => subeGuncelle(s.id || s.kimlik || '', veri)}
        onYayinDegistir={s => subeGuncelle(s.id || s.kimlik || '', { canli_yayin_aktif_mi: !(s.canli_yayin_aktif_mi === true) })}
        onDuzenle={s => { setDuzenlenenSube(s); setDuzenleModalAcik(true); }}
        onMudurAta={s => setMudurModalSube(s)}
        onSil={s => setSilinecekSube(s)}
      />
      <SubeYonetimModallari
        subeler={goruntulenenSubeler}
        duzenleModalAcik={duzenleModalAcik} duzenlenenSube={duzenlenenSube} onDuzenleKapat={() => setDuzenleModalAcik(false)}
        onKaydet={async (v) => { if (duzenlenenSube) await subeGuncelle(duzenlenenSube.id || duzenlenenSube.kimlik || '', v); else await subeEkle(v as any); setDuzenleModalAcik(false); }}
        mudurModalSube={mudurModalSube} onMudurKapat={() => setMudurModalSube(null)}
        onMudurAtandi={(subeId, ad, tel) => { subeGuncelle(subeId, { yetkili_adi: ad, yetkili_telefon: tel }); }}
        onMudurKaldirildi={(subeId) => { subeGuncelle(subeId, { yetkili_adi: '', yetkili_telefon: '' }); }}
        silinecekSube={silinecekSube}
        siliniyorMu={siliniyorMu}
        onSilKapat={() => { if (!siliniyorMu) setSilinecekSube(null); }}
        onSilOnayla={async () => {
          if (!silinecekSube) return;
          setSiliniyorMu(true);
          try {
            await subeSil(silinecekSube.id || silinecekSube.kimlik || '');
            setSilinecekSube(null);
          } finally {
            setSiliniyorMu(false);
          }
        }}
      />
    </div>
  );
};
