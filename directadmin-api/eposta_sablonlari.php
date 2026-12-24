<?php
/**
 * Afyon Ev Lezzetleri — E-posta HTML Şablon Modülü
 * Tüm dinamik alanlar htmlspecialchars ile güvenli şekilde kaçışlanır.
 */

function epostaMetinTemizle($deger) {
    return htmlspecialchars((string)$deger, ENT_QUOTES, 'UTF-8');
}

function epostaSarmalOlustur($baslik, $icerikHtml, $altNot = '') {
    $guvenliBaslik = epostaMetinTemizle($baslik);
    $logoUrl = 'https://afyonevlezzetleri.com.tr/marka_logosu.jpg';
    $yil = date('Y');
    $altSatir = $altNot !== ''
        ? epostaMetinTemizle($altNot)
        : 'Bu e-posta Afyon Ev Lezzetleri sistemi tarafından otomatik olarak gönderilmiştir.';

    return '<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>' . $guvenliBaslik . '</title>
</head>
<body style="margin:0;padding:0;background-color:#110514;font-family:Arial,Helvetica,sans-serif;color:#f3e8ff;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#110514;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#1f0a24;border:1px solid #521e5c;border-radius:18px;overflow:hidden;">
          <tr>
            <td align="center" style="padding:28px 24px 18px 24px;background-color:#18081c;border-bottom:1px solid #3e1646;">
              <img src="' . $logoUrl . '" alt="Afyon Ev Lezzetleri" width="76" height="76" style="display:block;border-radius:14px;border:2px solid #d97706;margin:0 auto 12px auto;" />
              <div style="font-size:20px;font-weight:900;color:#fcd34d;letter-spacing:0.3px;">' . $guvenliBaslik . '</div>
              <div style="font-size:12px;color:#c084fc;margin-top:4px;">Afyon Ev Lezzetleri</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;font-size:14px;line-height:1.6;color:#f3e8ff;">
              ' . $icerikHtml . '
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:16px 24px;background-color:#14061a;border-top:1px solid #3e1646;font-size:11px;color:#9ca3af;">
              <div>' . $altSatir . '</div>
              <div style="margin-top:6px;color:#7e22ce;">&copy; ' . $yil . ' Afyon Ev Lezzetleri — Afyonkarahisar</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>';
}

function epostaHosgeldinSablonu($adSoyad, $rolEtiketi = 'Üye') {
    $ad = epostaMetinTemizle($adSoyad ?: 'Değerli Üyemiz');
    $rol = epostaMetinTemizle($rolEtiketi ?: 'Üye');
    $icerik = '
      <p style="margin:0 0 12px 0;">Merhaba <strong>' . $ad . '</strong>,</p>
      <p style="margin:0 0 14px 0;"><strong>Afyon Ev Lezzetleri</strong> ailesine hoş geldiniz! Hesabınız <strong>' . $rol . '</strong> olarak sistemimize tanımlanmıştır.</p>
      <div style="background-color:#2d0f34;border:1px solid #6b21a8;border-radius:12px;padding:14px 16px;margin:16px 0;font-size:13px;color:#e9d5ff;">
        Bundan sonra şifre sıfırlama, sipariş özetleri, hakediş ödeme dekontları ve resmi hesap bildirimleri bu e-posta adresinize iletilecektir.
      </div>
      <p style="margin:16px 0 0 0;font-size:13px;color:#d8b4fe;">Afiyetle ve bereketli çalışmalar dileriz.</p>';
    return [
        'konu' => 'Afyon Ev Lezzetleri — Aramıza Hoş Geldiniz',
        'html' => epostaSarmalOlustur('Hoş Geldiniz!', $icerik),
    ];
}

