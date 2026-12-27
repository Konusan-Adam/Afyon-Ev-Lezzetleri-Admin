<?php
define('AFYON_API_GIRISI', true);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/fcm_gonder.php';
require_once __DIR__ . '/smtp_gonder.php';

$yardimciKlasor = __DIR__ . '/api_parcalari/yardimcilar';
$islemKlasor = __DIR__ . '/api_parcalari/islemler';

require_once $yardimciKlasor . '/hiz_ve_yanit.php';
require_once $yardimciKlasor . '/tablo_haritasi.php';
require_once $yardimciKlasor . '/yanit_ve_arkaplan.php';
require_once $yardimciKlasor . '/degerlendirme_bildirim.php';
require_once $yardimciKlasor . '/dis_olay_bildirim.php';
require_once $yardimciKlasor . '/filtre_ve_slug.php';
require_once $yardimciKlasor . '/sistem_hatasi_yardimci.php';
require_once $yardimciKlasor . '/fcm_bildirim_yardimci.php';
require_once $yardimciKlasor . '/guvenlik_ve_dogrulama.php';
require_once $yardimciKlasor . '/veritabani_yardimcilari.php';
require $yardimciKlasor . '/istek_hazirla.php';

try {
    // Sunucudaki tablo_haritasi.php eksikse çalışma anında tamamla
    if (isset($TABLO_SUTUNLARI) && is_array($TABLO_SUTUNLARI)) {
        if (!isset($TABLO_SUTUNLARI['is_ortagi_basvurulari'])) {
            $TABLO_SUTUNLARI['is_ortagi_basvurulari'] = [
                'basvuru_kodu', 'ad_soyad', 'isletme_adi', 'telefon', 'eposta',
                'ilce', 'mahalle', 'mutfak_tipi', 'uzmanlik_alani', 'durum',
                'admin_notu', 'olusturma_tarihi'
            ];
        }
        $TABLO_SUTUNLARI['kupon_kullanimlari'] = [
            'musteri_id', 'kupon_kodu', 'musteri_telefon', 'telefon', 'siparis_id', 'kullanim_tarihi'
        ];
    }
    if (isset($MUSTERI_YAZABILIR_KOLEKSIYONLAR) && is_array($MUSTERI_YAZABILIR_KOLEKSIYONLAR)) {
        if (!in_array('is_ortagi_basvurulari', $MUSTERI_YAZABILIR_KOLEKSIYONLAR, true)) {
            $MUSTERI_YAZABILIR_KOLEKSIYONLAR[] = 'is_ortagi_basvurulari';
        }
    }

    // Koleksiyon parametresi gerektirmeyen ön işlemler
    $onIslemHaritasi = [
        'sistem_hatasi_bildir' => 'sistem_ve_saglik.php',
        'saglik' => 'sistem_ve_saglik.php',
        'robots_txt' => 'seo_dosyalari.php',
        'llms_txt' => 'seo_dosyalari.php',
        'urun_seo_sayfasi' => 'seo_dosyalari.php',
        'sitemap_xml' => 'sitemap_xml.php',
        'seo_sitemap_verisi' => 'seo_verisi.php',
        'kupon_ayari_getir' => 'kupon_islemleri.php',
        'kupon_ayari_kaydet' => 'kupon_islemleri.php',
        'kupon_dogrula' => 'kupon_islemleri.php',
        'kupon_kullan' => 'kupon_islemleri.php',
        'is_ortagi_basvurulari_getir' => 'is_ortagi_islemleri.php',
        'is_ortagi_basvuru_durum_guncelle' => 'is_ortagi_islemleri.php',
    ];
    if (isset($onIslemHaritasi[$islem])) {
        if (empty($yetkiliSunucuMu) && function_exists('hizSiniriKontrol')) {
            hizSiniriKontrol($islem);
        }
        require $islemKlasor . '/' . $onIslemHaritasi[$islem];
    }

    // Başvuru tablosuna yetkisiz doğrudan okuma/güncelleme engeli
    if ($koleksiyon === 'is_ortagi_basvurulari' && !empty($KATI_GUVENLIK_MODU) && empty($yetkiliSunucuMu)) {
        if (in_array($islem, ['koleksiyon_getir', 'sorgula', 'belge_getir', 'belge_sil'], true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Bu tabloya erisim icin yetki anahtari gereklidir"], 403);
        }
        if ($islem === 'belge_kaydet' && isset($govde['veri']) && is_array($govde['veri'])) {
            if (!empty($belgeId) && fizikselTabloVarMi($pdo, 'is_ortagi_basvurulari')) {
                $varMiStmt = $pdo->prepare("SELECT id FROM `is_ortagi_basvurulari` WHERE id = ? LIMIT 1");
                $varMiStmt->execute([$belgeId]);
                if ($varMiStmt->fetch(PDO::FETCH_ASSOC)) {
                    yanitVer(["durum" => "hata", "mesaj" => "Mevcut basvuru yalnizca yonetim panelinden guncellenebilir"], 403);
                }
            }
            if (fizikselTabloVarMi($pdo, 'genel_ayarlar')) {
                $ayarStmt = $pdo->prepare("SELECT ek_veri FROM `genel_ayarlar` WHERE id = 'is_ortagi_basvuru_ayarlari' LIMIT 1");
                $ayarStmt->execute();
                $ayarSatir = $ayarStmt->fetch(PDO::FETCH_ASSOC);
                if ($ayarSatir && !empty($ayarSatir['ek_veri'])) {
                    $ayarVeri = json_decode((string)$ayarSatir['ek_veri'], true);
                    if (is_array($ayarVeri) && array_key_exists('aktif_mi', $ayarVeri)) {
                        $aktifDeger = $ayarVeri['aktif_mi'];
                        if ($aktifDeger === false || $aktifDeger === 0 || $aktifDeger === '0' || $aktifDeger === 'false') {
                            yanitVer(["durum" => "hata", "mesaj" => "Is ortagi ve mutfak basvurulari su anda kapalidir."], 403);
                        }
                    }
                }
            }
            $govde['veri']['durum'] = 'bekliyor';
            unset($govde['veri']['admin_notu'], $govde['veri']['yonetici_notu']);
        }
    }

    require $islemKlasor . '/yetki_ve_koleksiyon_kontrol.php';

    $islemHaritasi = [
        // SMTP & E-Posta
        'smtp_ayarlari_getir' => 'smtp_ve_eposta.php',
        'smtp_ayarlari_kaydet' => 'smtp_ve_eposta.php',
        'smtp_test_gonder' => 'smtp_ve_eposta.php',
        'eposta_gonder' => 'smtp_ve_eposta.php',

        // Temel Koleksiyon & CRUD
        'koleksiyon_getir' => 'koleksiyon_getir.php',
        'sorgula' => 'sorgula.php',
        'belge_getir' => 'belge_getir.php',
        'belge_kaydet' => 'belge_kaydet.php',
        'belge_ekle' => 'belge_ekle_ve_sil.php',
        'belge_sil' => 'belge_ekle_ve_sil.php',

        // Şube Stok
        'sube_stok_dus' => 'sube_stok.php',
        'sube_stok_iade' => 'sube_stok.php',

        // Sipariş & Operasyon
        'aktif_siparisler_getir' => 'aktif_siparisler.php',
        'fcm_token_kaydet' => 'fcm_token.php',
        'siparis_olustur_atomik' => 'siparis_olustur.php',
        'toplu_siparis_pay_al' => 'toplu_siparis_pay.php',
        'sistem_bildirimi_yayinla' => 'sistem_bildirimi.php',

        // Müşteri Giriş & Doğrulama
        'musteri_kayit_ol' => 'musteri_kayit.php',
        'musteri_giris_kontrol' => 'musteri_giris.php',
        'sifre_sifirlama_kod_gonder' => 'sifre_sifirlama_gonder.php',
        'sifre_sifirlama_kod_dogrula' => 'sifre_sifirlama_dogrula.php',

        // Yemek Aboneliği
        'abonelik_programi_olustur' => 'abonelik_olustur.php',
        'abonelik_programlari_getir' => 'abonelik_yonetim.php',
        'abonelik_gun_dondur' => 'abonelik_yonetim.php',
        'abonelik_durum_guncelle' => 'abonelik_yonetim.php',

        // Veri Aktarımı
        'toplu_aktar' => 'toplu_aktar.php',
    ];

    if (isset($islemHaritasi[$islem])) {
        require $islemKlasor . '/' . $islemHaritasi[$islem];
    }

    yanitVer(["durum" => "hata", "mesaj" => "Bilinmeyen islem: " . ($islem ?? '')], 400);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    @error_log('[Afyon API Hata] ' . $e->getMessage() . ' | islem=' . ($islem ?? ''));
    if (isset($pdo) && isset($TABLO_SUTUNLARI)) {
        sistemHatasiKaydetVeBildir(
            $pdo,
            $TABLO_SUTUNLARI,
            'API-' . strtoupper(substr(uniqid(), -5)),
            $e->getMessage(),
            'api.php?islem=' . ($islem ?? ''),
            'Sunucu / API',
            'sunucu_hatasi'
        );
    }
    if (!empty($yetkiliSunucuMu)) {
        yanitVer(["durum" => "bakim", "mesaj" => "Sunucu islem hatasi: " . $e->getMessage()], 500);
    }
    yanitVer(["durum" => "bakim", "mesaj" => "Sistem gecici bakimda, lutfen kisa sure sonra tekrar deneyiniz."], 503);
}
?>
