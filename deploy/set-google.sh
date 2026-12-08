#!/bin/sh
# Puts the Google OAuth client into the server's env file and restarts the app.
# Run from the repo root: sh deploy/set-google.sh   (the secret is typed hidden and never shown or stored locally)
set -e
HOST=$(grep '^HOST=' deploy/deploy.sh | cut -d= -f2)
APP=$(grep '^APP=' deploy/deploy.sh | cut -d= -f2)
printf "Google Client ID: "; read -r GID
printf "Google Client Secret (hidden): "; stty -echo; read -r GSECRET; stty echo; echo
case "$GID" in *.apps.googleusercontent.com) ;; *) echo "That doesn't look like a Client ID (should end in .apps.googleusercontent.com)"; exit 1;; esac
[ -n "$GSECRET" ] || { echo "Secret is empty"; exit 1; }
printf 'GOOGLE_CLIENT_ID=%s\nGOOGLE_CLIENT_SECRET=%s\n' "$GID" "$GSECRET" | ssh "$HOST" "set -e; cd $APP; f=.env.production.local
  sed -i '/^GOOGLE_CLIENT_ID=/d; /^GOOGLE_CLIENT_SECRET=/d' \$f
  [ -z \"\$(tail -c1 \$f)\" ] || echo >> \$f
  cat >> \$f
  systemctl restart clipzay && sleep 3 && systemctl is-active clipzay"
echo "Done. Open https://shalclip.com/login - the Google button should be there."
