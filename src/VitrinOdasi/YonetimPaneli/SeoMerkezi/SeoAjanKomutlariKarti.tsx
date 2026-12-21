import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface AjanKomutTanimi {
  id: string;
  baslik: string;
  aciklama: string;
  komut: string;
}

const AJAN_KOMUTLARI: AjanKomutTanimi[] = [
  {
    id: 'php_api',
    baslik: '1. PHP / MariaDB (api.php) Ajanı',
    aciklama: 'Kalıcı SEO tablosu, kaydet/oku işlemleri ve canlı site haritası beslemesi için:',
    komut: `Afyon Ev Lezzetleri projesi için yeni "urun_seo_kayitlari" tablosunu ve api.php uçlarını ekle:

1) MySQL tablosu oluştur:
CREATE TABLE IF NOT EXISTS urun_seo_kayitlari (
  id VARCHAR(120) PRIMARY KEY,
  urun_id VARCHAR(120) NOT NULL,
  mutfak_id VARCHAR(120) DEFAULT '',
  slug VARCHAR(160) NOT NULL,
  seo_baslik VARCHAR(120) NOT NULL,
  seo_aciklama VARCHAR(240) NOT NULL,
  veri LONGTEXT NOT NULL,
  guncelleme_tarihi DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY idx_urun_id (urun_id),
  UNIQUE KEY idx_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

2) api.php izinli koleksiyonlar listesine "urun_seo_kayitlari" tablosunu ekle (koleksiyonGetir, belgeGetir, belgeKaydet, toplu_aktar).
3) Genel (okunabilir) ?islem=seo_sitemap_verisi ucu ekle: aktif yemekler + mutfaklar + urun_seo_kayitlari birleşimini JSON döndürsün.
4) Kayıt sırasında SQL injection önlemek için prepared statement kullan, eski tabloları ve mevcut akışları bozma.`,
  },
  {
    id: 'mutfak_uygulamasi',
    baslik: '2. Mutfak Uygulaması Ajanı (Ürün & Çoklu Menü Formları)',
    aciklama: 'Tekli yemek ve çoklu menü giriş formlarına SEO için 5 kritik alanı ekleme ve otopilotu tetikleme talimatı:',
    komut: `Afyon Ev Lezzetleri Mutfak uygulamasında Tekli Yemek ve Çoklu Menü (Kombo) ekleme/düzenleme formlarını Google & Yapay Zeka SEO standartlarına uygun olarak güncelle:

1) FORM ALANLARI KONTROLÜ VE EKSİKSE EKLENMESİ:
Hem "Tekli Yemek Ekle/Düzenle" hem de "Çoklu Menü Ekle/Düzenle" formlarında şu 5 bilginin eksiksiz girilebildiğini doğrula, eksik olanları forma ekle:
   a) Net & Yöresel Başlık (baslik / ad): Placeholder: "Örn: Mercimekli Haşhaşlı Afyon Bükmesi" (Çoklu menü için: "Örn: 2 Kişilik Afyon Yöresel Gurme Menüsü").
   b) Kullanılan Malzemeler (malzemeler): Virgülle ayrılmış malzeme girişi (Örn: "Köy unu, yerli haşhaş, yeşil mercimek, tereyağı").
   c) Porsiyon / Gramaj / Kişi Sayısı (birim & porsiyon): Teklide: "4 Adet (~400 gr)" veya "1 Kişilik Doyurucu Porsiyon"; Çoklu menüde: "2-3 Kişilik Ziyafet Menüsü".
   d) Hazırlanış & Tazelik Notu (aciklama): Mutfak pişirme standardı (Örn: "Sipariş üzerine sıcak fırınlanır, dondurulmuş ürün kullanılmaz").
   e) Alerjenler & Diyet (alerjenler): Çoklu seçim veya etiket (Gluten, Süt Ürünü, Yumurta, Kuruyemiş/Ceviz, Susam/Haşhaş, Vejetaryen).

2) VERİ KAYDI:
Girilen bu 5 alanın yemekler/coklu_menuler veritabanı belgesine (baslik, aciklama, birim, malzemeler, alerjenler) eksiksiz yazıldığından emin ol.

3) SEO OTOPİLOT TETİKLEMESİ:
Ürün veya çoklu menü kaydedildiğinde/güncellendiğinde arka planda (hata durumunda ürün kaydını aksatmadan) Admin sunucusuna haber ver:
   - Endpoint: POST https://ais-dev-ixp2vkhfb35yhfpjwym6ig-546261314622.europe-west2.run.app/api/seo/webhook-urun
   - Header: x-seo-anahtar: <SEO_WEBHOOK_ANAHTARI> (veya Admin token)
   - Body: { urun: { id, baslik, aciklama, fiyat, birim, malzemeler, alerjenler, kategori }, mutfak: { id, ilce, mahalle } }
   - Not: "urun_seo_kayitlari" tablosunda ürün "kilitli_mi === true" ise SEO otopilotu mevcut metne dokunmaz.

4) KOD DÜZENİ:
Bu mantığı mevcut mutfak form akışını bozmadan modüler bir yardımcı dosya olarak kurgula (ör. src/MalzemeCekmeceleri/MutfakSeoEntegrasyonu.ts).`,
  },
  {
    id: 'musteri_vitrini',
    baslik: '3. Müşteri Vitrini Ajanı',
    aciklama: 'Google/AI botlarını karşılama sayfasına yönlendirme ve canlı meta/JSON-LD ekleme için:',
    komut: `Afyon Ev Lezzetleri Müşteri Vitrini projesine dinamik SEO ve bot karşılama desteğini ayrı modül olarak ekle:

1) Ürün detay sayfası açıldığında "urun_seo_kayitlari" tablosundan ilgili urun_id kaydını oku.
2) <title>, <meta name="description">, OpenGraph (og:title, og:description, og:image), canonical URL ve <script type="application/ld+json"> (Product + MenuItem + FAQPage) alanlarını dinamik güncelle.
3) Sunucu/edge/htaccess katmanında Googlebot, Bingbot, Yandex, GPTBot, PerplexityBot, ClaudeBot, WhatsApp ve FacebookExternalHit user-agent'ları "/urun/:slug" adresine geldiğinde HTML içinde dolu meta + JSON-LD dönen "/urun-seo/:slug" bot karşılama sayfasına yönlendir (boş SPA kabuğu gösterme).
4) Kök dizinde /sitemap.xml, /robots.txt ve /llms.txt adreslerini admin sunucusuna proxy veya canlı PHP çıktısına bağla.`,
  },
];

