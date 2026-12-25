import { useEffect, useState } from 'react';
import { canliDegerlendirmeleriDinle } from './degerlendirmeDeposu';

export function useBekleyenDegerlendirmeSayisi(): number {
  const [bekleyenSayisi, setBekleyenSayisi] = useState(0);

  useEffect(() => {
    const durdur = canliDegerlendirmeleriDinle((liste) => {
      const bekleyen = (liste || []).filter((d) => !d.onayli_mi).length;
      setBekleyenSayisi(bekleyen);
    });
    return () => durdur();
  }, []);

  return bekleyenSayisi;
}
