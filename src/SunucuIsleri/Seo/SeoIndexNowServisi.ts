import type { BotBildirimSonucu } from '@/src/MalzemeCekmeceleri/Seo/seoTipleri';
import { guvenliUrlDogrula } from '@/src/MalzemeCekmeceleri/Seo/seoYardimcisi';

const INDEXNOW_UC_NOKTA = 'https://api.indexnow.org/indexnow';

export async function indexNowBildirimGonder(param: {
  siteUrl: string;
  anahtar: string;
  urller: string[];
}): Promise<BotBildirimSonucu> {
  const simdi = new Date().toISOString();
  const siteUrl = guvenliUrlDogrula(param.siteUrl);
  const anahtar = String(param.anahtar || '').trim();

  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(anahtar)) {
    return {
      basarili: false,
      toplamUrl: 0,
      kabulEdilenUrl: 0,
      durumKodu: 400,
      mesaj:
        'Geçerli bir IndexNow anahtarı tanımlı değil. Önce "Ayarlar & Bot Daveti" sekmesinden anahtar oluşturup kaydedin.',
      tarih: simdi,
      hedef: INDEXNOW_UC_NOKTA,
    };
  }

  let izinliHost: string;
  try {
    izinliHost = new URL(siteUrl).hostname;
  } catch {
    return {
      basarili: false,
      toplamUrl: 0,
      kabulEdilenUrl: 0,
      durumKodu: 400,
      mesaj: 'Geçersiz site adresi.',
      tarih: simdi,
      hedef: INDEXNOW_UC_NOKTA,
    };
  }

  const temizUrller = Array.from(
    new Set(
      (Array.isArray(param.urller) ? param.urller : [])
        .map((u) => String(u || '').trim())
        .filter((u) => {
          try {
            const parsed = new URL(u);
            return (
              (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
              parsed.hostname === izinliHost
            );
          } catch {
            return false;
          }
        })
    )
  ).slice(0, 500);

  if (temizUrller.length === 0) {
    return {
      basarili: false,
      toplamUrl: 0,
      kabulEdilenUrl: 0,
      durumKodu: 400,
      mesaj: `Bildirilecek geçerli URL bulunamadı (tüm adresler ${izinliHost} alan adına ait olmalıdır).`,
      tarih: simdi,
      hedef: INDEXNOW_UC_NOKTA,
    };
  }

  const kontrolcu = new AbortController();
  const zamanAsimi = setTimeout(() => kontrolcu.abort(), 8000);

  try {
    const yanit = await fetch(INDEXNOW_UC_NOKTA, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify({
        host: izinliHost,
        key: anahtar,
        keyLocation: `${siteUrl}/indexnow-anahtari.txt`,
        urlList: temizUrller,
      }),
      signal: kontrolcu.signal,
    });

    const kabul = yanit.status === 200 || yanit.status === 202;
    return {
      basarili: kabul,
      toplamUrl: temizUrller.length,
      kabulEdilenUrl: kabul ? temizUrller.length : 0,
      durumKodu: yanit.status,
      mesaj: kabul
        ? `${temizUrller.length} ürün adresi IndexNow üzerinden arama motorlarına bildirildi (HTTP ${yanit.status}).`
        : `IndexNow servisi isteği reddetti (HTTP ${yanit.status}). Anahtar dosyasının ${siteUrl}/indexnow-anahtari.txt adresinde yayınlandığını doğrulayın.`,
      tarih: simdi,
      hedef: INDEXNOW_UC_NOKTA,
    };
  } catch (err: unknown) {
    const zamanAsimiMi = err instanceof Error && err.name === 'AbortError';
    return {
      basarili: false,
      toplamUrl: temizUrller.length,
      kabulEdilenUrl: 0,
      durumKodu: zamanAsimiMi ? 504 : 502,
      mesaj: zamanAsimiMi
        ? 'IndexNow servisine bağlantı zaman aşımına uğradı (8 sn).'
        : 'IndexNow servisine şu an ulaşılamadı. Canlı sunucu üzerinden tekrar deneyin.',
      tarih: simdi,
      hedef: INDEXNOW_UC_NOKTA,
    };
  } finally {
    clearTimeout(zamanAsimi);
  }
}
