<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit('Erisim engellendi');
}

/**
 * Afyon Ev Lezzetleri — Kupon ve İndirim Kampanyası Modüler İşlemleri
 * api_parcalari/islemler/kupon_islemleri.php
 *
 * Desteklenen İşlemler:
 * 1. kupon_ayari_getir  : Vitrin ve patron için geçerli kupon ayarını döner (genel_ayarlar / kupon_ayari).
 * 2. kupon_ayari_kaydet : Yetkili patron (X-Api-Key) için kupon ayarını doğrular ve genel_ayarlar + sistem_ayarlari'na yazar.
 * 3. kupon_dogrula      : Sepet kupon kodunu, min tutarı ve tek kullanım sınırını doğrular.
 * 4. kupon_kullan       : Yalnızca yetkili sunucu veya doğrulanmış gerçek sipariş için tek kullanım kaydı oluşturur.
 */

$varsayilanKupon = [
    'id' => 'kupon_ayari',
    'aktif' => false,
    'kod' => '',
    'baslik' => 'İlk Siparişe Özel İndirim',
    'indirimTipi' => 'yuzde',
    'indirimOrani' => 0,
    'minSepetTutari' => 0,
    'maksimumIndirim' => 0,
    'tekKullanimlikMi' => true,
];

if (!function_exists('kuponTelefonNormalize')) {
    function kuponTelefonNormalize($hamTel) {
        $rakamlar = preg_replace('/\D/', '', (string)$hamTel);
        if ($rakamlar === '') return '';
        if (strlen($rakamlar) >= 10) {
            return substr($rakamlar, -10);
        }
        return $rakamlar;
    }
}

if (!function_exists('kuponAyariniGetirYardimci')) {
    function kuponAyariniGetirYardimci($pdo, $varsayilan) {
        try {
            $stmt = $pdo->prepare("SELECT ek_veri FROM `genel_ayarlar` WHERE id = 'kupon_ayari' LIMIT 1");
            $stmt->execute();
            $satir = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($satir && !empty($satir['ek_veri'])) {
                $cozulen = json_decode($satir['ek_veri'], true);
                if (is_array($cozulen)) {
                    return array_merge($varsayilan, $cozulen);
                }
            }

            $stmt2 = $pdo->prepare("SELECT ek_veri FROM `sistem_ayarlari` WHERE id = 'kupon_ayari' LIMIT 1");
            $stmt2->execute();
            $satir2 = $stmt2->fetch(PDO::FETCH_ASSOC);
            if ($satir2 && !empty($satir2['ek_veri'])) {
                $cozulen2 = json_decode($satir2['ek_veri'], true);
                if (is_array($cozulen2)) {
                    return array_merge($varsayilan, $cozulen2);
                }
            }
        } catch (Throwable $e) {
            @error_log('[Kupon Okuma Hatasi] ' . $e->getMessage());
        }
        return $varsayilan;
    }
}

