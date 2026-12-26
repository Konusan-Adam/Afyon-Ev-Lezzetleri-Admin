<?php
/**
 * Afyon Ev Lezzetleri — E-posta HTML Şablon Modülü
 * Site tema paleti (#180A1A zemin, #240E2A kart, #1D0A20 başlık, #F59E0B altın vurgu)
 * ve masaüstü/mobil duyarlı (@media) yerleşim ile uyumludur.
 */

function epostaMetinTemizle($deger) {
    return htmlspecialchars((string)$deger, ENT_QUOTES, 'UTF-8');
}

function epostaSarmalOlustur($baslik, $icerikHtml, $altNot = '') {
    $guvenliBaslik = epostaMetinTemizle($baslik);
    $logoUrl = 'https://afyonevlezzetleri.com.tr/marka_logosu.jpg';
    $siteUrl = 'https://afyonevlezzetleri.com.tr';
    $yil = date('Y');
    $altSatir = $altNot !== ''
        ? epostaMetinTemizle($altNot)
        : 'Bu e-posta Afyon Ev Lezzetleri sistemi tarafından otomatik olarak gönderilmiştir.';

    return '<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>' . $guvenliBaslik . '</title>
<style type="text/css">
  body, table, td, p, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
  a { color: #FCD34D !important; text-decoration: none !important; }
  .eposta-link { color: #FCD34D !important; text-decoration: none !important; font-weight: 700; }
  @media only screen and (max-width: 640px) {
    .eposta-dis-dolgu { padding: 0 !important; }
    .eposta-kart { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; }
    .eposta-baslik-alani { padding: 22px 16px 16px 16px !important; }
    .eposta-govde-alani { padding: 20px 16px !important; }
    .eposta-alt-alani { padding: 16px !important; }
    .eposta-baslik-yazi { font-size: 19px !important; }
    .eposta-sutun { display: block !important; width: 100% !important; padding: 0 0 10px 0 !important; box-sizing: border-box !important; }
    .eposta-sutun-son { display: block !important; width: 100% !important; padding: 0 !important; box-sizing: border-box !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:#240E2A;font-family:\'Plus Jakarta Sans\',Arial,Helvetica,sans-serif;color:#FAF4EB;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="eposta-dis-dolgu" style="width:100%;background-color:#240E2A;padding:0;margin:0;">
    <tr>
      <td align="center" style="padding:0;margin:0;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="eposta-kart" style="width:100%;max-width:100%;background-color:#240E2A;border:0;border-radius:0;">
          <tr>
            <td align="center" class="eposta-baslik-alani" style="padding:30px 32px 22px 32px;background-color:#1D0A20;border-bottom:1px solid #3E1646;">
              <a href="' . $siteUrl . '" style="text-decoration:none;display:inline-block;">
                <img src="' . $logoUrl . '" alt="Afyon Ev Lezzetleri" width="80" height="80" style="display:block;border-radius:16px;border:2px solid #F59E0B;margin:0 auto 14px auto;" />
              </a>
              <div class="eposta-baslik-yazi" style="font-size:22px;font-weight:900;color:#FCD34D;letter-spacing:0.3px;line-height:1.3;">' . $guvenliBaslik . '</div>
              <div style="font-size:12px;color:#E9D5FF;margin-top:5px;letter-spacing:0.4px;">Afyon Ev Lezzetleri &bull; Yöresel Mutfaklar</div>
            </td>
          </tr>
          <tr>
            <td class="eposta-govde-alani" style="padding:28px 32px;font-size:14px;line-height:1.65;color:#FAF4EB;background-color:#240E2A;">
              ' . $icerikHtml . '
            </td>
          </tr>
          <tr>
            <td align="center" class="eposta-alt-alani" style="padding:18px 28px;background-color:#1D0A20;border-top:1px solid #3E1646;font-size:12px;color:#C4B5FD;">
              <div style="line-height:1.5;">' . $altSatir . '</div>
              <div style="margin-top:8px;color:#E9D5FF;font-weight:700;">
                &copy; ' . $yil . ' Afyon Ev Lezzetleri &mdash; Afyonkarahisar &bull;
                <a href="' . $siteUrl . '" class="eposta-link" style="color:#FCD34D;text-decoration:none;">afyonevlezzetleri.com.tr</a>
              </div>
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
      <p style="margin:0 0 12px 0;">Merhaba <strong style="color:#FCD34D;">' . $ad . '</strong>,</p>
      <p style="margin:0 0 16px 0;"><strong>Afyon Ev Lezzetleri</strong> ailesine hoş geldiniz! Hesabınız <strong>' . $rol . '</strong> olarak sistemimize tanımlanmıştır.</p>
      <div style="background-color:#1A0A1D;border:1px solid #4A1D54;border-left:4px solid #F59E0B;border-radius:12px;padding:16px 18px;margin:16px 0;font-size:13px;color:#E9D5FF;">
        Bundan sonra şifre sıfırlama, sipariş özetleri, hakediş ödeme dekontları ve resmi hesap bildirimleri bu e-posta adresinize iletilecektir.
      </div>
      <p style="margin:16px 0 0 0;font-size:13px;color:#D8B4FE;">Afiyetle ve bereketli çalışmalar dileriz.</p>';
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
      <p style="margin:0 0 12px 0;">Merhaba <strong style="color:#FCD34D;">' . $ad . '</strong>,</p>
      <p style="margin:0 0 16px 0;">Hesabınız için şifre sıfırlama talebi aldık. Doğrulama kodunuz aşağıdadır:</p>
      <div style="text-align:center;background-color:#1A0A1D;border:2px dashed #F59E0B;border-radius:14px;padding:20px;margin:18px 0;">
        <span style="font-family:monospace;font-size:32px;font-weight:900;letter-spacing:8px;color:#FCD34D;">' . $guvenliKod . '</span>
      </div>
      <p style="margin:0 0 10px 0;font-size:13px;color:#E9D5FF;">Bu kod <strong>' . $dakika . ' dakika</strong> boyunca geçerlidir.</p>
      <p style="margin:0;font-size:12px;color:#FDA4AF;">Bu talebi siz oluşturmadıysanız bu e-postayı dikkate almayınız.</p>';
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
        'teslime_hazir' => ['Siparişiniz Teslime Hazır', '#c084fc'],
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
        $kalemHtml .= '<div style="margin:16px 0 0 0;padding:14px 16px;background-color:#1A0A1D;border-radius:12px;border:1px solid #3E1646;">';
        $kalemHtml .= '<div style="font-size:12px;font-weight:700;color:#FCD34D;margin-bottom:8px;">Sipariş Kalemleri</div>';
        foreach ($veri['kalemler'] as $k) {
            if (is_array($k)) {
                $ad = epostaMetinTemizle($k['yemek_baslik'] ?? ($k['baslik'] ?? ($k['ad'] ?? 'Ürün')));
                $adet = max(1, (int)($k['adet'] ?? 1));
                $kalemHtml .= '<div style="font-size:13px;color:#FAF4EB;padding:3px 0;">&bull; ' . $ad . ' (' . $adet . 'x)</div>';
            } else {
                $kalemHtml .= '<div style="font-size:13px;color:#FAF4EB;padding:3px 0;">&bull; ' . epostaMetinTemizle($k) . '</div>';
            }
        }
        $kalemHtml .= '</div>';
    } elseif (!empty($veri['urunler'])) {
        $kalemHtml .= '<div style="margin:16px 0 0 0;padding:14px 16px;background-color:#1A0A1D;border-radius:12px;border:1px solid #3E1646;font-size:13px;color:#FAF4EB;">' . epostaMetinTemizle($veri['urunler']) . '</div>';
    }

    $ekSatirlar = '';
    if ($odeme !== '') {
        $ekSatirlar .= '<tr><td style="padding:6px 0;color:#D8B4FE;">Ödeme Yöntemi:</td><td align="right" style="padding:6px 0;font-weight:700;color:#FAF4EB;">' . $odeme . '</td></tr>';
    }
    if ($gerekce !== '') {
        $ekSatirlar .= '<tr><td style="padding:6px 0;color:#FDA4AF;">Gerekçe:</td><td align="right" style="padding:6px 0;color:#FECDD3;">' . epostaMetinTemizle($gerekce) . '</td></tr>';
    }

    $icerik = '
      <p style="margin:0 0 12px 0;">Merhaba <strong style="color:#FCD34D;">' . $musteri . '</strong>,</p>
      <div style="display:inline-block;padding:6px 14px;border-radius:10px;background-color:#1A0A1D;border:1px solid ' . $renk . ';color:' . $renk . ';font-size:12px;font-weight:700;margin-bottom:16px;">' . $etiket . '</div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:14px;">
        <tr>
          <td width="50%" class="eposta-sutun" style="padding-right:6px;vertical-align:top;">
            <div style="background-color:#1A0A1D;border:1px solid #3E1646;border-radius:12px;padding:12px 14px;">
              <div style="font-size:11px;color:#D8B4FE;margin-bottom:4px;">Sipariş Kodu</div>
              <div style="font-family:monospace;font-size:15px;font-weight:900;color:#FCD34D;">#' . $kod . '</div>
            </div>
          </td>
          <td width="50%" class="eposta-sutun-son" style="padding-left:6px;vertical-align:top;">
            <div style="background-color:#1A0A1D;border:1px solid #3E1646;border-radius:12px;padding:12px 14px;">
              <div style="font-size:11px;color:#D8B4FE;margin-bottom:4px;">Toplam Tutar</div>
              <div style="font-size:16px;font-weight:900;color:#34D399;">' . $tutar . ' &#8378;</div>
            </div>
          </td>
        </tr>
      </table>
      <div style="background-color:#1A0A1D;border:1px solid #3E1646;border-radius:12px;padding:14px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;border-collapse:collapse;">
          <tr><td style="padding:6px 0;color:#D8B4FE;">Mutfak / Şube:</td><td align="right" style="padding:6px 0;font-weight:700;color:#FAF4EB;">' . $mutfak . '</td></tr>
          <tr><td style="padding:6px 0;color:#D8B4FE;">Teslimat Adresi:</td><td align="right" style="padding:6px 0;color:#FAF4EB;">' . $adres . '</td></tr>
          ' . $ekSatirlar . '
        </table>
      </div>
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
        $ek .= '<tr><td style="padding:6px 0;color:#D8B4FE;">Parti No:</td><td align="right" style="padding:6px 0;font-family:monospace;color:#FAF4EB;">' . $parti . '</td></tr>';
    }
    if ($not !== '') {
        $ek .= '<tr><td style="padding:6px 0;color:#D8B4FE;">Açıklama / Dekont:</td><td align="right" style="padding:6px 0;color:#FAF4EB;">' . $not . '</td></tr>';
    }

    $icerik = '
      <p style="margin:0 0 12px 0;">Sayın <strong style="color:#FCD34D;">' . $alici . '</strong> (' . $rol . '),</p>
      <div style="display:inline-block;padding:6px 14px;border-radius:10px;background-color:#1A0A1D;border:1px solid ' . $durumRenk . ';color:' . $durumRenk . ';font-size:12px;font-weight:700;margin-bottom:16px;">' . $durumMetin . '</div>
      <div style="background-color:#1A0A1D;border:1px solid #3E1646;border-radius:12px;padding:14px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;border-collapse:collapse;">
          <tr><td style="padding:6px 0;color:#D8B4FE;">Tarih:</td><td align="right" style="padding:6px 0;color:#FAF4EB;">' . $tarih . '</td></tr>
          <tr><td style="padding:6px 0;color:#D8B4FE;">Banka:</td><td align="right" style="padding:6px 0;color:#FAF4EB;">' . $banka . '</td></tr>
          <tr><td style="padding:6px 0;color:#D8B4FE;">IBAN:</td><td align="right" style="padding:6px 0;font-family:monospace;color:#FCD34D;">' . $iban . '</td></tr>
          ' . $ek . '
          <tr><td style="padding:12px 0 4px 0;border-top:1px solid #3E1646;font-weight:700;color:#FAF4EB;">Ödenen Tutar:</td><td align="right" style="padding:12px 0 4px 0;border-top:1px solid #3E1646;font-size:19px;font-weight:900;color:' . $durumRenk . ';">' . $tutar . ' &#8378;</td></tr>
        </table>
      </div>';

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
        ? '<div style="margin-top:14px;padding:14px 16px;border-radius:12px;background-color:#1A0A1D;border:1px solid ' . $renk . ';font-size:13px;color:#FAF4EB;">' . epostaMetinTemizle($aciklama) . '</div>'
        : '';

    $icerik = '
      <p style="margin:0 0 12px 0;">Merhaba <strong style="color:#FCD34D;">' . $ad . '</strong>,</p>
      <div style="padding:14px 16px;border-radius:12px;background-color:#1A0A1D;border:1px solid #4A1D54;border-left:4px solid ' . $renk . ';font-size:13px;color:#E9D5FF;">' . $govdeMetni . '</div>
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
      <p style="margin:0 0 16px 0;color:#FAF4EB;">
        Tebrikler! <strong style="color:#FCD34D;">Afyon Ev Lezzetleri</strong> DirectAdmin SMTP e-posta bağlantınız sorunsuz çalışıyor.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td width="50%" class="eposta-sutun" style="padding-right:6px;vertical-align:top;">
            <div style="background-color:#1A0A1D;border:1px solid #10B981;border-radius:12px;padding:14px 16px;">
              <div style="font-size:11px;color:#D8B4FE;margin-bottom:5px;text-transform:uppercase;letter-spacing:0.4px;">Gönderen Adres</div>
              <a href="mailto:' . $gonderen . '" class="eposta-link" style="font-size:13px;font-weight:700;color:#FCD34D;text-decoration:none;word-break:break-all;">' . $gonderen . '</a>
            </div>
          </td>
          <td width="50%" class="eposta-sutun-son" style="padding-left:6px;vertical-align:top;">
            <div style="background-color:#1A0A1D;border:1px solid #4A1D54;border-radius:12px;padding:14px 16px;">
              <div style="font-size:11px;color:#D8B4FE;margin-bottom:5px;text-transform:uppercase;letter-spacing:0.4px;">Test Zamanı</div>
              <div style="font-size:13px;font-weight:700;color:#34D399;">' . $zaman . '</div>
            </div>
          </td>
        </tr>
      </table>';
    return [
        'konu' => 'Afyon Ev Lezzetleri — SMTP Test E-postası',
        'html' => epostaSarmalOlustur('SMTP Bağlantısı Başarılı', $icerik),
    ];
}

function epostaGenelBildirimSablonu($baslik, $mesaj) {
    $icerik = '
      <div style="background-color:#1A0A1D;border:1px solid #3E1646;border-radius:12px;padding:16px 18px;color:#FAF4EB;white-space:pre-line;">'
      . epostaMetinTemizle($mesaj) .
      '</div>';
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
        $kdvSatirlari .= '<tr><td style="padding:6px 0;color:#D8B4FE;">Yemek KDV (%10 &bull; ' . $para($yemekTutar) . ' &#8378;):</td><td align="right" style="padding:6px 0;font-family:monospace;color:#FAF4EB;">' . $para($yemekKdv) . ' &#8378;</td></tr>';
        $kdvSatirlari .= '<tr><td style="padding:6px 0;color:#D8B4FE;">Teslimat KDV (%20 &bull; ' . $para($teslimatTutar) . ' &#8378;):</td><td align="right" style="padding:6px 0;font-family:monospace;color:#FAF4EB;">' . $para($teslimatKdv) . ' &#8378;</td></tr>';
    } else {
        $kdvSatirlari .= '<tr><td style="padding:6px 0;color:#D8B4FE;">KDV (%' . $kdvOran . '):</td><td align="right" style="padding:6px 0;font-family:monospace;color:#FAF4EB;">' . $para($kdvTutar) . ' &#8378;</td></tr>';
    }
    if ($stopajTutar > 0) {
        $kdvSatirlari .= '<tr><td style="padding:6px 0;color:#FDA4AF;">Stopaj (%' . $stopajOran . '):</td><td align="right" style="padding:6px 0;font-family:monospace;color:#FDA4AF;">-' . $para($stopajTutar) . ' &#8378;</td></tr>';
    }

    $ettnSatir = (!$giderPusulasiMi && $ettn !== '')
        ? '<tr><td style="padding:6px 0;color:#D8B4FE;">ETTN:</td><td align="right" style="padding:6px 0;font-family:monospace;font-size:11px;color:#E9D5FF;">' . epostaMetinTemizle($ettn) . '</td></tr>'
        : '';

    $durumRozeti = $iptalMi
        ? '<div style="display:inline-block;padding:6px 14px;border-radius:10px;background-color:#2a0a12;border:1px solid #f43f5e;color:#fda4af;font-size:12px;font-weight:700;margin-bottom:16px;">İPTAL EDİLDİ</div>'
        : '<div style="display:inline-block;padding:6px 14px;border-radius:10px;background-color:#1A0A1D;border:1px solid #10b981;color:#34d399;font-size:12px;font-weight:700;margin-bottom:16px;">' . epostaMetinTemizle($tipEtiket) . '</div>';

    $icerik = $durumRozeti . '
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:14px;">
        <tr>
          <td width="50%" class="eposta-sutun" style="padding-right:6px;vertical-align:top;">
            <div style="background-color:#1A0A1D;border:1px solid #3E1646;border-radius:12px;padding:12px 14px;font-size:12px;">
              <div style="color:#D8B4FE;margin-bottom:4px;">Düzenleyen</div>
              <div style="font-weight:700;color:#FAF4EB;">' . $kesenUnvan . '</div>
              ' . ($kesenVkn !== '' ? '<div style="color:#C4B5FD;font-size:11px;margin-top:2px;">VKN: ' . $kesenVkn . '</div>' : '') . '
              <div style="color:#A78BFA;font-size:11px;margin-top:4px;">' . $vergiDairesi . '</div>
            </div>
          </td>
          <td width="50%" class="eposta-sutun-son" style="padding-left:6px;vertical-align:top;">
            <div style="background-color:#1A0A1D;border:1px solid #3E1646;border-radius:12px;padding:12px 14px;font-size:12px;">
              <div style="color:#D8B4FE;margin-bottom:4px;">Muhatap / Alıcı</div>
              <div style="font-weight:700;color:#FAF4EB;">' . $alanUnvan . '</div>
              ' . ($alanVkn !== '' ? '<div style="color:#C4B5FD;font-size:11px;margin-top:2px;">VKN/TCKN: ' . $alanVkn . '</div>' : '') . '
            </div>
          </td>
        </tr>
      </table>
      <div style="background-color:#1A0A1D;border:1px solid #3E1646;border-radius:12px;padding:14px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;border-collapse:collapse;">
          <tr><td style="padding:6px 0;color:#D8B4FE;">Belge No:</td><td align="right" style="padding:6px 0;font-family:monospace;font-weight:700;color:#FCD34D;">' . $faturaNo . '</td></tr>
          <tr><td style="padding:6px 0;color:#D8B4FE;">Tarih:</td><td align="right" style="padding:6px 0;color:#FAF4EB;">' . $tarih . '</td></tr>
          ' . $ettnSatir . '
          <tr><td style="padding:6px 0;color:#D8B4FE;">' . ($giderPusulasiMi ? 'Brüt Matrah:' : 'Mal / Hizmet Matrahı:') . '</td><td align="right" style="padding:6px 0;font-family:monospace;color:#FAF4EB;">' . $para($giderPusulasiMi ? $brut : $net) . ' &#8378;</td></tr>
          ' . $kdvSatirlari . '
          <tr><td style="padding:12px 0 4px 0;border-top:1px solid #3E1646;font-weight:700;color:#FAF4EB;">' . ($giderPusulasiMi ? 'Net Ödenecek Tutar:' : 'Vergiler Dahil Toplam:') . '</td><td align="right" style="padding:12px 0 4px 0;border-top:1px solid #3E1646;font-size:19px;font-weight:900;color:#34D399;">' . $para($odenecek) . ' &#8378;</td></tr>
        </table>
      </div>'
      . ($aciklama !== '' ? '<div style="margin-top:14px;padding:12px 14px;border-radius:12px;background-color:#2D0F34;border:1px solid #4A1D54;font-size:12px;color:#E9D5FF;">' . $aciklama . '</div>' : '');

    return [
        'konu' => "Afyon Ev Lezzetleri — {$tipEtiket} ({$faturaNo})",
        'html' => epostaSarmalOlustur($tipEtiket, $icerik),
    ];
}
?>
