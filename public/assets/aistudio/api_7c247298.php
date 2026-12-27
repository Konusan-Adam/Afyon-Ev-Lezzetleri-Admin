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
    $onIslemHaritasi = [
        'sistem_hatasi_bildir' => 'sistem_ve_saglik.php',
        'saglik' => 'sistem_ve_saglik.php',
        'robots_txt' => 'seo_dosyalari.php',
        'llms_txt' => 'seo_dosyalari.php',
        'urun_seo_sayfasi' => 'seo_dosyalari.php',
        'sitemap_xml' => 'sitemap_xml.php',
        'seo_sitemap_verisi' => 'seo_verisi.php',
    ];
    if (isset($onIslemHaritasi[$islem])) {
        require $islemKlasor . '/' . $onIslemHaritasi[$islem];
    }

    require $islemKlasor . '/yetki_ve_koleksiyon_kontrol.php';

    $islemHaritasi = [
        'smtp_ayarlari_getir' => 'smtp_ve_eposta.php',
        'smtp_ayarlari_kaydet' => 'smtp_ve_eposta.php',
        'smtp_test_gonder' => 'smtp_ve_eposta.php',
        'eposta_gonder' => 'smtp_ve_eposta.php',
        'koleksiyon_getir' => 'koleksiyon_getir.php',
        'sorgula' => 'sorgula.php',
        'belge_getir' => 'belge_getir.php',
        'belge_kaydet' => 'belge_kaydet.php',
        'belge_ekle' => 'belge_ekle_ve_sil.php',
        'belge_sil' => 'belge_ekle_ve_sil.php',
        'sube_stok_dus' => 'sube_stok.php',
        'sube_stok_iade' => 'sube_stok.php',
        'aktif_siparisler_getir' => 'aktif_siparisler.php',
        'fcm_token_kaydet' => 'fcm_token.php',
        'siparis_olustur_atomik' => 'siparis_olustur.php',
        'toplu_siparis_pay_al' => 'toplu_siparis_pay.php',
        'sistem_bildirimi_yayinla' => 'sistem_bildirimi.php',
        'musteri_kayit_ol' => 'musteri_kayit.php',
        'musteri_giris_kontrol' => 'musteri_giris.php',
        'sifre_sifirlama_kod_gonder' => 'sifre_sifirlama_gonder.php',
        'sifre_sifirlama_kod_dogrula' => 'sifre_sifirlama_dogrula.php',
        'abonelik_programi_olustur' => 'abonelik_olustur.php',
        'abonelik_programlari_getir' => 'abonelik_yonetim.php',
        'abonelik_gun_dondur' => 'abonelik_yonetim.php',
        'abonelik_durum_guncelle' => 'abonelik_yonetim.php',
        'toplu_aktar' => 'toplu_aktar.php',
    ];
    if (isset($islemHaritasi[$islem])) {
        require $islemKlasor . '/' . $islemHaritasi[$islem];
    }

    yanitVer(["durum" => "hata", "mesaj" => "Bilinmeyen islem"], 400);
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