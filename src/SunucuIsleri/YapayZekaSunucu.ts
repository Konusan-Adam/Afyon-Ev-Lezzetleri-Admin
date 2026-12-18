import { Router } from 'express';
import { GoogleGenAI } from '@google/genai';
import { afyonLezzetCevabiUret } from '../MalzemeCekmeceleri/YapayZekaDanismani/AfyonLezzetZekasi';

const router = Router();

let aiIstemcisi: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI | null {
  const anahtar = process.env.GEMINI_API_KEY?.trim();
  if (!aiIstemcisi && anahtar) {
    try {
      aiIstemcisi = new GoogleGenAI({
        apiKey: anahtar,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    } catch (e) {
      console.warn('[Gemini Başlatma Uyarısı]:', e);
      return null;
    }
  }
  return aiIstemcisi;
}

// Afyon Lezzet Danışmanı Yapay Zeka Sunucu Uç Noktası
router.post('/lezzet-danismani', async (req, res) => {
  const { mesaj, gecmis = [], mevcutYemekler = [] } = req.body;
  if (!mesaj || typeof mesaj !== 'string') {
    return res.status(400).json({ basarili: false, hata: 'Mesaj metni gereklidir.' });
  }

  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  const apiAnahtariGecerliMi = Boolean(
    geminiApiKey &&
      geminiApiKey.length > 10 &&
      !geminiApiKey.includes('TODO') &&
      !geminiApiKey.includes('your_') &&
      !geminiApiKey.includes('PLACEHOLDER')
  );

  if (!apiAnahtariGecerliMi) {
    return res.json({
      basarili: true,
      cevap: afyonLezzetCevabiUret(mesaj, mevcutYemekler),
    });
  }

  try {
    const saat = new Date().getHours();
    let vakit = 'gündüz';
    if (saat >= 7 && saat < 11.5) vakit = 'sabah kahvaltısı';
    else if (saat >= 11.5 && saat < 15.5) vakit = 'öğle tencere yemekleri';
    else if (saat >= 15.5 && saat < 18) vakit = 'ikindi çayı ve fırın lezzetleri';
    else if (saat >= 18 && saat < 21.5) vakit = 'akşam sofrası ziyafeti';
    else vakit = 'gece servisi';

    const menuMetni =
      Array.isArray(mevcutYemekler) && mevcutYemekler.length > 0
        ? mevcutYemekler
            .map(
              (y: any) =>
                `- ${y.baslik} (${y.kategori || 'Genel'}, ${y.fiyat} ₺${
                  typeof y.kalan_stok === 'number' ? ', Kalan Stok: ' + y.kalan_stok : ''
                })`
            )
            .join('\n')
        : 'Şu an sistemde güncellenen taze fırın yemekleri';

    const sistemTalimati = `Sen "Afyon Ev Lezzetleri" dükkanının kırk yıllık tecrübeye sahip, hürmetkâr ve dürüst başgarsonusun.
Şu anki vakit: ${vakit}.

KESİN KURALLAR:
1. Müşteriye hitap ederken kalıplaşmış selamlamalar yerine doğal ve içten bir hitap kullan.
2. "Şu an mutfakta şunlar var" diyerek canlı menüyü dürüstçe sun.
3. SADECE VE SADECE aşağıdaki listede yer alan yemekleri önerebilirsin. Listede OLMAYAN hiçbir yemeği uydurma.
4. Müşteri menüde OLMAYAN bir yemek sorduğunda dürüstçe olmadığını belirt.
5. Müşteri diyet, hafif, kalori, vegan, vejetaryen veya gluten sorduğunda ürün içeriklerine göre teknik bilgi ver.
6. Cevabın 2-3 cümleyi geçmesin; net, dürüst ve iştah açıcı olsun.

MUTFAKTAKİ CANLI AKTİF YEMEKLERİMİZ LİSTESİ:
${menuMetni}`;

    const gecmisMetni = Array.isArray(gecmis)
      ? gecmis
          .slice(-6)
          .filter((item: any) => item && item.icerik)
          .map((item: any) => `${item.rol === 'asistan' ? 'Başgarson' : 'Misafir'}: ${item.icerik}`)
          .join('\n')
      : '';

    const istemci = getAiClient();
    if (!istemci) {
      return res.json({
        basarili: true,
        cevap: afyonLezzetCevabiUret(mesaj, mevcutYemekler),
      });
    }

    const girdiMetni = gecmisMetni
      ? `Önceki Sohbet:\n${gecmisMetni}\n\nGüncel Misafir Sorusu: ${mesaj}`
      : mesaj;

    const yanit = await istemci.interactions.create({
      model: 'gemini-helium',
      system_instruction: sistemTalimati,
      input: girdiMetni,
      generation_config: {
        temperature: 0.7,
      },
      store: false,
    });

    const cevapMetni =
      yanit.output_text ||
      afyonLezzetCevabiUret(mesaj, mevcutYemekler);

    return res.json({
      basarili: true,
      cevap: cevapMetni,
    });
  } catch (hata: any) {
    console.warn('[Lezzet Danışmanı]: Dinamik veritabanı motoru devreye girdi.', hata?.message || '');
    return res.json({
      basarili: true,
      cevap: afyonLezzetCevabiUret(mesaj, mevcutYemekler),
    });
  }
});

export default router;
