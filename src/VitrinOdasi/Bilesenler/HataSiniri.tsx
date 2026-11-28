import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface HataSiniriDurum {
  hataVarMi: boolean;
  hataMesaji: string;
}

export class HataSiniri extends React.Component<{ children: React.ReactNode }, HataSiniriDurum> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hataVarMi: false, hataMesaji: '' };
  }

  static getDerivedStateFromError(hata: Error): HataSiniriDurum {
    return {
      hataVarMi: true,
      hataMesaji: hata?.message || 'Beklenmeyen bir ekran hatası oluştu.',
    };
  }

  componentDidCatch(hata: Error) {
    console.warn('Arayüz Hata Sınırı yakaladı:', hata);
  }

  render() {
    if (this.state.hataVarMi) {
      return (
        <div className="min-h-screen bg-[#0C020E] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1C0722] border border-amber-500/40 rounded-2xl p-6 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-black text-white">Geçici Bir Sorun Oluştu</h2>
            <p className="text-xs text-purple-200 leading-relaxed">
              Ekran beklenmeyen bir veri uyarısı nedeniyle durduruldu. Sayfayı yenileyerek kaldığınız yerden devam edebilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-purple-950 font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Ekranı Yenile</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