function epostaSifreSifirlamaSablonu($adSoyad, $kod, $gecerlilikDakika = 15) {
    $ad = epostaMetinTemizle($adSoyad ?: 'Değerli Kullanıcı');
    $guvenliKod = epostaMetinTemizle($kod);
    $dakika = max(1, (int)$gecerlilikDakika);
    $icerik = '
      <p style="margin:0 0 12px 0;">Merhaba <strong>' . $ad . '</strong>,</p>
      <p style="margin:0 0 14px 0;">Hesabınız için şifre sıfırlama talebi aldık. Doğrulama kodunuz aşağıdadır:</p>
      <div style="text-align:center;background-color:#120415;border:2px dashed #f59e0b;border-radius:14px;padding:18px;margin:18px 0;">
        <span style="font-family:monospace;font-size:30px;font-weight:900;letter-spacing:8px;color:#fcd34d;">' . $guvenliKod . '</span>
      </div>
      <p style="margin:0 0 10px 0;font-size:13px;color:#e9d5ff;">Bu kod <strong>' . $dakika . ' dakika</strong> boyunca geçerlidir.</p>
      <p style="margin:0;font-size:12px;color:#fda4af;">Bu talebi siz oluşturmadıysanız bu e-postayı dikkate almayınız.</p>';
    return [
        'konu' => 'Afyon Ev Lezzetleri — Şifre Sıfırlama Kodu',
        'html' => epostaSarmalOlustur('Şifre Sıfırlama Kodu', $icerik),
    ];
}

function epostaSiparisOzetiSablonu($veri) {
    $kod = epostaMetinTemizle($veri['siparis_kodu'] ?? ($veri['id'] ?? '-'));
    $musteri = epostaMetinTemizle($veri['musteri_adi'] ?? 'Değerli Müşterimiz');
    $mutfak = epostaMetinTemizle($veri['mutfak_adi'] ?? 'Afyon Ev Lezzetleri');
    $adres = epostaMetinTemizle($veri['adres'] ?? 'Afyonkarahisar');
    $odeme = epostaMetinTemizle($veri['odeme_yontemi'] ?? '');
    $tutar = number_format((float)($veri['tutar'] ?? ($veri['toplam_tutar'] ?? 0)), 2, ',', '.');
    $hamDurum = strtolower(trim((string)($veri['durum'] ?? 'olusturuldu')));
    $durumMap = [
        'olusturuldu' => ['Siparişiniz Alındı', '#38bdf8'],
        'hazirlaniyor' => ['Siparişiniz Hazırlanıyor', '#f59e0b'],
        'teslime_hazir' => ['Siparişiniz Teslime Hazır', '#a855f7'],
        'kuryede' => ['Siparişiniz Yola Çıktı', '#38bdf8'],
        'teslim_edildi' => ['Siparişiniz Teslim Edildi', '#10b981'],
        'iptal' => ['Siparişiniz İptal Edildi', '#f43f5e'],
        'iptal_edildi' => ['Siparişiniz İptal Edildi', '#f43f5e'],
    ];
    $etiket = $durumMap[$hamDurum][0] ?? 'Sipariş Bilgilendirmesi';
    $renk = $durumMap[$hamDurum][1] ?? '#fcd34d';
    $gerekce = trim((string)($veri['iptal_gerekcesi'] ?? ''));

    $kalemHtml = '';
    if (!empty($veri['kalemler']) && is_array($veri['kalemler'])) {
        $kalemHtml .= '<div style="margin:14px 0;padding:12px 14px;background-color:#120415;border-radius:10px;border:1px solid #3e1646;">';
        $kalemHtml .= '<div style="font-size:12px;font-weight:700;color:#c084fc;margin-bottom:6px;">Sipariş Kalemleri</div>';
        foreach ($veri['kalemler'] as $k) {
            if (is_array($k)) {
                $ad = epostaMetinTemizle($k['yemek_baslik'] ?? ($k['baslik'] ?? ($k['ad'] ?? 'Ürün')));
                $adet = max(1, (int)($k['adet'] ?? 1));
                $kalemHtml .= '<div style="font-size:13px;color:#f3e8ff;padding:2px 0;">&bull; ' . $ad . ' (' . $adet . 'x)</div>';
            } else {
                $kalemHtml .= '<div style="font-size:13px;color:#f3e8ff;padding:2px 0;">&bull; ' . epostaMetinTemizle($k) . '</div>';
            }
        }
        $kalemHtml .= '</div>';
    } elseif (!empty($veri['urunler'])) {
        $kalemHtml .= '<div style="margin:14px 0;padding:12px 14px;background-color:#120415;border-radius:10px;border:1px solid #3e1646;font-size:13px;">' . epostaMetinTemizle($veri['urunler']) . '</div>';
    }

    $ekSatirlar = '';
    if ($odeme !== '') {
        $ekSatirlar .= '<tr><td style="padding:5px 0;color:#c084fc;">Ödeme:</td><td align="right" style="padding:5px 0;font-weight:700;">' . $odeme . '</td></tr>';
    }
    if ($gerekce !== '') {
        $ekSatirlar .= '<tr><td style="padding:5px 0;color:#fda4af;">Gerekçe:</td><td align="right" style="padding:5px 0;color:#fecdd3;">' . epostaMetinTemizle($gerekce) . '</td></tr>';
    }

    $icerik = '
      <p style="margin:0 0 10px 0;">Merhaba <strong>' . $musteri . '</strong>,</p>
      <div style="display:inline-block;padding:6px 12px;border-radius:8px;background-color:#120415;border:1px solid ' . $renk . ';color:' . $renk . ';font-size:12px;font-weight:700;margin-bottom:14px;">' . $etiket . '</div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;border-collapse:collapse;">
        <tr><td style="padding:5px 0;color:#c084fc;">Sipariş Kodu:</td><td align="right" style="padding:5px 0;font-family:monospace;font-weight:700;color:#fcd34d;">#' . $kod . '</td></tr>
        <tr><td style="padding:5px 0;color:#c084fc;">Mutfak / Şube:</td><td align="right" style="padding:5px 0;font-weight:700;">' . $mutfak . '</td></tr>
        <tr><td style="padding:5px 0;color:#c084fc;">Teslimat Adresi:</td><td align="right" style="padding:5px 0;">' . $adres . '</td></tr>
        ' . $ekSatirlar . '
        <tr><td style="padding:10px 0 4px 0;border-top:1px solid #3e1646;color:#f3e8ff;font-weight:700;">Toplam Tutar:</td><td align="right" style="padding:10px 0 4px 0;border-top:1px solid #3e1646;font-size:16px;font-weight:900;color:#34d399;">' . $tutar . ' &#8378;</td></tr>
      </table>
      ' . $kalemHtml;

    return [
        'konu' => "Afyon Ev Lezzetleri — #{$kod} {$etiket}",
        'html' => epostaSarmalOlustur($etiket, $icerik),
    ];
}