export const SeoAjanKomutlariKarti: React.FC = () => {
  const [kopyalananId, setKopyalananId] = useState<string | null>(null);

  const kopyala = async (id: string, metin: string) => {
    try {
      await navigator.clipboard.writeText(metin);
      setKopyalananId(id);
      setTimeout(() => {
        setKopyalananId((onceki) => (onceki === id ? null : onceki));
      }, 2000);
    } catch {
      // Kopyalama izni yoksa sessiz geç
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4">
        <h2 className="text-sm font-bold text-white">Diğer Ajanlara Verilecek Hazır Komutlar</h2>
        <p className="text-xs text-gray-400 mt-1">
          Her modülü kendi ajanına ayrı ayrı vererek PHP veritabanı, Mutfak ve Müşteri Vitrini tarafını tam otomatik hale getirebilirsiniz.
        </p>
      </section>

      {AJAN_KOMUTLARI.map((item) => {
        const kopyalandi = kopyalananId === item.id;
        return (
          <section
            key={item.id}
            className="rounded-2xl bg-[#1A0A1D] border border-[#3E1646] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">{item.baslik}</h3>
                <p className="text-xs text-gray-400 mt-0.5">{item.aciklama}</p>
              </div>
              <button
                type="button"
                onClick={() => void kopyala(item.id, item.komut)}
                className="h-9 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-purple-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {kopyalandi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{kopyalandi ? 'Kopyalandı' : 'Komutu Kopyala'}</span>
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-[#130713] border border-[#3E1646] text-[11px] text-gray-200 whitespace-pre-wrap break-words leading-relaxed font-mono overflow-x-auto">
              {item.komut}
            </pre>
          </section>
        );
      })}
    </div>
  );
};
