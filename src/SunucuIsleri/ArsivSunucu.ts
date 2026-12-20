import { Router } from 'express';
import {
  guvenliHedefUrlDogrula,
  yonetimYetkisiGerekli,
} from './Guvenlik/YonetimOturumDogrulayici';

const router = Router();

// Arşivleme için Güvenli, Yetkilendirilmiş Sunucu-Sunucuya Köprü Rotası
router.post('/arsivle', yonetimYetkisiGerekli, async (req, res) => {
  const { hedefUrl, apiKey, veriPaketi } = req.body || {};

  if (!hedefUrl || typeof hedefUrl !== 'string') {
    return res.status(400).json({ basarili: false, mesaj: 'Geçersiz hedef URL adresi girildi.' });
  }

  const dogrulama = await guvenliHedefUrlDogrula(hedefUrl.trim());
  if (!dogrulama.gecerli || !dogrulama.url) {
    return res.status(403).json({ basarili: false, mesaj: dogrulama.hata || 'Hedef URL engellendi.' });
  }

  try {
    const govdeMetni = JSON.stringify(veriPaketi || {});
    const basliklar: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'AfyonEvLezzetleri-Yedekleyici/1.0',
    };
    if (apiKey && typeof apiKey === 'string' && apiKey.trim()) {
      basliklar['X-Api-Key'] = apiKey.trim();
    }

    const yanit = await fetch(dogrulama.url.toString(), {
      method: 'POST',
      headers: basliklar,
      body: govdeMetni,
      signal: AbortSignal.timeout(8000),
    });
    const gelenVeri = (await yanit.text().catch(() => '')).slice(0, 500);
    if (yanit.ok) {
      return res.json({
        basarili: true,
        mesaj: 'Yedek paketi sunucuya başarıyla ulaştı!',
        sunucuYaniti: gelenVeri,
      });
    }
    return res.status(yanit.status || 500).json({
      basarili: false,
      kopruBaglantiHatasi: yanit.status === 502 || yanit.status === 504,
      mesaj: `Yedekleme sunucusu HTTP ${yanit.status} döndürdü: ${gelenVeri.slice(0, 300)}`,
    });
  } catch (error: any) {
    const zamanAsimiMi = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return res.status(zamanAsimiMi ? 504 : 502).json({
      basarili: false,
      kopruBaglantiHatasi: true,
      mesaj: zamanAsimiMi
        ? 'Sunucu köprüsü DirectAdmin adresine 8 saniye içinde ulaşamadı (Zaman aşımı).'
        : `Sunucuya bağlanılamadı: ${error?.message || 'Bağlantı hatası'}`,
    });
  }
});

export default router;