function epostaHakedisDekontSablonu($veri) {
    $alici = epostaMetinTemizle($veri['alici_adi'] ?? 'Değerli İş Ortağımız');
    $rol = epostaMetinTemizle($veri['rol_etiketi'] ?? 'Mutfak / Kurye');
    $tutar = number_format((float)($veri['tutar'] ?? 0), 2, ',', '.');
    $iban = epostaMetinTemizle($veri['iban'] ?? '-');
    $banka = epostaMetinTemizle($veri['banka_adi'] ?? '-');
    $not = epostaMetinTemizle($veri['dekont_notu'] ?? '');
    $parti = epostaMetinTemizle($veri['parti_no'] ?? '');
    $tarih = epostaMetinTemizle($veri['tarih'] ?? date('d.m.Y H:i'));
    $durum = strtolower(trim((string)($veri['durum'] ?? 'odendi')));
    $odendiMi = ($durum === 'odendi');
    $baslik = $odendiMi ? 'Hakediş Ödeme Dekontu' : 'Hakediş Talebi Bildirimi';
    $durumRenk = $odendiMi ? '#10b981' : '#f43f5e';
    $durumMetin = $odendiMi ? 'Ödeme Tamamlandı' : 'Talep Reddedildi';

    $ek = '';
    if ($parti !== '') {
        $ek .= '<tr><td style="padding:5px 0;color:#c084fc;">Parti No:</td><td align="right" style="padding:5px 0;font-family:monospace;">' . $parti . '</td></tr>';
    }
    if ($not !== '') {
        $ek .= '<tr><td style="padding:5px 0;color:#c084fc;">Açıklama / Dekont:</td><td align="right" style="padding:5px 0;">' . $not . '</td></tr>';
    }

    $icerik = '
      <p style="margin:0 0 10px 0;">Sayın <strong>' . $alici . '</strong> (' . $rol . '),</p>
      <div style="display:inline-block;padding:6px 12px;border-radius:8px;background-color:#120415;border:1px solid ' . $durumRenk . ';color:' . $durumRenk . ';font-size:12px;font-weight:700;margin-bottom:14px;">' . $durumMetin . '</div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;border-collapse:collapse;">
        <tr><td style="padding:5px 0;color:#c084fc;">Tarih:</td><td align="right" style="padding:5px 0;">' . $tarih . '</td></tr>
        <tr><td style="padding:5px 0;color:#c084fc;">Banka:</td><td align="right" style="padding:5px 0;">' . $banka . '</td></tr>
        <tr><td style="padding:5px 0;color:#c084fc;">IBAN:</td><td align="right" style="padding:5px 0;font-family:monospace;color:#fcd34d;">' . $iban . '</td></tr>
        ' . $ek . '
        <tr><td style="padding:10px 0 4px 0;border-top:1px solid #3e1646;font-weight:700;">Tutar:</td><td align="right" style="padding:10px 0 4px 0;border-top:1px solid #3e1646;font-size:18px;font-weight:900;color:' . $durumRenk . ';">' . $tutar . ' &#8378;</td></tr>
      </table>';

    return [
        'konu' => "Afyon Ev Lezzetleri — {$baslik} ({$tutar} TL)",
        'html' => epostaSarmalOlustur($baslik, $icerik),
    ];
}

