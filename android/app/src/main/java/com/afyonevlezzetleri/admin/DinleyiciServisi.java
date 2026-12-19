package com.afyonevlezzetleri.admin;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class DinleyiciServisi extends Service {

    public static final String EYLEM_BASLAT = "com.afyonevlezzetleri.admin.BASLAT";
    public static final String EYLEM_DURDUR = "com.afyonevlezzetleri.admin.DURDUR";
    public static final String EYLEM_ZIL_CAL = "com.afyonevlezzetleri.admin.ZIL_CAL";
    public static final String EYLEM_ZIL_SUSTUR = "com.afyonevlezzetleri.admin.ZIL_SUSTUR";
    public static final String EYLEM_DOZE_KONTROL = "com.afyonevlezzetleri.admin.DOZE_KONTROL";

    private static final String DURUM_KANALI_ID = "afyon_servis_durum";
    private static final String ALARM_KANALI_ID = "afyon_kritik_alarm_v3";
    private static final String PREF_BILINEN_KIMLIKLER = "dinleyici_bilinen_kimlikler_v1";
    private static final int MAKS_BILINEN_KIMLIK = 250;
    private static final int SERVIS_BILDIRIM_ID = 1001;
    private static final int ALARM_BILDIRIM_ID = 2002;
    private static final int DOZE_ALARM_ISTEK_KODU = 4041;
    private static final long NORMAL_KONTROL_ARALIGI_SN = 10L;
    private static final long DOZE_KONTROL_ARALIGI_MS = 180_000L;
    private static final long MIN_KONTROL_ARASI_MS = 5_000L;
    private static final long ALARM_TEKRAR_ENGEL_MS = 5_000L;
    private static final int SORGU_LIMITI = 10;

    private static final String MARIADB_API_URL = "https://api.afyonevlezzetleri.com.tr/api.php";
    private static final String MARIADB_API_KEY = "5v2rJMA9-afyonevlezzetleri-5v2rJMA9";

    private ScheduledExecutorService zamanlayici;
    private final ExecutorService anlikKontrolHavuzu = Executors.newSingleThreadExecutor();
    private final LinkedHashSet<String> bilinenKimlikler = new LinkedHashSet<>();
    private final Set<String> ilkTaramaTamamlananTablolar = new LinkedHashSet<>();
    private final Map<String, String> sonZamanHaritasi = new HashMap<>();
    private boolean ilkTaramaTamamlandi = false;
    private boolean kimliklerDegisti = false;
    private String sonAlarmImza = "";
    private long sonAlarmZamaniMs = 0L;
    private volatile long sonKontrolZamaniMs = 0L;
    private MediaPlayer aktifOynatici;
    private PowerManager.WakeLock uyanmaKilidi;
    private PowerManager.WakeLock ekranUyandirmaKilidi;
    private final Handler anaIsParcacigi = new Handler(Looper.getMainLooper());
    private Runnable otomatikSusturmaGorevi;

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            bilinenKimlikleriYukle();
            bildirimKanallariniOlustur();
        } catch (Exception ignored) {
        }
    }

    private void bilinenKimlikleriYukle() {
        try {
            SharedPreferences tercihler = getSharedPreferences(MainActivity.TERCIH_DOSYASI, MODE_PRIVATE);
            String ham = tercihler.getString(PREF_BILINEN_KIMLIKLER, "[]");
            JSONArray dizi = new JSONArray(ham);
            bilinenKimlikler.clear();
            for (int i = 0; i < dizi.length(); i++) {
                String k = dizi.optString(i, "");
                if (!k.isEmpty()) {
                    bilinenKimlikler.add(k);
                }
            }
        } catch (Exception ignored) {
        }
    }

    private void bilinenKimlikEkle(String anahtar) {
        if (anahtar == null || anahtar.isEmpty()) return;
        if (bilinenKimlikler.contains(anahtar)) return;
        bilinenKimlikler.add(anahtar);
        while (bilinenKimlikler.size() > MAKS_BILINEN_KIMLIK) {
            Iterator<String> it = bilinenKimlikler.iterator();
            if (it.hasNext()) {
                it.next();
                it.remove();
            } else {
                break;
            }
        }
        kimliklerDegisti = true;
    }

    private void bilinenKimlikleriKaydet() {
        if (!kimliklerDegisti) return;
        kimliklerDegisti = false;
        try {
            JSONArray dizi = new JSONArray();
            for (String k : bilinenKimlikler) {
                dizi.put(k);
            }
            getSharedPreferences(MainActivity.TERCIH_DOSYASI, MODE_PRIVATE)
                    .edit()
                    .putString(PREF_BILINEN_KIMLIKLER, dizi.toString())
                    .apply();
        } catch (Exception ignored) {
        }
    }

    private void bilinenKimlikleriTemizle() {
        bilinenKimlikler.clear();
        ilkTaramaTamamlananTablolar.clear();
        kimliklerDegisti = false;
        try {
            getSharedPreferences(MainActivity.TERCIH_DOSYASI, MODE_PRIVATE)
                    .edit()
                    .remove(PREF_BILINEN_KIMLIKLER)
                    .apply();
        } catch (Exception ignored) {
        }
    }

    private boolean foregroundOlarakSabitle() {
        try {
            Notification bildirim = durumBildirimiOlustur();
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(SERVIS_BILDIRIM_ID, bildirim, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
            } else {
                startForeground(SERVIS_BILDIRIM_ID, bildirim);
            }
            return true;
        } catch (Exception hata) {
            try {
                stopSelf();
            } catch (Exception ignored) {
            }
            return false;
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String eylem = intent != null ? intent.getAction() : EYLEM_BASLAT;

        if (EYLEM_DURDUR.equals(eylem)) {
            dozeKontrolunuIptalEt();
            zilSustur();
            sonZamanHaritasi.clear();
            bilinenKimlikleriTemizle();
            ilkTaramaTamamlandi = false;
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    stopForeground(STOP_FOREGROUND_REMOVE);
                } else {
                    stopForeground(true);
                }
            } catch (Exception ignored) {
            }
            stopSelf();
            return START_NOT_STICKY;
        }

        if (EYLEM_ZIL_SUSTUR.equals(eylem)) {
            zilSustur();
            return START_STICKY;
        }

        if (!foregroundOlarakSabitle()) {
            return START_NOT_STICKY;
        }

        if (EYLEM_ZIL_CAL.equals(eylem) && intent != null) {
            String baslik = intent.getStringExtra("baslik");
            String detay = intent.getStringExtra("detay");
            boolean kesintisiz = intent.getBooleanExtra("kesintisiz", true);
            int sureSn = intent.getIntExtra("sureSn", 20);
            olayiBildirVeCal(
                    baslik != null ? baslik : "Acil İşlem",
                    detay != null ? detay : "Yeni kritik olay bekliyor.",
                    kesintisiz,
                    sureSn,
                    true
            );
            return START_STICKY;
        }

        SharedPreferences tercihler = getSharedPreferences(MainActivity.TERCIH_DOSYASI, MODE_PRIVATE);
        if (!tercihler.getBoolean("oturum_aktif", false)) {
            dozeKontrolunuIptalEt();
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    stopForeground(STOP_FOREGROUND_REMOVE);
                } else {
                    stopForeground(true);
                }
            } catch (Exception ignored) {
            }
            stopSelf();
            return START_NOT_STICKY;
        }

        dinlemeyiBaslat();
        dozeKontrolunuPlanla();

        if (EYLEM_DOZE_KONTROL.equals(eylem)) {
            anlikKontrolHavuzu.execute(this::mariaDbKontrolEt);
        }

        return START_STICKY;
    }

    private void dinlemeyiBaslat() {
        if (zamanlayici != null && !zamanlayici.isShutdown()) {
            return;
        }
        zamanlayici = Executors.newSingleThreadScheduledExecutor();
        zamanlayici.scheduleWithFixedDelay(this::mariaDbKontrolEt, 5, NORMAL_KONTROL_ARALIGI_SN, TimeUnit.SECONDS);
    }

    private PendingIntent dozeKontrolPendingOlustur() {
        Intent kontrolIntent = new Intent(this, DinleyiciServisi.class);
        kontrolIntent.setAction(EYLEM_DOZE_KONTROL);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return PendingIntent.getForegroundService(this, DOZE_ALARM_ISTEK_KODU, kontrolIntent, flags);
        }
        return PendingIntent.getService(this, DOZE_ALARM_ISTEK_KODU, kontrolIntent, flags);
    }

    private void dozeKontrolunuPlanla() {
        try {
            AlarmManager alarmYoneticisi = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
            if (alarmYoneticisi == null) return;
            long tetikZamani = SystemClock.elapsedRealtime() + DOZE_KONTROL_ARALIGI_MS;
            PendingIntent pending = dozeKontrolPendingOlustur();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmYoneticisi.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, tetikZamani, pending);
            } else {
                alarmYoneticisi.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, tetikZamani, pending);
            }
        } catch (Exception ignored) {
        }
    }

    private void dozeKontrolunuIptalEt() {
        try {
            AlarmManager alarmYoneticisi = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
            if (alarmYoneticisi != null) {
                alarmYoneticisi.cancel(dozeKontrolPendingOlustur());
            }
        } catch (Exception ignored) {
        }
    }

    private synchronized void mariaDbKontrolEt() {
        PowerManager.WakeLock taramaKilidi = null;
        try {
            SharedPreferences tercihler = getSharedPreferences(MainActivity.TERCIH_DOSYASI, MODE_PRIVATE);
            boolean oturumAktif = tercihler.getBoolean("oturum_aktif", false);
            if (!oturumAktif) return;

            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            boolean onPlanda = tercihler.getBoolean("uygulama_on_planda", false);
            boolean ekranAcik = pm != null && pm.isInteractive();

            // Uygulama ekrani acikken WebView canli yoklamasi zaten aktif; cift sorgu atma
            if (ilkTaramaTamamlandi && onPlanda && ekranAcik) {
                return;
            }

            long simdiMs = SystemClock.elapsedRealtime();
            if (ilkTaramaTamamlandi && sonKontrolZamaniMs > 0L && (simdiMs - sonKontrolZamaniMs) < MIN_KONTROL_ARASI_MS) {
                return;
            }
            sonKontrolZamaniMs = simdiMs;

            if (pm != null) {
                taramaKilidi = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "AfyonPatron::TaramaKilidi");
                taramaKilidi.acquire(10_000L);
            }

            String rol = tercihler.getString("kullanici_rol", "admin");
            String temizRol = rol != null ? rol.trim().toLowerCase() : "admin";
            String subeId = tercihler.getString("sube_id", "");
            String mutfakId = tercihler.getString("mutfak_id", "");
            String kullaniciId = tercihler.getString("kullanici_id", "");

            if (temizRol.contains("sube")) {
                aktifSiparisleriDenetle("sube_siparisleri", kullaniciId, mutfakId, subeId, temizRol);
            } else if (temizRol.contains("mutfak") || temizRol.contains("restoran")) {
                aktifSiparisleriDenetle("siparisler", kullaniciId, mutfakId, subeId, temizRol);
            } else if ("kurye".equals(temizRol)) {
                aktifSiparisleriDenetle("siparisler", kullaniciId, mutfakId, subeId, temizRol);
                aktifSiparisleriDenetle("sube_siparisleri", kullaniciId, mutfakId, subeId, temizRol);
            } else {
                aktifSiparisleriDenetle("siparisler", kullaniciId, mutfakId, subeId, temizRol);
                aktifSiparisleriDenetle("sube_siparisleri", kullaniciId, mutfakId, subeId, temizRol);
                kacirilanSiparisleriDenetle();
                bildirimleriDenetle();
            }

            if (!ilkTaramaTamamlandi && !ilkTaramaTamamlananTablolar.isEmpty()) {
                ilkTaramaTamamlandi = true;
            }
            bilinenKimlikleriKaydet();
        } catch (Exception ignored) {
        } finally {
            if (taramaKilidi != null && taramaKilidi.isHeld()) {
                try {
                    taramaKilidi.release();
                } catch (Exception ignored) {
                }
            }
        }
    }

    private String aktifSiparisUrlOlustur(
            String tablo,
            String kullaniciId,
            String mutfakId,
            String subeId,
            String rol,
            int maks
    ) throws Exception {
        StringBuilder url = new StringBuilder(MARIADB_API_URL)
                .append("?islem=aktif_siparisler_getir")
                .append("&koleksiyon=").append(URLEncoder.encode(tablo, "UTF-8"));

        String sonZaman = ilkTaramaTamamlananTablolar.contains(tablo) ? sonZamanHaritasi.get(tablo) : null;
        if (sonZaman != null && !sonZaman.isEmpty()) {
            url.append("&son_zaman=").append(URLEncoder.encode(sonZaman, "UTF-8"));
        }

        if (rol != null && (rol.contains("mutfak") || rol.contains("restoran"))) {
            String hedefMutfakId = (mutfakId != null && !mutfakId.isEmpty()) ? mutfakId : kullaniciId;
            if (hedefMutfakId != null && !hedefMutfakId.isEmpty()) {
                url.append("&mutfak_id=").append(URLEncoder.encode(hedefMutfakId, "UTF-8"));
            }
        } else if (rol != null && rol.contains("sube")) {
            if (subeId != null && !subeId.isEmpty()) {
                url.append("&sube_id=").append(URLEncoder.encode(subeId, "UTF-8"));
            }
        } else if ("kurye".equals(rol)) {
            if (kullaniciId != null && !kullaniciId.isEmpty()) {
                url.append("&kurye_id=").append(URLEncoder.encode(kullaniciId, "UTF-8"));
            }
        }

        if (maks > 0) {
            url.append("&maks=").append(maks);
        }
        return url.toString();
    }

    private void aktifSiparisleriDenetle(String tablo, String kullaniciId, String mutfakId, String subeId, String rol) {
        HttpURLConnection baglanti = null;
        try {
            URL url = new URL(aktifSiparisUrlOlustur(tablo, kullaniciId, mutfakId, subeId, rol, SORGU_LIMITI));
            baglanti = (HttpURLConnection) url.openConnection();
            baglanti.setRequestMethod("GET");
            baglanti.setConnectTimeout(6000);
            baglanti.setReadTimeout(6000);
            baglanti.setRequestProperty("Accept", "application/json");
            baglanti.setRequestProperty("X-Api-Key", MARIADB_API_KEY);

            if (baglanti.getResponseCode() != 200) return;

            StringBuilder yanit = new StringBuilder();
            try (BufferedReader okuyucu = new BufferedReader(
                    new InputStreamReader(baglanti.getInputStream(), StandardCharsets.UTF_8))) {
                String satir;
                while ((satir = okuyucu.readLine()) != null) {
                    yanit.append(satir);
                }
            }

            String yanitStr = yanit.toString().trim();
            JSONArray sonuclar = null;
            if (yanitStr.startsWith("[")) {
                sonuclar = new JSONArray(yanitStr);
            } else if (yanitStr.startsWith("{")) {
                JSONObject kok = new JSONObject(yanitStr);
                String sunucuZamani = kok.optString("sunucu_zamani", kok.optString("son_zaman", ""));
                if (!sunucuZamani.isEmpty()) {
                    sonZamanHaritasi.put(tablo, sunucuZamani);
                }
                if (ilkTaramaTamamlananTablolar.contains(tablo) && kok.has("degisiklik_var") && !kok.optBoolean("degisiklik_var", true)) {
                    return;
                }
                sonuclar = kok.optJSONArray("veriler");
                if (sonuclar == null && "sube_siparisleri".equals(tablo)) {
                    sonuclar = kok.optJSONArray("sube_siparisleri");
                }
                if (sonuclar == null) {
                    sonuclar = kok.optJSONArray("siparisler");
                }
            }
            if (sonuclar == null) return;

            boolean tabloIlkTarama = !ilkTaramaTamamlananTablolar.contains(tablo);
            boolean tetiklendi = false;
            for (int i = 0; i < sonuclar.length(); i++) {
                JSONObject s = sonuclar.optJSONObject(i);
                if (s == null) continue;

                String id = s.optString("id", "");
                if (id.isEmpty()) continue;
                String durum = s.optString("durum", "yeni").toLowerCase();
                boolean iptal = durum.contains("iptal");

                String anahtar;
                boolean uygun = false;
                String kod = s.optString("siparis_kodu", s.optString("siparis_no", id));
                String musteri = s.optString("musteri_adi", "");
                String baslik = "Yeni Sipariş: #" + kod;
                String detay = (musteri.isEmpty() ? "" : musteri + " • ") + "Durum: " + durum;

                if ("kurye".equals(rol)) {
                    String kuryeId = s.optString("kurye_id", "");
                    boolean havuzda = "hazir".equals(durum) || "teslime_hazir".equals(durum) || "kurye_bekliyor".equals(durum);
                    boolean banaAtandi = !kullaniciId.isEmpty() && kullaniciId.equals(kuryeId);
                    if (iptal) {
                        anahtar = "siparis:" + tablo + ":" + id + ":iptal";
                        uygun = true;
                        baslik = "Sipariş İptal Edildi: #" + kod;
                    } else if (banaAtandi) {
                        anahtar = "siparis:" + tablo + ":" + id + ":atandi";
                        uygun = !("teslim_edildi".equals(durum) || "tamamlandi".equals(durum));
                        baslik = "Size Sipariş Atandı: #" + kod;
                    } else if (havuzda) {
                        anahtar = "siparis:" + tablo + ":" + id + ":havuz";
                        uygun = true;
                        baslik = "Teslime Hazır Sipariş: #" + kod;
                    } else {
                        anahtar = "siparis:" + tablo + ":" + id + ":diger";
                        uygun = false;
                    }
                } else {
                    // Ara durum geçişlerinde (onaylandi/hazirlaniyor/hazir/yolda) tekrar tekrar çalmayı önle
                    anahtar = iptal
                            ? "siparis:" + tablo + ":" + id + ":iptal"
                            : "siparis:" + tablo + ":" + id;
                    if (iptal) {
                        baslik = "Sipariş İptal Edildi: #" + kod;
                    }
                    if (rol.contains("sube")) {
                        String kayitSubeId = s.optString("sube_id", "");
                        if (subeId.isEmpty() || subeId.equals(kayitSubeId)) {
                            uygun = !("teslim_edildi".equals(durum) || "tamamlandi".equals(durum));
                        }
                    } else if (rol.contains("mutfak") || rol.contains("restoran")) {
                        String kayitMutfakId = s.optString("mutfak_id", "");
                        String hedefMutfakId = !mutfakId.isEmpty() ? mutfakId : kullaniciId;
                        if (hedefMutfakId.isEmpty() || hedefMutfakId.equals(kayitMutfakId)) {
                            uygun = !("teslim_edildi".equals(durum) || "tamamlandi".equals(durum));
                        }
                    } else {
                        uygun = !("teslim_edildi".equals(durum) || "tamamlandi".equals(durum));
                    }
                }

                if (tabloIlkTarama) {
                    bilinenKimlikEkle(anahtar);
                    continue;
                }

                if (bilinenKimlikler.contains(anahtar)) continue;
                bilinenKimlikEkle(anahtar);

                if (!uygun || tetiklendi) continue;

                olayiBildirVeCal(baslik, detay, false, 15, false);
                tetiklendi = true;
            }
            ilkTaramaTamamlananTablolar.add(tablo);
        } catch (Exception ignored) {
        } finally {
            if (baglanti != null) baglanti.disconnect();
        }
    }

    private void kacirilanSiparisleriDenetle() {
        HttpURLConnection baglanti = null;
        try {
            URL url = new URL(MARIADB_API_URL + "?islem=koleksiyon_getir&koleksiyon=kacirilan_siparisler&maks=20");
            baglanti = (HttpURLConnection) url.openConnection();
            baglanti.setRequestMethod("GET");
            baglanti.setConnectTimeout(6000);
            baglanti.setReadTimeout(6000);
            baglanti.setRequestProperty("Accept", "application/json");
            baglanti.setRequestProperty("X-Api-Key", MARIADB_API_KEY);

            if (baglanti.getResponseCode() != 200) return;

            StringBuilder yanit = new StringBuilder();
            try (BufferedReader okuyucu = new BufferedReader(
                    new InputStreamReader(baglanti.getInputStream(), StandardCharsets.UTF_8))) {
                String satir;
                while ((satir = okuyucu.readLine()) != null) {
                    yanit.append(satir);
                }
            }

            JSONObject kok = new JSONObject(yanit.toString().trim());
            JSONArray sonuclar = kok.optJSONArray("veriler");
            if (sonuclar == null) return;

            boolean kacirilanIlkTarama = !ilkTaramaTamamlananTablolar.contains("kacirilan_siparisler");
            int yeniKacirilanSayisi = 0;
            String sonBaslik = "";
            String sonDetay = "";

            for (int i = 0; i < sonuclar.length(); i++) {
                JSONObject k = sonuclar.optJSONObject(i);
                if (k == null) continue;
                String id = k.optString("id", "");
                if (id.isEmpty()) continue;
                String durum = k.optString("durum", "yeni").toLowerCase();
                if (!"yeni".equals(durum) && !durum.isEmpty()) continue;

                String anahtar = "kacirilan:" + id;
                if (kacirilanIlkTarama) {
                    bilinenKimlikEkle(anahtar);
                    continue;
                }
                if (bilinenKimlikler.contains(anahtar)) continue;
                bilinenKimlikEkle(anahtar);

                yeniKacirilanSayisi++;
                String musteri = k.optString("musteri_adi", "Müşteri");
                double tutar = k.optDouble("toplam_tutar", 0.0);
                sonBaslik = "Kaçırılan Sıcak Sipariş Talebi!";
                sonDetay = musteri + " • Sepet: ₺" + String.format(java.util.Locale.US, "%.2f", tutar);
            }

            ilkTaramaTamamlananTablolar.add("kacirilan_siparisler");

            if (yeniKacirilanSayisi > 0) {
                if (yeniKacirilanSayisi > 1) {
                    sonBaslik = yeniKacirilanSayisi + " Yeni Kaçırılan Sipariş!";
                }
                olayiBildirVeCal(sonBaslik, sonDetay, false, 15, false);
            }
        } catch (Exception ignored) {
        } finally {
            if (baglanti != null) baglanti.disconnect();
        }
    }

    private void bildirimleriDenetle() {
        HttpURLConnection baglanti = null;
        try {
            URL url = new URL(aktifSiparisUrlOlustur("patron_bildirimleri", "", "", "", "admin", 20));
            baglanti = (HttpURLConnection) url.openConnection();
            baglanti.setRequestMethod("GET");
            baglanti.setConnectTimeout(6000);
            baglanti.setReadTimeout(6000);
            baglanti.setRequestProperty("Accept", "application/json");
            baglanti.setRequestProperty("X-Api-Key", MARIADB_API_KEY);

            if (baglanti.getResponseCode() != 200) return;

            StringBuilder yanit = new StringBuilder();
            try (BufferedReader okuyucu = new BufferedReader(
                    new InputStreamReader(baglanti.getInputStream(), StandardCharsets.UTF_8))) {
                String satir;
                while ((satir = okuyucu.readLine()) != null) {
                    yanit.append(satir);
                }
            }

            String yanitStr = yanit.toString().trim();
            JSONArray sonuclar = null;
            if (yanitStr.startsWith("[")) {
                sonuclar = new JSONArray(yanitStr);
            } else if (yanitStr.startsWith("{")) {
                JSONObject kok = new JSONObject(yanitStr);
                String sunucuZamani = kok.optString("sunucu_zamani", kok.optString("son_zaman", ""));
                if (!sunucuZamani.isEmpty()) {
                    sonZamanHaritasi.put("patron_bildirimleri", sunucuZamani);
                }
                if (ilkTaramaTamamlananTablolar.contains("patron_bildirimleri") && kok.has("degisiklik_var") && !kok.optBoolean("degisiklik_var", true)) {
                    return;
                }
                sonuclar = kok.optJSONArray("veriler");
                if (sonuclar == null) {
                    sonuclar = kok.optJSONArray("patron_bildirimleri");
                }
                if (sonuclar == null) {
                    sonuclar = kok.optJSONArray("bildirimler");
                }
            }
            if (sonuclar == null) return;

            boolean bildirimIlkTarama = !ilkTaramaTamamlananTablolar.contains("patron_bildirimleri");
            int yeniBildirimSayisi = 0;
            String sonBaslik = "";
            String sonDetay = "";

            for (int i = 0; i < sonuclar.length(); i++) {
                JSONObject b = sonuclar.optJSONObject(i);
                if (b == null) continue;
                String id = b.optString("id", "");
                if (id.isEmpty()) continue;
                boolean okundu = b.optBoolean("okundu_mu", false);
                if (okundu) continue;

                String anahtar = "bildirim:" + id;
                if (bildirimIlkTarama) {
                    bilinenKimlikEkle(anahtar);
                    continue;
                }
                if (bilinenKimlikler.contains(anahtar)) continue;
                bilinenKimlikEkle(anahtar);

                yeniBildirimSayisi++;
                sonBaslik = b.optString("baslik", "Afyon Patron Kritik Bildirim");
                sonDetay = b.optString("detay", "Yeni bir patron uyarısı alındı.");
            }

            ilkTaramaTamamlananTablolar.add("patron_bildirimleri");

            if (yeniBildirimSayisi > 0) {
                if (yeniBildirimSayisi > 1) {
                    sonBaslik = yeniBildirimSayisi + " Yeni Bildirim!";
                }
                olayiBildirVeCal(sonBaslik, sonDetay, false, 15, false);
            }
        } catch (Exception ignored) {
        } finally {
            if (baglanti != null) baglanti.disconnect();
        }
    }

    private void olayiBildirVeCal(String baslik, String detay, boolean kesintisiz, int sureSn, boolean zorlaCal) {
        SharedPreferences tercihler = getSharedPreferences(MainActivity.TERCIH_DOSYASI, MODE_PRIVATE);
        boolean onPlanda = tercihler.getBoolean("uygulama_on_planda", false);
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        boolean ekranAcik = pm != null && pm.isInteractive();

        // Ekran acik ve uygulama on plandaysa cift ses olmamasi icin sesi WebView calar
        if (!zorlaCal && onPlanda && ekranAcik) {
            return;
        }

        String imza = (baslik != null ? baslik : "") + "|" + (detay != null ? detay : "");
        long simdiMs = SystemClock.elapsedRealtime();
        if (!zorlaCal && imza.equals(sonAlarmImza) && (simdiMs - sonAlarmZamaniMs) < ALARM_TEKRAR_ENGEL_MS) {
            return;
        }
        sonAlarmImza = imza;
        sonAlarmZamaniMs = simdiMs;

        ekraniUyandir();
        tamEkranBildirimGoster(baslik, detay);
        alarmSesiniCal(kesintisiz, sureSn);
        titresimCal();
    }

    @SuppressWarnings("deprecation")
    private void ekraniUyandir() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm == null || pm.isInteractive()) return;
            if (ekranUyandirmaKilidi != null && ekranUyandirmaKilidi.isHeld()) {
                ekranUyandirmaKilidi.release();
            }
            ekranUyandirmaKilidi = pm.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK
                            | PowerManager.ACQUIRE_CAUSES_WAKEUP
                            | PowerManager.ON_AFTER_RELEASE,
                    "AfyonPatron::EkranUyandir"
            );
            ekranUyandirmaKilidi.acquire(15_000L);
        } catch (Exception ignored) {
        }
    }

    private void alarmSesiniCal(boolean kesintisiz, int sureSn) {
        anaIsParcacigi.post(() -> {
            zilSustur();
            try {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    uyanmaKilidi = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "AfyonPatron::AlarmKilidi");
                    uyanmaKilidi.acquire(Math.max(10, sureSn) * 1000L);
                }

                SharedPreferences tercihler = getSharedPreferences(MainActivity.TERCIH_DOSYASI, MODE_PRIVATE);
                String seciliKimlik = tercihler.getString("zil_secili_kimlik", "acil_siren");
                float sesSeviyesi = Math.max(0.2f, Math.min(1.0f, tercihler.getFloat("zil_ses_seviyesi", 0.9f)));

                MediaPlayer oynatici = new MediaPlayer();
                AudioAttributes nitelikler = new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build();
                oynatici.setAudioAttributes(nitelikler);

                boolean kaynakAyarlandi = false;
                File ozelDosya = new File(getFilesDir(), "ozel_zil_sesi.audio");
                if ("ozel".equals(seciliKimlik) && ozelDosya.exists() && ozelDosya.length() > 0) {
                    oynatici.setDataSource(ozelDosya.getAbsolutePath());
                    kaynakAyarlandi = true;
                } else {
                    int rawId = getResources().getIdentifier(seciliKimlik, "raw", getPackageName());
                    if (rawId == 0) {
                        rawId = getResources().getIdentifier("acil_siren", "raw", getPackageName());
                    }
                    if (rawId != 0) {
                        Uri uri = Uri.parse("android.resource://" + getPackageName() + "/" + rawId);
                        oynatici.setDataSource(this, uri);
                        kaynakAyarlandi = true;
                    }
                }

                if (!kaynakAyarlandi) {
                    Uri sistemAlarmi = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
                    if (sistemAlarmi == null) {
                        sistemAlarmi = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                    }
                    if (sistemAlarmi != null) {
                        oynatici.setDataSource(this, sistemAlarmi);
                        kaynakAyarlandi = true;
                    }
                }

                if (!kaynakAyarlandi) {
                    oynatici.release();
                    return;
                }

                oynatici.setLooping(kesintisiz);
                oynatici.setVolume(sesSeviyesi, sesSeviyesi);
                oynatici.prepare();
                oynatici.start();
                aktifOynatici = oynatici;

                int kisitSure = Math.max(5, Math.min(120, sureSn));
                otomatikSusturmaGorevi = this::zilSustur;
                anaIsParcacigi.postDelayed(otomatikSusturmaGorevi, kisitSure * 1000L);
            } catch (Exception ignored) {
            }
        });
    }

    private void zilSustur() {
        if (otomatikSusturmaGorevi != null) {
            anaIsParcacigi.removeCallbacks(otomatikSusturmaGorevi);
            otomatikSusturmaGorevi = null;
        }
        if (aktifOynatici != null) {
            try {
                if (aktifOynatici.isPlaying()) aktifOynatici.stop();
                aktifOynatici.release();
            } catch (Exception ignored) {
            }
            aktifOynatici = null;
        }
        if (uyanmaKilidi != null && uyanmaKilidi.isHeld()) {
            try {
                uyanmaKilidi.release();
            } catch (Exception ignored) {
            }
            uyanmaKilidi = null;
        }
        if (ekranUyandirmaKilidi != null && ekranUyandirmaKilidi.isHeld()) {
            try {
                ekranUyandirmaKilidi.release();
            } catch (Exception ignored) {
            }
            ekranUyandirmaKilidi = null;
        }
    }

    @SuppressWarnings("deprecation")
    private void titresimCal() {
        Vibrator titresim = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        if (titresim == null || !titresim.hasVibrator()) return;
        long[] desen = new long[]{0, 450, 200, 450, 200, 600};
        AudioAttributes alarmNitelik = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            titresim.vibrate(VibrationEffect.createWaveform(desen, -1), alarmNitelik);
        } else {
            titresim.vibrate(desen, -1, alarmNitelik);
        }
    }

    private void tamEkranBildirimGoster(String baslik, String detay) {
        Intent acIntent = new Intent(this, MainActivity.class);
        acIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent icerikIntent = PendingIntent.getActivity(this, 0, acIntent, flags);

        Intent susturIntent = new Intent(this, DinleyiciServisi.class);
        susturIntent.setAction(EYLEM_ZIL_SUSTUR);
        PendingIntent susturPending = PendingIntent.getService(this, 1, susturIntent, flags);

        Notification.Builder kurucu = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, ALARM_KANALI_ID)
                : new Notification.Builder(this);

        kurucu.setContentTitle(baslik)
                .setContentText(detay)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setCategory(Notification.CATEGORY_ALARM)
                .setPriority(Notification.PRIORITY_MAX)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setContentIntent(icerikIntent)
                .setFullScreenIntent(icerikIntent, true)
                .addAction(new Notification.Action.Builder(
                        android.R.drawable.ic_media_pause,
                        "Zili Sustur",
                        susturPending
                ).build());

        NotificationManager yonetici = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (yonetici != null) {
            try {
                yonetici.notify(ALARM_BILDIRIM_ID, kurucu.build());
            } catch (Exception ignored) {
            }
        }
    }

    private Notification durumBildirimiOlustur() {
        Intent acIntent = new Intent(this, MainActivity.class);
        PendingIntent pending = PendingIntent.getActivity(
                this, 0, acIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification.Builder kurucu = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, DURUM_KANALI_ID)
                : new Notification.Builder(this);

        return kurucu
                .setContentTitle("Afyon Patron Canlı Dinleme Aktif")
                .setContentText("Yeni sipariş ve kritik işlemler arka planda dinleniyor.")
                .setSmallIcon(android.R.drawable.ic_popup_sync)
                .setOngoing(true)
                .setContentIntent(pending)
                .build();
    }

    private void bildirimKanallariniOlustur() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager yonetici = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (yonetici == null) return;

        NotificationChannel durumKanali = new NotificationChannel(
                DURUM_KANALI_ID,
                "Arka Plan Bağlantı Durumu",
                NotificationManager.IMPORTANCE_LOW
        );
        yonetici.createNotificationChannel(durumKanali);

        NotificationChannel alarmKanali = new NotificationChannel(
                ALARM_KANALI_ID,
                "Acil Sipariş ve Kritik Alarmlar",
                NotificationManager.IMPORTANCE_HIGH
        );
        alarmKanali.enableVibration(true);
        alarmKanali.enableLights(true);
        alarmKanali.setBypassDnd(true);
        alarmKanali.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);

        // Sistem kanali sessiz birakilir; secilen zil/siren sesi dogrudan MediaPlayer ile tek sefer calar
        alarmKanali.setSound(null, null);
        yonetici.createNotificationChannel(alarmKanali);
    }

    @Override
    public void onDestroy() {
        dozeKontrolunuIptalEt();
        zilSustur();
        if (zamanlayici != null) {
            zamanlayici.shutdownNow();
        }
        anlikKontrolHavuzu.shutdownNow();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
