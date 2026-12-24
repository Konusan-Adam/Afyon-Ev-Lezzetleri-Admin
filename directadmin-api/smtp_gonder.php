<?php
/**
 * Afyon Ev Lezzetleri — Bağımsız DirectAdmin SMTP Gönderim Modülü
 * Ek program veya Composer paketi gerektirmez; SSL (465) ve STARTTLS (587) destekler.
 */

require_once __DIR__ . '/eposta_sablonlari.php';

function epostaGecerliMi($eposta) {
    $temiz = trim((string)$eposta);
    return $temiz !== '' && strlen($temiz) <= 160 && (bool)filter_var($temiz, FILTER_VALIDATE_EMAIL);
}

function smtpAyarlariniGetir($pdo) {
    $varsayilan = [
        'aktif_mi' => true,
        'sunucu' => getenv('SMTP_HOST') ?: '',
        'port' => (int)(getenv('SMTP_PORT') ?: 465),
        'guvenlik' => strtolower((string)(getenv('SMTP_GUVENLIK') ?: 'ssl')),
        'kullanici' => getenv('SMTP_KULLANICI') ?: '',
        'sifre' => getenv('SMTP_SIFRE') ?: '',
        'gonderen_adi' => getenv('SMTP_GONDEREN_ADI') ?: 'Afyon Ev Lezzetleri',
        'gonderen_eposta' => getenv('SMTP_GONDEREN_EPOSTA') ?: (getenv('SMTP_KULLANICI') ?: ''),
        'guncellenme_tarihi' => '',
    ];

    try {
        $stmt = $pdo->prepare("SELECT * FROM `sistem_ayarlari` WHERE id = 'smtp_ayarlari' LIMIT 1");
        $stmt->execute();
        $satir = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($satir && function_exists('satirCoz')) {
            $kayit = satirCoz($satir);
            if (is_array($kayit)) {
                $varsayilan['aktif_mi'] = array_key_exists('aktif_mi', $kayit)
                    ? ($kayit['aktif_mi'] === true || $kayit['aktif_mi'] === 1 || $kayit['aktif_mi'] === '1')
                    : true;
                if (!empty($kayit['sunucu'])) $varsayilan['sunucu'] = trim((string)$kayit['sunucu']);
                if (!empty($kayit['port'])) $varsayilan['port'] = max(1, min(65535, (int)$kayit['port']));
                if (!empty($kayit['guvenlik'])) {
                    $g = strtolower(trim((string)$kayit['guvenlik']));
                    if (in_array($g, ['ssl', 'tls', 'yok'], true)) $varsayilan['guvenlik'] = $g;
                }
                if (isset($kayit['kullanici']) && trim((string)$kayit['kullanici']) !== '') {
                    $varsayilan['kullanici'] = trim((string)$kayit['kullanici']);
                }
                if (isset($kayit['sifre']) && (string)$kayit['sifre'] !== '') {
                    $varsayilan['sifre'] = (string)$kayit['sifre'];
                }
                if (!empty($kayit['gonderen_adi'])) $varsayilan['gonderen_adi'] = trim((string)$kayit['gonderen_adi']);
                if (!empty($kayit['gonderen_eposta'])) $varsayilan['gonderen_eposta'] = trim((string)$kayit['gonderen_eposta']);
                if (!empty($kayit['guncellenme_tarihi'])) $varsayilan['guncellenme_tarihi'] = (string)$kayit['guncellenme_tarihi'];
            }
        }
    } catch (Throwable $e) {}

    if ($varsayilan['gonderen_eposta'] === '' && $varsayilan['kullanici'] !== '') {
        $varsayilan['gonderen_eposta'] = $varsayilan['kullanici'];
    }
    return $varsayilan;
}

