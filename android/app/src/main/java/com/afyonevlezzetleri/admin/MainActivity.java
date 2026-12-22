package com.afyonevlezzetleri.admin;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class MainActivity extends Activity {

    public static final String TERCIH_DOSYASI = "afyon_patron_tercihler";
    private static final String SANAL_ALAN_ADI = "appassets.androidplatform.net";
    private static final int IZIN_ISTEK_KODU = 3401;
    private static final int PIL_AYARI_ISTEK_KODU = 3402;
    private static final int TAM_EKRAN_AYARI_ISTEK_KODU = 3403;

    private WebView webGorunumu;
    private boolean calismaZamaniIzinleriSorulduMu = false;
    private boolean pilIzinSorulduMu = false;
    private boolean tamEkranIzinSorulduMu = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                setShowWhenLocked(true);
                setTurnScreenOn(true);
            }
            getWindow().addFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                            | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                            | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
            );
        } catch (Exception ignored) {
        }

        tumZorunluIzinleriKontrolEtVeIste();

        webGorunumu = new WebView(this);
        WebSettings ayarlar = webGorunumu.getSettings();
        ayarlar.setJavaScriptEnabled(true);
        ayarlar.setDomStorageEnabled(true);
        ayarlar.setDatabaseEnabled(true);
        ayarlar.setGeolocationEnabled(true);
        ayarlar.setAllowFileAccess(false);
        ayarlar.setAllowContentAccess(true);
        ayarlar.setMediaPlaybackRequiresUserGesture(false);
        ayarlar.setSupportMultipleWindows(true);

        webGorunumu.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                try {
                    WebView.HitTestResult sonuc = view.getHitTestResult();
                    if (sonuc != null && sonuc.getExtra() != null) {
                        if (hariciBaglantiSistemdeAc(sonuc.getExtra())) {
                            return false;
                        }
                    }
                    WebView gecici = new WebView(view.getContext());
                    gecici.setWebViewClient(new WebViewClient() {
                        @Override
                        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                            if (req != null && req.getUrl() != null) {
                                hariciBaglantiSistemdeAc(req.getUrl().toString());
                            }
                            gecici.destroy();
                            return true;
                        }
                    });
                    WebView.WebViewTransport tasiyici = (WebView.WebViewTransport) resultMsg.obj;
                    tasiyici.setWebView(gecici);
                    resultMsg.sendToTarget();
                    return true;
                } catch (Exception ignored) {
                    return false;
                }
            }

            @Override
            public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
                result.confirm();
                return true;
            }

            @Override
            public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
                result.confirm();
                return true;
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> {
                    try {
                        if (request != null && guvenliKokenMi(request.getOrigin())) {
                            request.grant(request.getResources());
                        } else if (request != null) {
                            request.deny();
                        }
                    } catch (Exception ignored) {
                    }
                });
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                boolean guvenli = false;
                try {
                    guvenli = origin != null && guvenliKokenMi(Uri.parse(origin));
                } catch (Exception ignored) {
                }
                callback.invoke(origin, guvenli, false);
            }
        });

        webGorunumu.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request != null ? request.getUrl() : null;
                if (uri != null && !SANAL_ALAN_ADI.equalsIgnoreCase(uri.getHost())) {
                    return hariciBaglantiSistemdeAc(uri.toString());
                }
                return false;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null && SANAL_ALAN_ADI.equals(uri.getHost())) {
                    return yerelVarlikSun(uri.getPath());
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {
                if (view != null) {
                    view.loadUrl("https://" + SANAL_ALAN_ADI + "/index.html");
                }
                return true;
            }
        });

        webGorunumu.addJavascriptInterface(new AndroidKopru(), "AfyonAndroidKopru");
        setContentView(webGorunumu);
        webGorunumu.loadUrl("https://" + SANAL_ALAN_ADI + "/index.html");
    }

    private boolean guvenliKokenMi(Uri koken) {
        if (koken == null) return false;
        String sema = koken.getScheme();
        String alan = koken.getHost();
        if (alan == null) return false;
        if ("https".equalsIgnoreCase(sema)) {
            return SANAL_ALAN_ADI.equalsIgnoreCase(alan)
                    || "afyonevlezzetleri.com.tr".equalsIgnoreCase(alan)
                    || alan.toLowerCase().endsWith(".afyonevlezzetleri.com.tr");
        }
        return false;
    }

    private boolean hariciBaglantiSistemdeAc(String hamUrl) {
        if (hamUrl == null || hamUrl.trim().isEmpty()) return false;
        try {
            Uri uri = Uri.parse(hamUrl.trim());
            String sema = uri.getScheme() != null ? uri.getScheme().toLowerCase() : "";
            if (!"https".equals(sema) && !"http".equals(sema) && !"geo".equals(sema) && !"tel".equals(sema) && !"mailto".equals(sema)) {
                return false;
            }
            String kucuk = hamUrl.toLowerCase();
            if (kucuk.contains("google.com/maps") || kucuk.contains("maps.google.") || "geo".equals(sema)) {
                try {
                    Intent haritaIntent = new Intent(Intent.ACTION_VIEW, uri);
                    haritaIntent.setPackage("com.google.android.apps.maps");
                    haritaIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(haritaIntent);
                    return true;
                } catch (Exception ignored) {
                }
            }
            Intent genelIntent = new Intent(Intent.ACTION_VIEW, uri);
            genelIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(genelIntent);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    private void tumZorunluIzinleriKontrolEtVeIste() {
        List<String> eksikIzinler = new ArrayList<>();

        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                eksikIzinler.add(Manifest.permission.POST_NOTIFICATIONS);
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
                eksikIzinler.add(Manifest.permission.ACCESS_FINE_LOCATION);
            }
            if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
                eksikIzinler.add(Manifest.permission.ACCESS_COARSE_LOCATION);
            }
        }

        if (!eksikIzinler.isEmpty() && !calismaZamaniIzinleriSorulduMu && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            calismaZamaniIzinleriSorulduMu = true;
            try {
                requestPermissions(eksikIzinler.toArray(new String[0]), IZIN_ISTEK_KODU);
                return;
            } catch (Exception ignored) {
            }
        }

        sonrakiSistemIzniniKontrolEt();
    }

    private void sonrakiSistemIzniniKontrolEt() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !pilIzinSorulduMu) {
            pilIzinSorulduMu = true;
            try {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null && !pm.isIgnoringBatteryOptimizations(getPackageName())) {
                    Intent pilIntent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    pilIntent.setData(Uri.parse("package:" + getPackageName()));
                    startActivityForResult(pilIntent, PIL_AYARI_ISTEK_KODU);
                    return;
                }
            } catch (Exception ignored) {
            }
        }

        if (Build.VERSION.SDK_INT >= 34 && !tamEkranIzinSorulduMu) {
            tamEkranIzinSorulduMu = true;
            try {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null && !nm.canUseFullScreenIntent()) {
                    Intent tamEkranIntent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                    tamEkranIntent.setData(Uri.parse("package:" + getPackageName()));
                    startActivityForResult(tamEkranIntent, TAM_EKRAN_AYARI_ISTEK_KODU);
                }
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == IZIN_ISTEK_KODU) {
            sonrakiSistemIzniniKontrolEt();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == PIL_AYARI_ISTEK_KODU) {
            sonrakiSistemIzniniKontrolEt();
        }
    }

    private WebResourceResponse yerelVarlikSun(String hamYol) {
        String yol = (hamYol == null || "/".equals(hamYol) || hamYol.isEmpty())
                ? "index.html"
                : hamYol.startsWith("/") ? hamYol.substring(1) : hamYol;

        if (yol.contains("..")) {
            return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
        }

        if (yol.startsWith("api/")) {
            byte[] bos = "{\"hata\":\"Yerel APK icinde API sunucusu yoktur.\"}".getBytes();
            return new WebResourceResponse("application/json", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(bos));
        }

        try {
            InputStream akis;
            try {
                akis = getAssets().open("www/" + yol);
            } catch (Exception bulunamadi) {
                yol = "index.html";
                akis = getAssets().open("www/index.html");
            }
            Map<String, String> basliklar = new HashMap<>();
            basliklar.put("Access-Control-Allow-Origin", "*");
            return new WebResourceResponse(mimeTuruBelirle(yol), "utf-8", 200, "OK", basliklar, akis);
        } catch (Exception hata) {
            return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
        }
    }

    private String mimeTuruBelirle(String yol) {
        String kucuk = yol.toLowerCase();
        if (kucuk.endsWith(".html")) return "text/html";
        if (kucuk.endsWith(".js") || kucuk.endsWith(".mjs")) return "application/javascript";
        if (kucuk.endsWith(".css")) return "text/css";
        if (kucuk.endsWith(".json")) return "application/json";
        if (kucuk.endsWith(".png")) return "image/png";
        if (kucuk.endsWith(".jpg") || kucuk.endsWith(".jpeg")) return "image/jpeg";
        if (kucuk.endsWith(".svg")) return "image/svg+xml";
        if (kucuk.endsWith(".wav")) return "audio/wav";
        if (kucuk.endsWith(".mp3")) return "audio/mpeg";
        if (kucuk.endsWith(".ogg")) return "audio/ogg";
        if (kucuk.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    @Override
    protected void onResume() {
        super.onResume();
        getSharedPreferences(TERCIH_DOSYASI, MODE_PRIVATE)
                .edit()
                .putBoolean("uygulama_on_planda", true)
                .apply();
        try {
            Intent susturIntent = new Intent(this, DinleyiciServisi.class);
            susturIntent.setAction(DinleyiciServisi.EYLEM_ZIL_SUSTUR);
            startService(susturIntent);
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        try {
            Intent susturIntent = new Intent(this, DinleyiciServisi.class);
            susturIntent.setAction(DinleyiciServisi.EYLEM_ZIL_SUSTUR);
            startService(susturIntent);
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void onPause() {
        getSharedPreferences(TERCIH_DOSYASI, MODE_PRIVATE)
                .edit()
                .putBoolean("uygulama_on_planda", false)
                .apply();
        super.onPause();
    }

    @Override
    public void onBackPressed() {
        if (webGorunumu != null && webGorunumu.canGoBack()) {
            webGorunumu.goBack();
        } else {
            super.onBackPressed();
        }
    }

    private class AndroidKopru {

        @JavascriptInterface
        public void oturumAyarla(String kullaniciId, String adSoyad, String rol, String telefon, String mutfakId, String subeId) {
            SharedPreferences tercihler = getSharedPreferences(TERCIH_DOSYASI, MODE_PRIVATE);
            long simdi = System.currentTimeMillis();
            long otuzGunMs = 30L * 24L * 60L * 60L * 1000L;
            long yeniGecerlilik = simdi + otuzGunMs;

            tercihler
                    .edit()
                    .putBoolean("oturum_aktif", true)
                    .putLong("oturum_son_gecerlilik", yeniGecerlilik)
                    .putString("kullanici_id", kullaniciId != null ? kullaniciId : "")
                    .putString("ad_soyad", adSoyad != null ? adSoyad : "")
                    .putString("kullanici_rol", rol != null ? rol : "admin")
                    .putString("telefon", telefon != null ? telefon : "")
                    .putString("mutfak_id", mutfakId != null ? mutfakId : "")
                    .putString("sube_id", subeId != null ? subeId : "")
                    .apply();

            try {
                Intent servis = new Intent(MainActivity.this, DinleyiciServisi.class);
                servis.setAction(DinleyiciServisi.EYLEM_BASLAT);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    startForegroundService(servis);
                } else {
                    startService(servis);
                }
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public String aktifOturumuGetir() {
            try {
                SharedPreferences tercihler = getSharedPreferences(TERCIH_DOSYASI, MODE_PRIVATE);
                boolean aktif = tercihler.getBoolean("oturum_aktif", false);
                if (!aktif) {
                    return "{\"aktif\":false}";
                }
                long sonGecerlilik = tercihler.getLong("oturum_son_gecerlilik", 0L);
                long simdi = System.currentTimeMillis();
                if (sonGecerlilik > 0L && simdi > sonGecerlilik) {
                    return "{\"aktif\":false}";
                }
                if (sonGecerlilik <= 0L) {
                    tercihler.edit().putLong("oturum_son_gecerlilik", simdi + (30L * 24L * 60L * 60L * 1000L)).apply();
                }

                String id = tercihler.getString("kullanici_id", "");
                String adSoyad = tercihler.getString("ad_soyad", "Süper Admin (Patron)");
                String rol = tercihler.getString("kullanici_rol", "");
                String telefon = tercihler.getString("telefon", "");
                if (telefon.isEmpty() || (!"super_admin".equals(rol) && !"admin".equals(rol) && !"yonetici".equals(rol))) {
                    return "{\"aktif\":false}";
                }

                JSONObject kullanici = new JSONObject();
                kullanici.put("id", id.isEmpty() ? ("tel_" + telefon + "_" + rol) : id);
                kullanici.put("kimlik", id.isEmpty() ? ("tel_" + telefon + "_" + rol) : id);
                kullanici.put("ad_soyad", adSoyad.isEmpty() ? "Süper Admin (Patron)" : adSoyad);
                kullanici.put("telefon", telefon);
                kullanici.put("rol", rol);
                kullanici.put("isletme_adi", "Afyon Ev Lezzetleri Genel Merkez");
                kullanici.put("ilce", "Merkez");
                kullanici.put("onayli_mi", true);
                kullanici.put("onay_durumu", "onaylandi");
                kullanici.put("askida_mi", false);

                JSONObject sonuc = new JSONObject();
                sonuc.put("aktif", true);
                sonuc.put("kullanici", kullanici);
                return sonuc.toString();
            } catch (Exception e) {
                return "{\"aktif\":false}";
            }
        }

        @JavascriptInterface
        public void oturumKapat() {
            getSharedPreferences(TERCIH_DOSYASI, MODE_PRIVATE)
                    .edit()
                    .putBoolean("oturum_aktif", false)
                    .remove("oturum_son_gecerlilik")
                    .remove("kullanici_id")
                    .remove("kullanici_rol")
                    .remove("telefon")
                    .apply();

            try {
                stopService(new Intent(MainActivity.this, DinleyiciServisi.class));
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void zilAyarla(String seciliKimlik, float sesSeviyesi, String ozelSesVeriUrl) {
            float kisitliSeviye = Math.max(0.2f, Math.min(1.0f, sesSeviyesi));
            SharedPreferences.Editor duzenleyici = getSharedPreferences(TERCIH_DOSYASI, MODE_PRIVATE).edit();
            duzenleyici.putString("zil_secili_kimlik", seciliKimlik != null ? seciliKimlik : "acil_siren");
            duzenleyici.putFloat("zil_ses_seviyesi", kisitliSeviye);
            duzenleyici.apply();

            File ozelDosya = new File(getFilesDir(), "ozel_zil_sesi.audio");
            if (ozelSesVeriUrl != null && !ozelSesVeriUrl.isEmpty()) {
                try {
                    String temizBase64 = ozelSesVeriUrl.contains(",")
                            ? ozelSesVeriUrl.substring(ozelSesVeriUrl.indexOf(',') + 1)
                            : ozelSesVeriUrl;
                    byte[] ham = Base64.decode(temizBase64, Base64.DEFAULT);
                    try (FileOutputStream cikti = new FileOutputStream(ozelDosya)) {
                        cikti.write(ham);
                    }
                } catch (Exception ignored) {
                }
            }
        }

        @JavascriptInterface
        public void zilCal(String baslik, String detay, boolean kesintisiz, int sureSn) {
            try {
                Intent servis = new Intent(MainActivity.this, DinleyiciServisi.class);
                servis.setAction(DinleyiciServisi.EYLEM_ZIL_CAL);
                servis.putExtra("baslik", baslik);
                servis.putExtra("detay", detay);
                servis.putExtra("kesintisiz", kesintisiz);
                servis.putExtra("sureSn", sureSn);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    startForegroundService(servis);
                } else {
                    startService(servis);
                }
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void zilSustur() {
            try {
                Intent servis = new Intent(MainActivity.this, DinleyiciServisi.class);
                servis.setAction(DinleyiciServisi.EYLEM_ZIL_SUSTUR);
                startService(servis);
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void pilOptimizasyonuIste() {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return;
            try {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null && !pm.isIgnoringBatteryOptimizations(getPackageName())) {
                    Intent izinIntent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    izinIntent.setData(Uri.parse("package:" + getPackageName()));
                    izinIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(izinIntent);
                }
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public boolean pilKisitlamasiDurumu() {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
            try {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                return pm != null && pm.isIgnoringBatteryOptimizations(getPackageName());
            } catch (Exception ignored) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean tamEkranIzniDurumu() {
            if (Build.VERSION.SDK_INT < 34) return true;
            try {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                return nm == null || nm.canUseFullScreenIntent();
            } catch (Exception ignored) {
                return true;
            }
        }

        @JavascriptInterface
        public void tamEkranBildirimIzniIste() {
            if (Build.VERSION.SDK_INT < 34) return;
            try {
                Intent izinIntent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                izinIntent.setData(Uri.parse("package:" + getPackageName()));
                izinIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(izinIntent);
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public boolean hariciLinkAc(String url) {
            return hariciBaglantiSistemdeAc(url);
        }

        private String kuruluApkSha256Hesapla() {
            try {
                String kaynakYol = getApplicationInfo().sourceDir;
                if (kaynakYol == null || kaynakYol.isEmpty()) return "";
                MessageDigest ozet = MessageDigest.getInstance("SHA-256");
                try (FileInputStream akis = new FileInputStream(kaynakYol)) {
                    byte[] tampon = new byte[16384];
                    int okunan;
                    while ((okunan = akis.read(tampon)) != -1) {
                        ozet.update(tampon, 0, okunan);
                    }
                }
                byte[] baytlar = ozet.digest();
                StringBuilder hex = new StringBuilder(baytlar.length * 2);
                for (byte b : baytlar) {
                    hex.append(String.format("%02x", b & 0xff));
                }
                return hex.toString();
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public String uygulamaSurumu() {
            try {
                PackageInfo bilgi = getPackageManager().getPackageInfo(getPackageName(), 0);
                JSONObject json = new JSONObject();
                json.put("paketKimligi", getPackageName());
                json.put("surumKodu", Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                        ? bilgi.getLongVersionCode()
                        : bilgi.versionCode);
                json.put("surumAdi", bilgi.versionName != null ? bilgi.versionName : "1.0.0");
                json.put("rol", "admin");
                String sha256 = kuruluApkSha256Hesapla();
                if (!sha256.isEmpty()) {
                    json.put("apkSha256", sha256);
                }
                String kaynakYol = getApplicationInfo().sourceDir;
                if (kaynakYol != null && !kaynakYol.isEmpty()) {
                    json.put("apkBoyutByte", new File(kaynakYol).length());
                }
                return json.toString();
            } catch (Exception e) {
                return "{\"paketKimligi\":\"com.afyonevlezzetleri.admin\",\"surumKodu\":1,\"surumAdi\":\"1.0.0\",\"rol\":\"admin\"}";
            }
        }

        private void apkDurumBildir(String durum, String mesaj) {
            runOnUiThread(() -> {
                if (webGorunumu == null) return;
                try {
                    String detayJson = new JSONObject()
                            .put("durum", durum)
                            .put("mesaj", mesaj)
                            .toString();
                    webGorunumu.evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('afyon_apk_durum', { detail: " + detayJson + " }));",
                            null
                    );
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void apkGuncelleIndirVeKur(String indirmeUrl) {
            if (indirmeUrl == null || indirmeUrl.trim().isEmpty()) {
                apkDurumBildir("hata", "Geçerli bir APK indirme bağlantısı bulunamadı.");
                return;
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getPackageManager().canRequestPackageInstalls()) {
                apkDurumBildir("izin_gerekli", "Lütfen açılan ekrandan uygulama yükleme iznini onaylayın, ardından tekrar İndir ve Kur'a dokunun.");
                runOnUiThread(() -> {
                    try {
                        Intent izinIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
                        izinIntent.setData(Uri.parse("package:" + getPackageName()));
                        izinIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(izinIntent);
                    } catch (Exception e) {
                        apkDurumBildir("hata", "Bilinmeyen kaynak izin ekranı açılamadı.");
                    }
                });
                return;
            }

            apkDurumBildir("indiriliyor", "Güncel APK indiriliyor...");
            new Thread(() -> {
                HttpURLConnection baglanti = null;
                try {
                    File guncellemeDizini = new File(getCacheDir(), "guncelleme");
                    if (!guncellemeDizini.exists()) {
                        guncellemeDizini.mkdirs();
                    }
                    File geciciApk = new File(guncellemeDizini, "afyon-admin.apk.tmp");
                    File hedefApk = new File(guncellemeDizini, "afyon-admin.apk");

                    URL aktifUrl = new URL(indirmeUrl.trim());
                    int durumKodu = -1;
                    for (int yonlendirme = 0; yonlendirme <= 5; yonlendirme++) {
                        if (baglanti != null) {
                            baglanti.disconnect();
                        }
                        baglanti = (HttpURLConnection) aktifUrl.openConnection();
                        baglanti.setInstanceFollowRedirects(false);
                        baglanti.setConnectTimeout(15000);
                        baglanti.setReadTimeout(60000);
                        baglanti.setRequestProperty("User-Agent", "AfyonPatronUpdater/1.0");
                        baglanti.setRequestProperty("Accept", "application/octet-stream, */*");
                        baglanti.connect();

                        durumKodu = baglanti.getResponseCode();
                        if (durumKodu == HttpURLConnection.HTTP_MOVED_PERM
                                || durumKodu == HttpURLConnection.HTTP_MOVED_TEMP
                                || durumKodu == HttpURLConnection.HTTP_SEE_OTHER
                                || durumKodu == 307
                                || durumKodu == 308) {
                            String konum = baglanti.getHeaderField("Location");
                            if (konum == null || konum.isEmpty()) {
                                throw new Exception("Yönlendirme hedefi (Location) boş.");
                            }
                            aktifUrl = new URL(aktifUrl, konum);
                            continue;
                        }
                        break;
                    }

                    if (durumKodu != HttpURLConnection.HTTP_OK) {
                        throw new Exception("APK indirilemedi (HTTP " + durumKodu + ").");
                    }

                    try (InputStream giris = baglanti.getInputStream();
                         FileOutputStream cikti = new FileOutputStream(geciciApk)) {
                        byte[] tampon = new byte[16384];
                        int okunan;
                        while ((okunan = giris.read(tampon)) != -1) {
                            cikti.write(tampon, 0, okunan);
                        }
                    }

                    if (!geciciApk.exists() || geciciApk.length() < 100_000L) {
                        throw new Exception("İndirilen APK dosyası geçersiz veya eksik.");
                    }
                    if (hedefApk.exists()) {
                        hedefApk.delete();
                    }
                    if (!geciciApk.renameTo(hedefApk)) {
                        throw new Exception("İndirilen APK geçici dosyadan taşınamadı.");
                    }

                    apkDurumBildir("kurulum_baslatildi", "APK indirildi, kurulum ekranı açılıyor...");
                    runOnUiThread(() -> {
                        try {
                            Uri icerikUri = ApkDosyaSaglayici.apkUriOlustur("afyon-admin.apk");
                            Intent kurulum = new Intent(Intent.ACTION_VIEW);
                            kurulum.setDataAndType(icerikUri, "application/vnd.android.package-archive");
                            kurulum.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(kurulum);
                        } catch (Exception e) {
                            apkDurumBildir("hata", "Paket yükleyici başlatılamadı: " + e.getMessage());
                        }
                    });
                } catch (Exception e) {
                    apkDurumBildir("hata", "APK güncelleme hatası: " + (e.getMessage() != null ? e.getMessage() : "Bilinmeyen hata"));
                } finally {
                    if (baglanti != null) baglanti.disconnect();
                }
            }).start();
        }
    }
}
