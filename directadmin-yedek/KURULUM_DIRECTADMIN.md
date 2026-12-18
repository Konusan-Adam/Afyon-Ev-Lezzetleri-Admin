# DirectAdmin 7/24 Yedekleme ve Arşiv Kurulum Rehberi

Bu klasörde iki tamamlayıcı araç vardır:

1. **`cron_yedekle.sh` (Önerilen — Asıl 7/24 Otomatik Yedek)**
   - Doğrudan sunucuda `mysqldump | gzip -9` çalıştırır.
   - **2.000 / 10.000 kayıt sınırı yoktur**; şema, veri, tetikleyici ve prosedürleri eksiksiz yedekler.
   - `gzip -t` ile dosyanın bozuk olmadığını doğrular.
   - Yedekleri `public_html` dışında saklar (`chmod 700` / `600`).
   - 30 günden eski yedekleri otomatik siler.

2. **`arsivle.php` (Panelden Tek Tıkla Manuel Arşiv)**
   - Admin panelindeki **"Şimdi DirectAdmin'e Arşiv Gönder"** butonundan gelen JSON paketini alır.
   - `X-Api-Key` doğrulaması (`hash_equals`) yapar, `.json.gz` olarak `public_html` dışına kaydeder.
   - 30 günden eski arşivleri otomatik temizler.

## Adım 1: DirectAdmin Cron Job (Günlük Otomatik MySQL Yedeği)
1. `cron_yedekle.sh` dosyasındaki `DB_NAME`, `DB_USER`, `DB_PASS` ve `KULLANICI` alanlarını doldurun.
2. Dosyayı `/home/KULLANICI/yedek_betikleri/cron_yedekle.sh` konumuna yükleyip çalıştırılabilir yapın:
   ```bash
   chmod 700 /home/KULLANICI/yedek_betikleri/cron_yedekle.sh
   ```
3. **DirectAdmin > Advanced Features > Cron Jobs** ekranından yeni görev ekleyin:
   - Dakika: `0` | Saat: `3` | Gün: `*` | Ay: `*` | Hafta Günü: `*`
   - Komut:
     ```bash
     /home/KULLANICI/yedek_betikleri/cron_yedekle.sh >/dev/null 2>&1
     ```

## Adım 2: `arsivle.php` Kurulumu (Panelden Tek Tıkla Arşiv)
1. `arsivle.php` içindeki `$GIZLI_API_ANAHTARI` değerini güçlü bir anahtarla değiştirin (ya da `AFYON_ARSIV_API_KEY` ortam değişkeni tanımlayın).
2. Dosyayı `https://yedek.pazarafyon.com.tr/arsivle.php` (veya `https://api.afyonevlezzetleri.com.tr/arsivle.php`) adresine yükleyin.
3. Patron Paneli > **Sistem, Ödeme & Site > Veritabanı & Arşiv** ekranında aynı URL ve API anahtarını girip kaydedin.

## Tek Komutla `.sql.gz` Geri Yükleme
```bash
gunzip -c /home/KULLANICI/mysql_yedekleri/afyon_mysql_YYYY-MM-DD_HH-MM-SS.sql.gz | mysql -u DB_USER -p DB_NAME
```

## Özel Alan Adı Kullanırsanız
`ARSIV_IZINLI_ALAN_ADLARI` ortam değişkenine yeni domaini virgülle ekleyin (varsayılan izinli liste: `yedek.pazarafyon.com.tr`, `api.afyonevlezzetleri.com.tr`).