if (!function_exists('kuponDahaOnceKullanildiMi')) {
    function kuponDahaOnceKullanildiMi($pdo, $kuponKodu, $hamTelefon, $musteriId) {
        $telSon10 = kuponTelefonNormalize($hamTelefon);
        $musteriId = trim((string)$musteriId);
        if ($kuponKodu === '' || ($telSon10 === '' && $musteriId === '')) {
            return false;
        }

        $sutunlar = function_exists('tabloFizikselSutunlariAl')
            ? tabloFizikselSutunlariAl($pdo, 'kupon_kullanimlari')
            : null;
        if (is_array($sutunlar) && empty($sutunlar)) {
            return false;
        }

        $kosullar = [];
        $paramlar = [$kuponKodu];

        if ($musteriId !== '' && ($sutunlar === null || isset($sutunlar['musteri_id']))) {
            $kosullar[] = "`musteri_id` = ?";
            $paramlar[] = $musteriId;
        }
        if ($telSon10 !== '') {
            if ($sutunlar !== null && isset($sutunlar['musteri_telefon'])) {
                $kosullar[] = "RIGHT(REPLACE(REPLACE(REPLACE(`musteri_telefon`, ' ', ''), '-', ''), '+', ''), 10) = ?";
                $paramlar[] = $telSon10;
            }
            if ($sutunlar !== null && isset($sutunlar['telefon'])) {
                $kosullar[] = "RIGHT(REPLACE(REPLACE(REPLACE(`telefon`, ' ', ''), '-', ''), '+', ''), 10) = ?";
                $paramlar[] = $telSon10;
            }
        }

        if (!empty($kosullar)) {
            $sql = "SELECT id FROM `kupon_kullanimlari` WHERE UPPER(`kupon_kodu`) = ? AND (" . implode(' OR ', $kosullar) . ") LIMIT 1";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($paramlar);
            if ($stmt->fetch(PDO::FETCH_ASSOC)) {
                return true;
            }
        }

        // Fiziksel telefon sutunu yoksa ek_veri JSON alanindan guvenli kontrol
        if ($telSon10 !== '' && ($sutunlar === null || isset($sutunlar['ek_veri']))) {
            $stmtJson = $pdo->prepare("SELECT ek_veri FROM `kupon_kullanimlari` WHERE UPPER(`kupon_kodu`) = ? LIMIT 500");
            $stmtJson->execute([$kuponKodu]);
            while ($r = $stmtJson->fetch(PDO::FETCH_ASSOC)) {
                $veri = json_decode((string)($r['ek_veri'] ?? ''), true);
                if (!is_array($veri)) continue;
                $kayitTel = kuponTelefonNormalize($veri['musteri_telefon'] ?? ($veri['telefon'] ?? ''));
                $kayitMid = trim((string)($veri['musteri_id'] ?? ''));
                if ($telSon10 !== '' && $kayitTel !== '' && $kayitTel === $telSon10) return true;
                if ($musteriId !== '' && $kayitMid !== '' && $kayitMid === $musteriId) return true;
            }
        }

        return false;
    }
}

// 1. KUPON AYARI GETİR (Vitrin ve Patron açık)
if ($islem === 'kupon_ayari_getir') {
    $ayar = kuponAyariniGetirYardimci($pdo, $varsayilanKupon);
    yanitVer([
        "durum" => "basarili",
        "kupon" => $ayar,
    ]);
}

// 2. KUPON AYARI KAYDET (Sadece X-Api-Key yetkili patron)
if ($islem === 'kupon_ayari_kaydet') {
    if (empty($yetkiliSunucuMu)) {
        yanitVer(["durum" => "hata", "mesaj" => "Bu işlem için yetki anahtarı gereklidir."], 403);
    }

    $mevcut = kuponAyariniGetirYardimci($pdo, $varsayilanKupon);
    $kod = array_key_exists('kod', $govde) ? strtoupper(trim((string)$govde['kod'])) : strtoupper(trim((string)$mevcut['kod']));
    $baslik = array_key_exists('baslik', $govde) ? trim((string)$govde['baslik']) : trim((string)$mevcut['baslik']);
    $indirimTipi = in_array($govde['indirimTipi'] ?? '', ['yuzde', 'tutar'], true) ? $govde['indirimTipi'] : $mevcut['indirimTipi'];
    $indirimOrani = max(0, (float)($govde['indirimOrani'] ?? $mevcut['indirimOrani']));
    $minSepetTutari = max(0, (float)($govde['minSepetTutari'] ?? $mevcut['minSepetTutari']));
    $maksimumIndirim = max(0, (float)($govde['maksimumIndirim'] ?? $mevcut['maksimumIndirim']));
    $aktif = array_key_exists('aktif', $govde) ? (bool)$govde['aktif'] : (bool)$mevcut['aktif'];
    $tekKullanimlikMi = array_key_exists('tekKullanimlikMi', $govde) ? (bool)$govde['tekKullanimlikMi'] : (bool)$mevcut['tekKullanimlikMi'];

    if ($aktif && $kod === '') {
        yanitVer(["durum" => "hata", "mesaj" => "Kampanya aktifken kupon kodu boş bırakılamaz."], 400);
    }
    if ($indirimTipi === 'yuzde' && $indirimOrani > 100) {
        yanitVer(["durum" => "hata", "mesaj" => "Yüzdelik indirim oranı %100'den büyük olamaz."], 400);
    }
    if ($aktif && $indirimOrani <= 0) {
        yanitVer(["durum" => "hata", "mesaj" => "Kampanya aktifken indirim oranı/tutarı 0'dan büyük olmalıdır."], 400);
    }

    $yeniAyar = [
        'id' => 'kupon_ayari',
        'kod' => $kod,
        'baslik' => $baslik !== '' ? $baslik : 'Vitrin İndirim Kampanyası',
        'indirimTipi' => $indirimTipi,
        'indirimOrani' => $indirimOrani,
        'minSepetTutari' => $minSepetTutari,
        'maksimumIndirim' => $maksimumIndirim,
        'aktif' => $aktif,
        'tekKullanimlikMi' => $tekKullanimlikMi,
        'guncellenme_tarihi' => date('c'),
    ];

    try {
        tabloyaKaydet($pdo, 'genel_ayarlar', 'kupon_ayari', $yeniAyar, $TABLO_SUTUNLARI);
    } catch (Throwable $e) {
        yanitVer(["durum" => "hata", "mesaj" => "Kupon ayarları veritabanına kaydedilemedi: " . $e->getMessage()], 500);
    }

    try {
        tabloyaKaydet($pdo, 'sistem_ayarlari', 'kupon_ayari', $yeniAyar, $TABLO_SUTUNLARI);
    } catch (Throwable $e2) {
        @error_log('[Kupon sistem_ayarlari senkron uyarisi] ' . $e2->getMessage());
    }

    yanitVer([
        "durum" => "basarili",
        "mesaj" => "Kupon ayarları başarıyla kaydedildi.",
        "kupon" => $yeniAyar,
    ]);
}

