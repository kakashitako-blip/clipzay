#!/bin/sh
# Daily OFF-SITE backup → Cloudflare R2 (bucket shalclip-backups), runs right after backup.sh.
# Uploads one encrypted archive: a consistent DB snapshot + clippers' proof uploads + the watch recordings.
# Encrypted on the VPS before upload (AES-256, key = BACKUP_PASS in /root/.shalclip-backup.env; a copy of the
# passphrase is kept OFF the VPS too — without it the archives can't be opened). Keeps 30 days in R2.
#
# Restore:
#   rclone copy r2:shalclip-backups/daily/shalclip-YYYY-MM-DD.tar.gz.enc .
#   openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass pass:'<BACKUP_PASS>' -in shalclip-YYYY-MM-DD.tar.gz.enc | tar xz
#   → clipzay.db + uploads/ ; stop clipzay, copy clipzay.db into data/ (delete the old -wal/-shm), start clipzay.
set -e
. /root/.shalclip-backup.env          # BACKUP_PASS, R2 remote is configured in rclone.conf as "r2"
export RCLONE_CONFIG=/root/.config/rclone/rclone.conf   # explicit: systemd runs this with the clipzay user's HOME
DIR=/srv/clipzay/data
DAY=$(date +%F)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

# today's consistent snapshot from backup.sh (which runs as the clipzay user, so root never opens the live DB
# and can't leave root-owned -wal/-shm files the app can't write)
cp "$DIR/backups/clipzay-$DAY.db" "$TMP/clipzay.db"
cp -r "$DIR/uploads" "$TMP/uploads"
rm -rf "$TMP/uploads/ugc"   # UGC video files (up to 90 MB each) would blow up every daily archive; brands download theirs
cp "$DIR"/watch.* "$TMP/" 2>/dev/null || true

tar -C "$TMP" -czf - clipzay.db uploads $(cd "$TMP" && ls watch.* 2>/dev/null) \
  | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:BACKUP_PASS -out "$TMP/shalclip-$DAY.tar.gz.enc"

rclone copyto "$TMP/shalclip-$DAY.tar.gz.enc" "r2:shalclip-backups/daily/shalclip-$DAY.tar.gz.enc" --s3-no-check-bucket
rclone delete r2:shalclip-backups/daily --min-age 30d --s3-no-check-bucket
echo "offsite backup ok: shalclip-$DAY.tar.gz.enc ($(du -h "$TMP/shalclip-$DAY.tar.gz.enc" | cut -f1))"