function epostaHesapOnaySablonu($adSoyad, $rolEtiketi, $onaylandiMi, $aciklama = '') {
    $ad = epostaMetinTemizle($adSoyad ?: 'Değerli İş Ortağımız');
    $rol = epostaMetinTemizle($rolEtiketi ?: 'İş Ortağı');
    $renk = $onaylandiMi ? '#10b981' : '#f43f5e';
    $baslik = $onaylandiMi ? 'Hesabınız Onaylandı' : 'Hesap Durum Güncellemesi';
    $govdeMetni = $onaylandiMi
        ? "<strong>{$rol}</strong> hesabınız yönetim ekibimiz tarafından onaylanmıştır. Panele giriş yaparak işlemlerinize hemen başlayabilirsiniz."
        : "<strong>{$rol}</strong> hesabınızın durumu yönetim ekibimiz tarafından güncellenmiştir (askıya alındı / reddedildi).";
    $aciklamaHtml = trim((string)$aciklama) !== ''
        ? '<div style="margin-top:14px;padding:12px;border-radius:10px;background-color:#120415;border:1px solid ' . $renk . ';font-size:13px;">' . epostaMetinTemizle($aciklama) . '</div>'
        : '';

    $icerik = '
      <p style="margin:0 0 12px 0;">Merhaba <strong>' . $ad . '</strong>,</p>
      <div style="padding:12px 14px;border-radius:10px;background-color:#2d0f34;border-left:4px solid ' . $renk . ';font-size:13px;">' . $govdeMetni . '</div>
      ' . $aciklamaHtml;

    return [
        'konu' => "Afyon Ev Lezzetleri — {$baslik}",
        'html' => epostaSarmalOlustur($baslik, $icerik),
    ];
}

function epostaTestSablonu($gonderenEposta) {
    $gonderen = epostaMetinTemizle($gonderenEposta);
    $zaman = epostaMetinTemizle(date('d.m.Y H:i:s'));
    $icerik = '
      <p style="margin:0 0 12px 0;">Tebrikler! <strong>Afyon Ev Lezzetleri</strong> DirectAdmin SMTP e-posta bağlantınız başarıyla çalışıyor.</p>
      <div style="background-color:#120415;border:1px solid #10b981;border-radius:12px;padding:14px;font-size:13px;">
        <div><strong>Gönderen:</strong> ' . $gonderen . '</div>
        <div style="margin-top:6px;"><strong>Test Zamanı:</strong> ' . $zaman . '</div>
      </div>';
    return [
        'konu' => 'Afyon Ev Lezzetleri — SMTP Test E-postası',
        'html' => epostaSarmalOlustur('SMTP Bağlantısı Başarılı', $icerik),
    ];
}

