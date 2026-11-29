#!/bin/sh
# Daily consistent snapshot of the SQLite DB (keeps newest 14).
set -e
DIR=/root/clipzay/data
mkdir -p "$DIR/backups"
rm -f "$DIR/backups/clipzay-$(date +%F).db"   # VACUUM INTO refuses to overwrite; a same-day rerun would fail
node -e 'const {DatabaseSync}=require("node:sqlite");new DatabaseSync(process.argv[1]).exec(`VACUUM INTO '"'"'${process.argv[2]}'"'"'`)' "$DIR/clipzay.db" "$DIR/backups/clipzay-$(date +%F).db" 2>/dev/null
ls -1t "$DIR"/backups/clipzay-*.db | tail -n +15 | xargs -r rm -f
