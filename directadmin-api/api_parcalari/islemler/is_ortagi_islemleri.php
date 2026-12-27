<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit('Erisim engellendi');
}

/**
 * Afyon Ev Lezzetleri — Mutfak & İş Ortağı Başvuru Modüler İşlemleri
 * api_parcalari/islemler/is_ortagi_islemleri.php
 *
 * Desteklenen İşlemler:
 * 1. is_ortagi_basvurulari_getir      : Yetkili patron (X-Api-Key) için başvuruları en yeni en üstte listeler.
 * 2. is_ortagi_basvuru_durum_guncelle : Yetkili patron (X-Api-Key) için başvuru durumunu ve dahili notu günceller.
 */

$IS_ORTAGI_IZINLI_DURUMLAR = ['bekliyor', 'iletisime_gecildi', 'onaylandi', 'reddedildi'];

if ($islem === 'is_ortagi_basvurulari_getir') {
    if (empty($yetkiliSunucuMu)) {
        yanitVer(["durum" => "hata", "mesaj" => "Bu işlem için yetki anahtarı gereklidir."], 403);
    }

    if (!fizikselTabloVarMi($pdo, 'is_ortagi_basvurulari')) {
        try {
            $pdo->exec("CREATE TABLE IF NOT EXISTS `is_ortagi_basvurulari` (
                `id` varchar(128) NOT NULL,
                `basvuru_kodu` varchar(64) DEFAULT NULL,
                `ad_soyad` varchar(128) DEFAULT NULL,
                `isletme_adi` varchar(128) DEFAULT NULL,
                `telefon` varchar(32) DEFAULT NULL,
                `eposta` varchar(128) DEFAULT NULL,
                `ilce` varchar(64) DEFAULT NULL,
                `mahalle` varchar(128) DEFAULT NULL,
                `mutfak_tipi` varchar(64) DEFAULT NULL,
                `uzmanlik_alani` varchar(255) DEFAULT NULL,
                `aciklama` text DEFAULT NULL,
                `durum` varchar(32) NOT NULL DEFAULT 'bekliyor',
                `admin_notu` text DEFAULT NULL,
                `olusturma_tarihi` varchar(64) DEFAULT NULL,
                `ek_veri` longtext DEFAULT NULL,
                `guncellenme_tarihi` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                PRIMARY KEY (`id`),
                KEY `idx_durum` (`durum`),
                KEY `idx_telefon` (`telefon`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
        } catch (Throwable $e) {
            @error_log('[Is Ortagi Tablo Olusturma Hatasi] ' . $e->getMessage());
        }
    }

    $liste = [];
    if (fizikselTabloVarMi($pdo, 'is_ortagi_basvurulari')) {
        $stmt = $pdo->query("SELECT * FROM `is_ortagi_basvurulari` LIMIT 500");
        while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $liste[] = satirCoz($satir);
        }
        usort($liste, function ($a, $b) {
            $zA = strtotime((string)($a['olusturma_tarihi'] ?? ($a['guncellenme_tarihi'] ?? ''))) ?: 0;
            $zB = strtotime((string)($b['olusturma_tarihi'] ?? ($b['guncellenme_tarihi'] ?? ''))) ?: 0;
            if ($zA !== $zB) return $zB <=> $zA;
            return strcmp((string)($b['id'] ?? ''), (string)($a['id'] ?? ''));
        });
    }

    yanitVer(["durum" => "basarili", "basvurular" => $liste]);
}

if ($islem === 'is_ortagi_basvuru_durum_guncelle') {
    if (empty($yetkiliSunucuMu)) {
        yanitVer(["durum" => "hata", "mesaj" => "Bu işlem için yetki anahtarı gereklidir."], 403);
    }

    $basvuruKodu = trim((string)($govde['basvuru_kodu'] ?? ($govde['id'] ?? '')));
    $yeniDurum = strtolower(trim((string)($govde['durum'] ?? '')));
    $adminNotu = trim((string)($govde['admin_notu'] ?? ''));

    if ($basvuruKodu === '') {
        yanitVer(["durum" => "hata", "mesaj" => "Başvuru kodu belirtilmedi."], 400);
    }
    if (!in_array($yeniDurum, $IS_ORTAGI_IZINLI_DURUMLAR, true)) {
        yanitVer(["durum" => "hata", "mesaj" => "Geçersiz başvuru durumu."], 400);
    }

    if (fizikselTabloVarMi($pdo, 'is_ortagi_basvurulari')) {
        $stmt = $pdo->prepare("SELECT * FROM `is_ortagi_basvurulari` WHERE basvuru_kodu = ? OR id = ? LIMIT 1");
        $stmt->execute([$basvuruKodu, $basvuruKodu]);
        $mevcut = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($mevcut) {
            $veri = satirCoz($mevcut);
            $veri['durum'] = $yeniDurum;
            $veri['admin_notu'] = $adminNotu;
            $veri['guncellenme_tarihi'] = date('c');
            tabloyaKaydet($pdo, 'is_ortagi_basvurulari', $mevcut['id'], $veri, $TABLO_SUTUNLARI);
            yanitVer(["durum" => "basarili", "mesaj" => "Başvuru durumu başarıyla güncellendi."]);
        }
    }

    yanitVer(["durum" => "hata", "mesaj" => "Başvuru bulunamadı."], 404);
}
