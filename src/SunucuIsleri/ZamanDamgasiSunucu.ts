import { Router, type Request, type Response, type NextFunction } from 'express';
import { yonetimYetkisiGerekli } from './Guvenlik/YonetimOturumDogrulayici';
import {
  gercekIpAdresiniAl,
  zamanDamgasiDogrula,
  zamanDamgasiOlustur,
} from './ZamanDamgasi/ZamanDamgasiServisi';

const router = Router();

const hizLimitiHaritasi = new Map<string, number[]>();
const HIZ_PENCERE_MS = 60_000;

function zamanDamgasiHizSiniri(maksIstek: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = gercekIpAdresiniAl(req);
    const simdi = Date.now();
    const anahtar = `${req.path}:${ip}`;
    const mevcut = (hizLimitiHaritasi.get(anahtar) || []).filter((t) => simdi - t < HIZ_PENCERE_MS);
    if (mevcut.length >= maksIstek) {
      hizLimitiHaritasi.set(anahtar, mevcut);
      return res.status(429).json({
        basarili: false,
        mesaj: 'Çok fazla zaman damgası isteği gönderildi. Lütfen 1 dakika bekleyiniz.',
      });
    }
    mevcut.push(simdi);
    hizLimitiHaritasi.set(anahtar, mevcut);
    if (hizLimitiHaritasi.size > 2000) {
      for (const [k, zamanlar] of hizLimitiHaritasi.entries()) {
        if (!zamanlar.length || simdi - zamanlar[zamanlar.length - 1] >= HIZ_PENCERE_MS) {
          hizLimitiHaritasi.delete(k);
        }
      }
    }
    return next();
  };
}

router.post(
  '/zaman-damgasi/damgala',
  yonetimYetkisiGerekli,
  zamanDamgasiHizSiniri(20),
  async (req, res) => {
    try {
      const govde = req.body;
      if (!govde || typeof govde !== 'object' || Array.isArray(govde)) {
        return res.status(400).json({
          basarili: false,
          mesaj: 'Geçersiz istek gövdesi.',
        });
      }

      const ozetHash = typeof govde.ozetHash === 'string' ? govde.ozetHash.trim() : undefined;
      if (ozetHash && !/^[0-9a-fA-F]{64}$/.test(ozetHash)) {
        return res.status(400).json({
          basarili: false,
          mesaj: 'ozetHash 64 karakterli SHA-256 hex formatında olmalıdır.',
        });
      }

      if (!ozetHash && govde.veri === undefined) {
        return res.status(400).json({
          basarili: false,
          mesaj: 'Damgalama için ozetHash veya veri alanı zorunludur.',
        });
      }

      if (!ozetHash && govde.veri !== undefined) {
        const hamMetin = typeof govde.veri === 'string' ? govde.veri : JSON.stringify(govde.veri);
        if (hamMetin && Buffer.byteLength(hamMetin, 'utf8') > 256 * 1024) {
          return res.status(413).json({
            basarili: false,
            mesaj: 'Zaman damgası için gönderilen veri 256 KB sınırını aşıyor.',
          });
        }
      }

      const ipAdresi = gercekIpAdresiniAl(req);
      const sonuc = await zamanDamgasiOlustur({
        ozetHash,
        veri: govde.veri,
        ipAdresi,
      });

      return res.json({
        basarili: true,
        ...sonuc,
      });
    } catch (hata: any) {
      console.error('Zaman damgası oluşturma hatası:', hata);
      return res.status(500).json({
        basarili: false,
        mesaj: 'Zaman damgası üretilirken sunucu hatası oluştu.',
      });
    }
  }
);

router.post(
  '/zaman-damgasi/dogrula',
  yonetimYetkisiGerekli,
  zamanDamgasiHizSiniri(40),
  (req, res) => {
    try {
      const govde = req.body;
      if (!govde || typeof govde !== 'object' || Array.isArray(govde)) {
        return res.status(400).json({
          basarili: false,
          mesaj: 'Geçersiz doğrulama isteği.',
        });
      }

      const ozetHash = typeof govde.ozetHash === 'string' ? govde.ozetHash.trim() : '';
      if (!/^[0-9a-fA-F]{64}$/.test(ozetHash)) {
        return res.status(400).json({
          basarili: false,
          mesaj: 'Geçerli bir 64 karakterli SHA-256 ozetHash gereklidir.',
        });
      }

      const sonuc = zamanDamgasiDogrula({
        ozetHash,
        tsaTokenBase64: typeof govde.tsaTokenBase64 === 'string' ? govde.tsaTokenBase64 : undefined,
        sunucuUtc: typeof govde.sunucuUtc === 'string' ? govde.sunucuUtc : undefined,
        ipAdresi: typeof govde.ipAdresi === 'string' ? govde.ipAdresi : undefined,
        sunucuImzasi: typeof govde.sunucuImzasi === 'string' ? govde.sunucuImzasi : undefined,
      });

      return res.json({
        basarili: true,
        ...sonuc,
      });
    } catch (hata: any) {
      console.error('Zaman damgası doğrulama hatası:', hata);
      return res.status(500).json({
        basarili: false,
        mesaj: 'Zaman damgası doğrulanırken sunucu hatası oluştu.',
      });
    }
  }
);

export default router;