function smtpAyarlariniMaskeliGetir($pdo) {
    $ayar = smtpAyarlariniGetir($pdo);
    $sifreVar = $ayar['sifre'] !== '';
    unset($ayar['sifre']);
    $ayar['sifre_tanimli_mi'] = $sifreVar;
    $ayar['hazir_mi'] = ($ayar['sunucu'] !== '' && $ayar['kullanici'] !== '' && $sifreVar && epostaGecerliMi($ayar['gonderen_eposta']));
    return $ayar;
}

function smtpYanitOku($soket) {
    $tam = '';
    while (!feof($soket)) {
        $satir = fgets($soket, 1024);
        if ($satir === false) break;
        $tam .= $satir;
        if (isset($satir[3]) && $satir[3] === ' ') break;
    }
    return $tam;
}

function smtpKomutGonder($soket, $komut, $beklenenKodlar) {
    fwrite($soket, $komut . "\r\n");
    $yanit = smtpYanitOku($soket);
    $kod = (int)substr(trim($yanit), 0, 3);
    if (!in_array($kod, $beklenenKodlar, true)) {
        return ['ok' => false, 'yanit' => trim($yanit)];
    }
    return ['ok' => true, 'yanit' => trim($yanit)];
}

function smtpBaslikKodla($metin) {
    return '=?UTF-8?B?' . base64_encode((string)$metin) . '?=';
}