// 3. KUPON DOĞRULA (Müşteri Sepeti Kupon Uygulama)
if ($islem === 'kupon_dogrula') {
    $girilenKod = strtoupper(trim((string)($govde['kod'] ?? ($govde['kupon_kodu'] ?? ''))));
    $sepetTutari = max(0, (float)($govde['sepet_tutari'] ?? ($govde['tutar'] ?? 0)));
    $musteriTelefon = (string)($govde['telefon'] ?? ($govde['musteri_telefon'] ?? ''));
    $musteriId = trim((string)($govde['musteri_id'] ?? ''));

    if ($girilenKod === '') {
        yanitVer(["durum" => "hata", "mesaj" => "Lütfen geçerli bir kupon kodu giriniz."], 400);
    }

    $ayar = kuponAyariniGetirYardimci($pdo, $varsayilanKupon);
    $aktifKod = strtoupper(trim((string)($ayar['kod'] ?? '')));

    if (empty($ayar['aktif']) || $aktifKod === '') {
        yanitVer(["durum" => "hata", "mesaj" => "Bu kupon kampanyası şu anda aktif değildir."], 400);
    }

    if ($girilenKod !== $aktifKod) {
        yanitVer(["durum" => "hata", "mesaj" => "Geçersiz veya hatalı kupon kodu."], 400);
    }

    if ($sepetTutari < (float)$ayar['minSepetTutari']) {
        yanitVer([
            "durum" => "hata",
            "mesaj" => "Bu kupon en az " . number_format((float)$ayar['minSepetTutari'], 2, ',', '.') . " ₺ sepet tutarında geçerlidir."
        ], 400);
    }

    if (!empty($ayar['tekKullanimlikMi'])) {
        if ($musteriId === '' && kuponTelefonNormalize($musteriTelefon) === '') {
            yanitVer([
                "durum" => "hata",
                "mesaj" => "Bu kupon tek kullanımlıktır; uygulamak için giriş yapınız veya telefon numaranızı giriniz."
            ], 400);
        }
        if (kuponDahaOnceKullanildiMi($pdo, $girilenKod, $musteriTelefon, $musteriId)) {
            yanitVer(["durum" => "hata", "mesaj" => "Bu kupon kodunu daha önce kullandınız."], 400);
        }
    }

    $oran = max(0, (float)$ayar['indirimOrani']);
    if ($ayar['indirimTipi'] === 'tutar') {
        $indirimTutari = $oran;
    } else {
        $oran = min(100, $oran);
        $indirimTutari = ($sepetTutari * $oran) / 100;
    }

    if ((float)$ayar['maksimumIndirim'] > 0 && $indirimTutari > (float)$ayar['maksimumIndirim']) {
        $indirimTutari = (float)$ayar['maksimumIndirim'];
    }

    $indirimTutari = min($indirimTutari, $sepetTutari);
    $odenecekTutar = max(0, $sepetTutari - $indirimTutari);

    yanitVer([
        "durum" => "basarili",
        "gecerli" => true,
        "kod" => $aktifKod,
        "baslik" => $ayar['baslik'],
        "indirim_tutari" => round($indirimTutari, 2),
        "yeni_sepet_tutari" => round($odenecekTutar, 2),
        "mesaj" => "Kupon başarıyla uygulandı! " . number_format($indirimTutari, 2, ',', '.') . " ₺ indirim uygulandı."
    ]);
}

