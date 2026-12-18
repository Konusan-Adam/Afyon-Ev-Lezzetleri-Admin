#!/usr/bin/env bash
# Afyon Ev Lezzetleri - DirectAdmin 7/24 Otomatik MySQL Yedekleme Betigi
# Kurulum: DirectAdmin > Cron Jobs > 0 3 * * * /home/KULLANICI/yedek_betikleri/cron_yedekle.sh
set -euo pipefail

# --- BURAYI DIRECTADMIN BILGILERINIZE GORE DOLDURUN ---
DB_HOST="localhost"
DB_NAME="DB_ADI_BURAYA"
DB_USER="DB_KULLANICI_BURAYA"
DB_PASS="DB_SIFRE_BURAYA"

# public_html DISINDA guvenli bir klasor secin
YEDEK_DIZINI="/home/KULLANICI/mysql_yedekleri"
SAKLAMA_GUN=30
# ------------------------------------------------------

mkdir -p "$YEDEK_DIZINI"
chmod 700 "$YEDEK_DIZINI"

TARIH=$(date -u +"%Y-%m-%d_%H-%M-%S")
ISO_TARIH=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
GECICI_DOSYA="${YEDEK_DIZINI}/.gecici_${TARIH}.sql.gz"
HEDEF_DOSYA="${YEDEK_DIZINI}/afyon_mysql_${TARIH}.sql.gz"
DURUM_DOSYASI="${YEDEK_DIZINI}/son_yedek.json"

# Atomik mysqldump: kilitlenme olmadan tum tablo + sema + tetikleyici + prosedurler
MYSQL_PWD="$DB_PASS" mysqldump \
  --host="$DB_HOST" \
  --user="$DB_USER" \
  --single-transaction \
  --quick \
  --routines \
  --triggers \
  --default-character-set=utf8mb4 \
  "$DB_NAME" | gzip -9 > "$GECICI_DOSYA"

# Gzip butunluk testi
gzip -t "$GECICI_DOSYA"

mv "$GECICI_DOSYA" "$HEDEF_DOSYA"
chmod 600 "$HEDEF_DOSYA"

BOYUT_BAYT=$(stat -c%s "$HEDEF_DOSYA")
BOYUT_KB=$(( (BOYUT_BAYT + 1023) / 1024 ))

# Eski yedekleri otomatik temizle
find "$YEDEK_DIZINI" -name "afyon_mysql_*.sql.gz" -type f -mtime +"$SAKLAMA_GUN" -delete
TOPLAM_YEDEK=$(find "$YEDEK_DIZINI" -name "afyon_mysql_*.sql.gz" -type f | wc -l | tr -d ' ')

# Durum manifesti guncelle
cat > "$DURUM_DOSYASI" <<EOF
{
  "durum": "basarili",
  "kaynak": "directadmin-cron-mysqldump",
  "dosya": "$(basename "$HEDEF_DOSYA")",
  "tarih": "${ISO_TARIH}",
  "boyut_kb": ${BOYUT_KB},
  "saklanan_yedek_sayisi": ${TOPLAM_YEDEK},
  "saklama_gun": ${SAKLAMA_GUN}
}
EOF
chmod 600 "$DURUM_DOSYASI"
echo "[OK] Yedek alindi: $(basename "$HEDEF_DOSYA") (${BOYUT_KB} KB)"