function smtpEpostaGonder($pdo, $aliciEposta, $konu, $htmlGovde, $aliciAdi = '') {
    $hedef = trim((string)$aliciEposta);
    if (!epostaGecerliMi($hedef)) {
        return ['basarili' => false, 'mesaj' => 'Geçersiz alıcı e-posta adresi.'];
    }

    $ayar = smtpAyarlariniGetir($pdo);
    if (!$ayar['aktif_mi']) {
        return ['basarili' => false, 'mesaj' => 'E-posta (SMTP) sistemi şu an pasif durumda.'];
    }
    if ($ayar['sunucu'] === '' || $ayar['kullanici'] === '' || $ayar['sifre'] === '') {
        return ['basarili' => false, 'mesaj' => 'SMTP ayarları eksik (sunucu, kullanıcı veya şifre tanımlı değil).'];
    }
    if (!epostaGecerliMi($ayar['gonderen_eposta'])) {
        return ['basarili' => false, 'mesaj' => 'Gönderen e-posta adresi geçersiz.'];
    }

    $sunucu = $ayar['sunucu'];
    $port = (int)$ayar['port'];
    $guvenlik = $ayar['guvenlik'];
    $adres = ($guvenlik === 'ssl' ? 'ssl://' : 'tcp://') . $sunucu . ':' . $port;

    $baglam = stream_context_create([
        'ssl' => [
            'verify_peer' => true,
            'verify_peer_name' => true,
            'allow_self_signed' => true,
        ],
    ]);

    $hataNo = 0;
    $hataMetin = '';
    $soket = @stream_socket_client($adres, $hataNo, $hataMetin, 8, STREAM_CLIENT_CONNECT, $baglam);
    if (!$soket) {
        return ['basarili' => false, 'mesaj' => "SMTP sunucusuna bağlanılamadı ({$sunucu}:{$port}): {$hataMetin}"];
    }

    stream_set_timeout($soket, 8);
    try {
        $karsilama = smtpYanitOku($soket);
        if ((int)substr(trim($karsilama), 0, 3) !== 220) {
            return ['basarili' => false, 'mesaj' => 'SMTP karşılama hatası: ' . trim($karsilama)];
        }

        $ehloHost = preg_replace('/[^a-zA-Z0-9.-]/', '', (string)($_SERVER['HTTP_HOST'] ?? 'afyonevlezzetleri.com.tr')) ?: 'afyonevlezzetleri.com.tr';
        $r = smtpKomutGonder($soket, "EHLO {$ehloHost}", [250]);
        if (!$r['ok']) {
            return ['basarili' => false, 'mesaj' => 'SMTP EHLO hatası: ' . $r['yanit']];
        }

        if ($guvenlik === 'tls') {
            $r = smtpKomutGonder($soket, 'STARTTLS', [220]);
            if (!$r['ok']) {
                return ['basarili' => false, 'mesaj' => 'SMTP STARTTLS başlatılamadı: ' . $r['yanit']];
            }
            $kriptoOk = @stream_socket_enable_crypto($soket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
            if (!$kriptoOk) {
                return ['basarili' => false, 'mesaj' => 'SMTP TLS şifreleme kurulamadı.'];
            }
            $r = smtpKomutGonder($soket, "EHLO {$ehloHost}", [250]);
            if (!$r['ok']) {
                return ['basarili' => false, 'mesaj' => 'SMTP TLS sonrası EHLO hatası: ' . $r['yanit']];
            }
        }

        $r = smtpKomutGonder($soket, 'AUTH LOGIN', [334]);
        if (!$r['ok']) {
            return ['basarili' => false, 'mesaj' => 'SMTP kimlik doğrulama başlatılamadı: ' . $r['yanit']];
        }
        $r = smtpKomutGonder($soket, base64_encode($ayar['kullanici']), [334]);
        if (!$r['ok']) {
            return ['basarili' => false, 'mesaj' => 'SMTP kullanıcı adı reddedildi.'];
        }
        $r = smtpKomutGonder($soket, base64_encode($ayar['sifre']), [235]);
        if (!$r['ok']) {
            return ['basarili' => false, 'mesaj' => 'SMTP şifresi hatalı veya giriş reddedildi.'];
        }

        $r = smtpKomutGonder($soket, "MAIL FROM:<{$ayar['gonderen_eposta']}>", [250]);
        if (!$r['ok']) {
            return ['basarili' => false, 'mesaj' => 'SMTP MAIL FROM hatası: ' . $r['yanit']];
        }
        $r = smtpKomutGonder($soket, "RCPT TO:<{$hedef}>", [250, 251]);
        if (!$r['ok']) {
            return ['basarili' => false, 'mesaj' => 'SMTP alıcı adresi reddedildi: ' . $r['yanit']];
        }
        $r = smtpKomutGonder($soket, 'DATA', [354]);
        if (!$r['ok']) {
            return ['basarili' => false, 'mesaj' => 'SMTP DATA hatası: ' . $r['yanit']];
        }

        $gonderenSatir = smtpBaslikKodla($ayar['gonderen_adi']) . " <{$ayar['gonderen_eposta']}>";
        $aliciSatir = $aliciAdi !== '' ? smtpBaslikKodla($aliciAdi) . " <{$hedef}>" : "<{$hedef}>";
        $duzMetin = trim(html_entity_decode(strip_tags(str_replace(['<br>', '<br/>', '<br />', '</p>', '</tr>'], "\n", $htmlGovde)), ENT_QUOTES, 'UTF-8'));
        $sinir = 'afy_' . md5(uniqid((string)mt_rand(), true));
        $alanAdi = substr(strrchr($ayar['gonderen_eposta'], '@'), 1) ?: 'afyonevlezzetleri.com.tr';

        $basliklar = [
            "Date: " . date('r'),
            "From: {$gonderenSatir}",
            "To: {$aliciSatir}",
            "Reply-To: <{$ayar['gonderen_eposta']}>",
            "Subject: " . smtpBaslikKodla($konu),
            "Message-ID: <" . uniqid('afy-', true) . "@{$alanAdi}>",
            "MIME-Version: 1.0",
            "Content-Type: multipart/alternative; boundary=\"{$sinir}\"",
        ];

        $govde = "--{$sinir}\r\n"
            . "Content-Type: text/plain; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($duzMetin)) . "\r\n"
            . "--{$sinir}\r\n"
            . "Content-Type: text/html; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($htmlGovde)) . "\r\n"
            . "--{$sinir}--\r\n";

        $mesajTam = implode("\r\n", $basliklar) . "\r\n\r\n" . $govde;
        $mesajTam = preg_replace('/^\./m', '..', $mesajTam);

        fwrite($soket, $mesajTam . "\r\n.\r\n");
        $sonYanit = smtpYanitOku($soket);
        $sonKod = (int)substr(trim($sonYanit), 0, 3);
        @fwrite($soket, "QUIT\r\n");

        if ($sonKod !== 250) {
            return ['basarili' => false, 'mesaj' => 'E-posta gönderimi onaylanmadı: ' . trim($sonYanit)];
        }
        return ['basarili' => true, 'mesaj' => 'E-posta başarıyla gönderildi.'];
    } finally {
        @fclose($soket);
    }
}

function kullaniciEpostaBul($pdo, $hedefId = '', $telefon = '') {
    try {
        $id = trim((string)$hedefId);
        if ($id !== '') {
            $stmt = $pdo->prepare("SELECT * FROM `kullanicilar` WHERE id = ? LIMIT 1");
            $stmt->execute([$id]);
            $satir = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($satir) {
                $veri = function_exists('satirCoz') ? satirCoz($satir) : $satir;
                if (!empty($veri['eposta']) && epostaGecerliMi($veri['eposta'])) {
                    return trim((string)$veri['eposta']);
                }
            }
            $mStmt = $pdo->prepare("SELECT * FROM `mutfaklar` WHERE id = ? LIMIT 1");
            $mStmt->execute([$id]);
            $mSatir = $mStmt->fetch(PDO::FETCH_ASSOC);
            if ($mSatir) {
                $mVeri = function_exists('satirCoz') ? satirCoz($mSatir) : $mSatir;
                if (!empty($mVeri['eposta']) && epostaGecerliMi($mVeri['eposta'])) {
                    return trim((string)$mVeri['eposta']);
                }
            }
        }

        $rakam = preg_replace('/\D/', '', (string)$telefon);
        $onHane = strlen($rakam) >= 10 ? substr($rakam, -10) : $rakam;
        if ($onHane !== '') {
            $onBir = '0' . $onHane;
            $tStmt = $pdo->prepare("SELECT * FROM `kullanicilar` WHERE `telefon` IN (?, ?) LIMIT 5");
            $tStmt->execute([$onBir, $onHane]);
            while ($satir = $tStmt->fetch(PDO::FETCH_ASSOC)) {
                $veri = function_exists('satirCoz') ? satirCoz($satir) : $satir;
                if (!empty($veri['eposta']) && epostaGecerliMi($veri['eposta'])) {
                    return trim((string)$veri['eposta']);
                }
            }
        }
    } catch (Throwable $e) {}
    return '';
}

function sablonlaEpostaOlustur($sablon, $veri) {
    switch ($sablon) {
        case 'hosgeldin':
            return epostaHosgeldinSablonu($veri['ad_soyad'] ?? '', $veri['rol_etiketi'] ?? 'Üye');
        case 'sifre_sifirlama':
            return epostaSifreSifirlamaSablonu(
                $veri['ad_soyad'] ?? '',
                $veri['kod'] ?? '',
                $veri['gecerlilik_dakika'] ?? 15
            );
        case 'siparis_ozeti':
            return epostaSiparisOzetiSablonu($veri);
        case 'hakedis_dekont':
            return epostaHakedisDekontSablonu($veri);
        case 'hesap_onay':
            return epostaHesapOnaySablonu(
                $veri['ad_soyad'] ?? '',
                $veri['rol_etiketi'] ?? 'İş Ortağı',
                !empty($veri['onaylandi_mi']),
                $veri['aciklama'] ?? ''
            );
        case 'fatura':
            return epostaFaturaSablonu($veri);
        case 'test':
            return epostaTestSablonu($veri['gonderen_eposta'] ?? 'DirectAdmin SMTP');
        default:
            return epostaGenelBildirimSablonu($veri['baslik'] ?? 'Bildirim', $veri['mesaj'] ?? '');
    }
}
?>