function epostaGenelBildirimSablonu($baslik, $mesaj) {
    $icerik = '<p style="margin:0;white-space:pre-line;">' . epostaMetinTemizle($mesaj) . '</p>';
    return [
        'konu' => 'Afyon Ev Lezzetleri — ' . trim((string)$baslik),
        'html' => epostaSarmalOlustur($baslik, $icerik),
    ];
}

function epostaFaturaSablonu($veri) {
    $faturaNo = epostaMetinTemizle($veri['fatura_no'] ?? '-');
    $tip = strtolower(trim((string)($veri['tip'] ?? 'earsiv_fatura')));
    $tipBasliklar = [
        'earsiv_fatura' => 'E-Arşiv Satış Faturası',
        'gider_pusulasi' => 'Gider Pusulası',
        'komisyon_faturasi' => 'Komisyon Faturası',
        'kurye_makbuz' => 'Esnaf Kurye Hakediş Faturası',
        'sanal_pos_faturasi' => 'Sanal POS Komisyon Faturası',
        'iade_iptal' => 'İade / İptal Belgesi',
    ];
    $tipEtiket = $tipBasliklar[$tip] ?? 'Resmi Muhasebe Belgesi';
    $tarih = epostaMetinTemizle($veri['tarih'] ?? date('Y-m-d'));
    $durum = strtolower(trim((string)($veri['durum'] ?? 'onaylandi')));
    $iptalMi = ($durum === 'iptal');
    $ettn = trim((string)($veri['ettn'] ?? ''));
    $kesenUnvan = epostaMetinTemizle($veri['kesen_unvan'] ?? 'Afyon Ev Lezzetleri A.Ş.');
    $kesenVkn = epostaMetinTemizle($veri['kesen_vergi_no'] ?? '');
    $alanUnvan = epostaMetinTemizle($veri['alan_unvan'] ?? 'Muhatap');
    $alanVkn = epostaMetinTemizle($veri['alan_vergi_no'] ?? '');
    $vergiDairesi = epostaMetinTemizle($veri['vergi_dairesi'] ?? 'Afyonkarahisar Tınaztepe V.D.');
    $aciklama = epostaMetinTemizle($veri['aciklama'] ?? '');

    $brut = (float)($veri['tutar'] ?? 0);
    $net = (float)($veri['net_tutar'] ?? $brut);
    $kdvOran = (float)($veri['kdv_orani'] ?? 0);
    $kdvTutar = (float)($veri['kdv_tutari'] ?? 0);
    $stopajOran = (float)($veri['stopaj_orani'] ?? 0);
    $stopajTutar = (float)($veri['stopaj_tutari'] ?? 0);
    $teslimatTutar = (float)($veri['teslimat_tutari'] ?? 0);
    $yemekTutar = (float)($veri['yemek_tutari'] ?? 0);
    $yemekKdv = (float)($veri['yemek_kdv_tutari'] ?? 0);
    $teslimatKdv = (float)($veri['teslimat_kdv_tutari'] ?? 0);
    $giderPusulasiMi = ($tip === 'gider_pusulasi');
    $odenecek = $giderPusulasiMi ? $net : $brut;

    $para = function ($s) {
        return number_format((float)$s, 2, ',', '.');
    };

    $kdvSatirlari = '';
    if ($teslimatTutar > 0) {
        $kdvSatirlari .= '<tr><td style="padding:5px 0;color:#c084fc;">Yemek KDV (%10 • ' . $para($yemekTutar) . ' &#8378;):</td><td align="right" style="padding:5px 0;font-family:monospace;">' . $para($yemekKdv) . ' &#8378;</td></tr>';
        $kdvSatirlari .= '<tr><td style="padding:5px 0;color:#c084fc;">Teslimat KDV (%20 • ' . $para($teslimatTutar) . ' &#8378;):</td><td align="right" style="padding:5px 0;font-family:monospace;">' . $para($teslimatKdv) . ' &#8378;</td></tr>';
    } else {
        $kdvSatirlari .= '<tr><td style="padding:5px 0;color:#c084fc;">KDV (%' . $kdvOran . '):</td><td align="right" style="padding:5px 0;font-family:monospace;">' . $para($kdvTutar) . ' &#8378;</td></tr>';
    }
    if ($stopajTutar > 0) {
        $kdvSatirlari .= '<tr><td style="padding:5px 0;color:#fda4af;">Stopaj (%' . $stopajOran . '):</td><td align="right" style="padding:5px 0;font-family:monospace;color:#fda4af;">-' . $para($stopajTutar) . ' &#8378;</td></tr>';
    }

    $ettnSatir = (!$giderPusulasiMi && $ettn !== '')
        ? '<tr><td style="padding:5px 0;color:#c084fc;">ETTN:</td><td align="right" style="padding:5px 0;font-family:monospace;font-size:11px;color:#e9d5ff;">' . epostaMetinTemizle($ettn) . '</td></tr>'
        : '';

    $durumRozeti = $iptalMi
        ? '<div style="display:inline-block;padding:6px 12px;border-radius:8px;background-color:#2a0a12;border:1px solid #f43f5e;color:#fda4af;font-size:12px;font-weight:700;margin-bottom:14px;">İPTAL EDİLDİ</div>'
        : '<div style="display:inline-block;padding:6px 12px;border-radius:8px;background-color:#120415;border:1px solid #10b981;color:#34d399;font-size:12px;font-weight:700;margin-bottom:14px;">' . epostaMetinTemizle($tipEtiket) . '</div>';

    $icerik = $durumRozeti . '
      <div style="background-color:#120415;border:1px solid #3e1646;border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:12px;">
        <div style="margin-bottom:6px;"><span style="color:#c084fc;">Düzenleyen:</span> <strong>' . $kesenUnvan . '</strong>' . ($kesenVkn !== '' ? ' <span style="color:#9ca3af;">(' . $kesenVkn . ')</span>' : '') . '</div>
        <div style="margin-bottom:6px;"><span style="color:#c084fc;">Muhatap / Alıcı:</span> <strong>' . $alanUnvan . '</strong>' . ($alanVkn !== '' ? ' <span style="color:#9ca3af;">(' . $alanVkn . ')</span>' : '') . '</div>
        <div style="color:#9ca3af;font-size:11px;">' . $vergiDairesi . '</div>
      </div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;border-collapse:collapse;">
        <tr><td style="padding:5px 0;color:#c084fc;">Belge No:</td><td align="right" style="padding:5px 0;font-family:monospace;font-weight:700;color:#fcd34d;">' . $faturaNo . '</td></tr>
        <tr><td style="padding:5px 0;color:#c084fc;">Tarih:</td><td align="right" style="padding:5px 0;">' . $tarih . '</td></tr>
        ' . $ettnSatir . '
        <tr><td style="padding:5px 0;color:#c084fc;">' . ($giderPusulasiMi ? 'Brüt Matrah:' : 'Mal / Hizmet Matrahı:') . '</td><td align="right" style="padding:5px 0;font-family:monospace;">' . $para($giderPusulasiMi ? $brut : $net) . ' &#8378;</td></tr>
        ' . $kdvSatirlari . '
        <tr><td style="padding:10px 0 4px 0;border-top:1px solid #3e1646;font-weight:700;">' . ($giderPusulasiMi ? 'Net Ödenecek Tutar:' : 'Vergiler Dahil Toplam:') . '</td><td align="right" style="padding:10px 0 4px 0;border-top:1px solid #3e1646;font-size:18px;font-weight:900;color:#34d399;">' . $para($odenecek) . ' &#8378;</td></tr>
      </table>'
      . ($aciklama !== '' ? '<div style="margin-top:12px;padding:10px 12px;border-radius:10px;background-color:#2d0f34;font-size:12px;color:#e9d5ff;">' . $aciklama . '</div>' : '');

    return [
        'konu' => "Afyon Ev Lezzetleri — {$tipEtiket} ({$faturaNo})",
        'html' => epostaSarmalOlustur($tipEtiket, $icerik),
    ];
}
?>