// 4. KUPON KULLAN (Yalnızca yetkili sunucu veya doğrulanmış gerçek sipariş için)
if ($islem === 'kupon_kullan') {
    $girilenKod = strtoupper(trim((string)($govde['kod'] ?? ($govde['kupon_kodu'] ?? ''))));
    $musteriTelefonHam = (string)($govde['telefon'] ?? ($govde['musteri_telefon'] ?? ''));
    $musteriTelefon = kuponTelefonNormalize($musteriTelefonHam);
    $musteriId = trim((string)($govde['musteri_id'] ?? ''));
    $siparisId = trim((string)($govde['siparis_id'] ?? ($govde['siparis_kodu'] ?? '')));

    if ($girilenKod === '') {
        yanitVer(["durum" => "hata", "mesaj" => "Kupon kodu zorunludur."], 400);
    }

    // Dışarıdan sahte kullanım kaydı ile başkasının hakkının yakılmasını engelle
    if (empty($yetkiliSunucuMu)) {
        if ($siparisId === '') {
            yanitVer(["durum" => "hata", "mesaj" => "Kupon kullanımı için geçerli sipariş kimliği gereklidir."], 403);
        }
        $siparisDogrulandi = false;
        foreach (['siparisler', 'sube_siparisleri'] as $sTablo) {
            if (!fizikselTabloVarMi($pdo, $sTablo)) continue;
            $sStmt = $pdo->prepare("SELECT * FROM `$sTablo` WHERE id = ? OR siparis_kodu = ? LIMIT 1");
            $sStmt->execute([$siparisId, $siparisId]);
            $sSatir = $sStmt->fetch(PDO::FETCH_ASSOC);
            if ($sSatir) {
                $sVeri = satirCoz($sSatir);
                $sKod = strtoupper(trim((string)($sVeri['kupon_kodu'] ?? ($sVeri['kuponKodu'] ?? ''))));
                $sMusteriId = trim((string)($sVeri['musteri_id'] ?? ($sVeri['musteri_kimligi'] ?? '')));
                $sTel = kuponTelefonNormalize($sVeri['musteri_telefon'] ?? ($sVeri['telefon'] ?? ''));
                if ($sKod === $girilenKod) {
                    $siparisDogrulandi = true;
                    $musteriId = $sMusteriId !== '' ? $sMusteriId : $musteriId;
                    $musteriTelefon = $sTel !== '' ? $sTel : $musteriTelefon;
                    $siparisId = (string)$sSatir['id'];
                    break;
                }
            }
        }
        if (!$siparisDogrulandi) {
            yanitVer(["durum" => "hata", "mesaj" => "Bu siparişle eşleşen kupon kullanımı doğrulanamadı."], 403);
        }
    }

    // Aynı sipariş için mükerrer kayıt oluşturma
    $kayitId = $siparisId !== '' ? ('kk_' . substr(hash('sha256', $siparisId . '_' . $girilenKod), 0, 24)) : ('kk_' . uniqid('', true));
    $kayit = [
        'id' => $kayitId,
        'kupon_kodu' => $girilenKod,
        'musteri_telefon' => $musteriTelefon,
        'telefon' => $musteriTelefon,
        'musteri_id' => $musteriId,
        'siparis_id' => $siparisId,
        'kullanim_tarihi' => date('c'),
    ];
    try {
        tabloyaKaydet($pdo, 'kupon_kullanimlari', $kayitId, $kayit, $TABLO_SUTUNLARI);
    } catch (Throwable $e) {
        yanitVer(["durum" => "hata", "mesaj" => "Kupon kullanım kaydı oluşturulamadı."], 500);
    }

    yanitVer(["durum" => "basarili", "mesaj" => "Kupon kullanımı işlendi."]);
}
