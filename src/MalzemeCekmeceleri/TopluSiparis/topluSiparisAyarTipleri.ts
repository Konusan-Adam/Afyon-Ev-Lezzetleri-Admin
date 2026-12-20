export type TopluOlcuBirimi = 'adet' | 'kg' | 'porsiyon';

export interface OlcuKuraliAyari {
  birimEtiketi: string;
  standartAciklama: string;
  minGramaj: string;
  enAzMiktar: number;
  artisAdimi: number;
  hizliMiktarlar: number[];
  tahminiBirimFiyat: number;
}

export interface HazirTopluUrun {
  id: string;
  urunAdi: string;
  kategori: string;
  birim: TopluOlcuBirimi;
  standartAciklama: string;
  minGramaj: string;
  varsayilanBirimFiyat: number;
  enAzMiktar: number;
  aktif_mi: boolean;
}

export interface TopluSiparisAyarlari {
  aktif_mi: boolean;
  kartBaslik: string;
  kartAltBaslik: string;
  kartAciklama: string;
  kartButonMetni: string;
  kartRozetMetni: string;
  modalBaslik: string;
  modalAltBaslik: string;
  onayKutusuMetni: string;
  enAzGunOnceden: number;
  ihaleZamanAsimiSaat: number;
  komisyonOrani: number;
  teslimatToplamaUcreti: number;
  mutfakBasinaMinPayOrani: number;
  mutfakBasinaMaksPayOrani: number;
  vitrindenYemekSecimiAktif: boolean;
  teslimSaatleri: string[];
  olcuKurallari: {
    adet: OlcuKuraliAyari;
    kg: OlcuKuraliAyari;
    porsiyon: OlcuKuraliAyari;
  };
  hazirUrunler: HazirTopluUrun[];
  guncellenme_tarihi?: string;
}

export const VARSAYILAN_TOPLU_SIPARIS_AYARLARI: TopluSiparisAyarlari = {
  aktif_mi: true,
  kartBaslik: 'Toplu Sipariş & Davet Sofrası',
  kartAltBaslik: 'Mevlit, Düğün, Toplantı & Özel Günler',
  kartAciklama:
    'Yüksek adetli ev yemeği ve hamur işi taleplerinizi onaylı Afyon mutfaklarına tek noktadan paylaştırıp standart ölçüyle teslim ediyoruz.',
  kartButonMetni: 'Toplu Talep Oluştur',
  kartRozetMetni: 'Standart Ölçü Güvenceli',
  modalBaslik: 'Toplu Sipariş Talebi Aç',
  modalAltBaslik: 'Miktar, kilitli gramaj ve teslim saatini belirleyin; mutfaklarımız paylaştırılsın.',
  onayKutusuMetni:
    'Talebin belirtilen standart ölçü ve gramaj kurallarına göre onaylı mutfaklar arasında paylaştırılabileceğini onaylıyorum.',
  enAzGunOnceden: 1,
  ihaleZamanAsimiSaat: 6,
  komisyonOrani: 15,
  teslimatToplamaUcreti: 0,
  mutfakBasinaMinPayOrani: 10,
  mutfakBasinaMaksPayOrani: 100,
  vitrindenYemekSecimiAktif: true,
  teslimSaatleri: [
    '09:00 - 11:00',
    '11:00 - 13:00',
    '13:00 - 15:00',
    '15:00 - 17:00',
    '17:00 - 19:00',
    '19:00 - 21:00',
  ],
  olcuKurallari: {
    adet: {
      birimEtiketi: 'Adet',
      standartAciklama: 'Tek tek sayımlı, standart el açması veya pişirim boyutu.',
      minGramaj: 'Min. 75 gr / adet',
      enAzMiktar: 50,
      artisAdimi: 10,
      hizliMiktarlar: [50, 100, 150, 200, 300],
      tahminiBirimFiyat: 35,
    },
    kg: {
      birimEtiketi: 'Kilogram (kg)',
      standartAciklama: 'Pişmiş veya hazır net tartım ağırlığıdır; tepsi darası düşülür.',
      minGramaj: '1000 gr net / kg',
      enAzMiktar: 5,
      artisAdimi: 1,
      hizliMiktarlar: [5, 10, 15, 20, 30],
      tahminiBirimFiyat: 420,
    },
    porsiyon: {
      birimEtiketi: 'Porsiyon',
      standartAciklama: 'Tek kişilik doyurucu servis kabında sıcak veya servise hazır.',
      minGramaj: 'Min. 250 gr / porsiyon',
      enAzMiktar: 20,
      artisAdimi: 5,
      hizliMiktarlar: [20, 30, 50, 75, 100],
      tahminiBirimFiyat: 165,
    },
  },
  hazirUrunler: [
    {
      id: 'hazir_yaprak_sarma',
      urunAdi: 'Zeytinyağlı Yaprak Sarma',
      kategori: 'Zeytinyağlılar',
      birim: 'kg',
      standartAciklama: 'İnce sarım, limonlu ve bol zeytinyağlı tepsi sarma.',
      minGramaj: '1000 gr net (~55-60 adet/kg)',
      varsayilanBirimFiyat: 450,
      enAzMiktar: 5,
      aktif_mi: true,
    },
    {
      id: 'hazir_afyon_manti',
      urunAdi: 'Afyon El Açması Mantı',
      kategori: 'Hamur İşleri',
      birim: 'porsiyon',
      standartAciklama: 'Dana kıymalı, soslu ve yoğurtlu tam servis porsiyonu.',
      minGramaj: 'Min. 220 gr hamur + sos / porsiyon',
      varsayilanBirimFiyat: 185,
      enAzMiktar: 20,
      aktif_mi: true,
    },
    {
      id: 'hazir_afyon_bukmesi',
      urunAdi: 'Afyon Mercimekli Bükme',
      kategori: 'Hamur İşleri',
      birim: 'adet',
      standartAciklama: 'Taş fırın veya saçta pişmiş, çıtır el açması bükme.',
      minGramaj: 'Min. 110 gr / adet',
      varsayilanBirimFiyat: 45,
      enAzMiktar: 50,
      aktif_mi: true,
    },
  ],
};
