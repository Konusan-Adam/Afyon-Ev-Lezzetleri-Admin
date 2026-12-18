<?php
/**
 * Afyon Ev Lezzetleri - DirectAdmin Guvenli Arsiv Alici (arsivle.php)
 *
 * Kurulum:
 * 1) Bu dosyayi DirectAdmin sunucunuzda ilgili subdomain altina yukleyin.
 * 2) ASAGIDAKI $GIZLI_API_ANAHTARI degerini guclu rastgele bir anahtarla degistirin.
 * 3) $ARSIV_DIZINI mutlaka public_html DISINDA olmalidir.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Api-Key');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    echo json_encode(['durum' => 'ok']);
    exit;
}

// --- BURAYI DEGISTIRIN (en az 32 karakter rastgele anahtar) ---
$GIZLI_API_ANAHTARI = getenv('AFYON_ARSIV_API_KEY') ?: 'BURAYA_GUCLU_RASTGELE_API_ANAHTARI_YAZIN';
$ARSIV_DIZINI = dirname(__DIR__) . '/arsiv_yedekleri';
$SAKLAMA_GUN = 30;
// ---------------------------------------------------------------

if (!is_string($GIZLI_API_ANAHTARI) || $GIZLI_API_ANAHTARI === '' || strpos($GIZLI_API_ANAHTARI, 'BURAYA_') === 0) {
    http_response_code(500);
    echo json_encode(['basarili' => false, 'mesaj' => 'Sunucuda API anahtari henuz tanimlanmadi.']);
    exit;
}

$gelenAnahtar = $_SERVER['HTTP_X_API_KEY'] ?? '';
if (!is_string($gelenAnahtar) || $gelenAnahtar === '' || !hash_equals($GIZLI_API_ANAHTARI, $gelenAnahtar)) {
    http_response_code(401);
    echo json_encode(['basarili' => false, 'mesaj' => 'Yetkisiz erisim: Gecersiz API anahtari.']);
    exit;
}

if (!is_dir($ARSIV_DIZINI)) {
    @mkdir($ARSIV_DIZINI, 0700, true);
}

$durumDosyasi = $ARSIV_DIZINI . '/son_arsiv.json';

// GET ?islem=durum -> son arsiv ozetini dondur
if ($_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['islem'] ?? '') === 'durum') {
    if (is_file($durumDosyasi)) {
        echo file_get_contents($durumDosyasi);
    } else {
        echo json_encode(['basarili' => true, 'mesaj' => 'Henuz arsiv kaydi yok.']);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['basarili' => false, 'mesaj' => 'Yalnizca POST desteklenir.']);
    exit;
}

$hamGovde = file_get_contents('php://input');
if (!$hamGovde || strlen($hamGovde) < 20) {
    http_response_code(400);
    echo json_encode(['basarili' => false, 'mesaj' => 'Bos veya gecersiz yedek paketi.']);
    exit;
}

$paket = json_decode($hamGovde, true);
if (!is_array($paket) || !isset($paket['veriPaketi']) || !is_array($paket['veriPaketi'])) {
    http_response_code(400);
    echo json_encode(['basarili' => false, 'mesaj' => 'Gecersiz JSON yedek semasi.']);
    exit;
}

$tarih = gmdate('Y-m-d_H-i-s');
$dosyaAdi = "afyon_arsiv_{$tarih}.json.gz";
$hedefYol = $ARSIV_DIZINI . '/' . $dosyaAdi;
$sikistirilmis = gzencode($hamGovde, 9);

if ($sikistirilmis === false || file_put_contents($hedefYol, $sikistirilmis, LOCK_EX) === false) {
    http_response_code(500);
    echo json_encode(['basarili' => false, 'mesaj' => 'Yedek dosyasi diske yazilamadi.']);
    exit;
}
@chmod($hedefYol, 0600);

// 30 gunden eski arsivleri temizle
$esik = time() - ($SAKLAMA_GUN * 86400);
foreach (glob($ARSIV_DIZINI . '/afyon_arsiv_*.json.gz') ?: [] as $eskiDosya) {
    if (filemtime($eskiDosya) < $esik) {
        @unlink($eskiDosya);
    }
}

$boyutKb = (int)ceil(strlen($sikistirilmis) / 1024);
$tabloSayisi = count($paket['veriPaketi']);
$toplamKayit = (int)($paket['toplam_kayit'] ?? 0);

$ozet = [
    'basarili' => true,
    'dosya' => $dosyaAdi,
    'tarih' => gmdate('c'),
    'boyut_kb' => $boyutKb,
    'tablo_sayisi' => $tabloSayisi,
    'toplam_kayit' => $toplamKayit,
    'mesaj' => "Arsiv kaydedildi: {$dosyaAdi} ({$boyutKb} KB)",
];

@file_put_contents($durumDosyasi, json_encode($ozet, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
@chmod($durumDosyasi, 0600);

http_response_code(200);
echo json_encode($ozet, JSON_UNESCAPED_UNICODE);
