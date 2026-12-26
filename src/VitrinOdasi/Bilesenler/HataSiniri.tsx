import React from 'react';
import { BakimVeHataEkrani } from './BakimVeHataEkrani';
import { sistemHatasiBildir } from '@/src/MalzemeCekmeceleri/HataSalteri/hataBildirimServisi';

interface HataSiniriDurum {
  hataVarMi: boolean;
  hataMesaji: string;
  hataKodu: string;
  bildirildiMi: boolean;
}

export class HataSiniri extends React.Component<{ children: React.ReactNode }, HataSiniriDurum> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hataVarMi: false, hataMesaji: '', hataKodu: '', bildirildiMi: false };
  }

  static getDerivedStateFromError(hata: Error): Partial<HataSiniriDurum> {
    return {
      hataVarMi: true,
      hataMesaji: hata?.message || 'Beklenmeyen bir ekran hatası oluştu.',
    };
  }

  componentDidCatch(hata: Error, bilgi: React.ErrorInfo) {
    console.warn('Arayüz Hata Sınırı yakaladı:', hata);
    const bilesenBilgisi = bilgi?.componentStack ? bilgi.componentStack.split('\n').slice(0, 4).join(' ') : '';
    void sistemHatasiBildir({
      mesaj: hata?.message || 'Ekran çizim hatası',
      detay: `${hata?.stack || ''}\n${bilesenBilgisi}`.slice(0, 500),
      kaynak: typeof window !== 'undefined' ? window.location.pathname : '/',
      tur: 'ekran_hatasi',
    }).then((kod) => {
      this.setState({ hataKodu: kod, bildirildiMi: true });
    });
  }

  render() {
    if (this.state.hataVarMi) {
      return (
        <BakimVeHataEkrani
          mod="hata"
          hataKodu={this.state.hataKodu}
          bildirildiMi={this.state.bildirildiMi}
          onYenile={() => window.location.reload()}
        />
      );
    }
    return this.props.children;
  }
}
