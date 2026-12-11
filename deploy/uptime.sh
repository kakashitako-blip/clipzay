#!/bin/sh
# Down-alert for shalclip.com. Run every 2 min by clipzay-uptime.timer (as root: reads /root/.clipzay-alert.env).
# Checks the public URL (Cloudflare tunnel + app) and the app directly, so the alert says which part broke.
# Alerts after 2 failed checks in a row (~4 min), once, then once more when it is back up.
ENVF=/root/.clipzay-alert.env
[ -r "$ENVF" ] && . "$ENVF"
STATE=/var/lib/clipzay-uptime
mkdir -p "$STATE"

code() { curl -s -o /dev/null -m 15 -w '%{http_code}' "$1" 2>/dev/null || true; }
PUB=$(code https://shalclip.com/login)
APP=$(code http://127.0.0.1:3030/login)

send() {
  if [ -z "$TG_BOT_TOKEN" ] || [ -z "$TG_CHAT_ID" ]; then echo "uptime: $ENVF not set up — would send: $1" >&2; return 0; fi
  curl -fsS -m 20 "https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage" \
    --data-urlencode "chat_id=${TG_CHAT_ID}" --data-urlencode "text=$1" -o /dev/null
}

FAILS=$(cat "$STATE/fails" 2>/dev/null || echo 0)
if [ "$PUB" = 200 ]; then
  if [ -f "$STATE/down" ]; then
    send "✅ ShalClip is back up ($(date '+%H:%M %Z')). Was down since $(cat "$STATE/down")."
    rm -f "$STATE/down"
  fi
  echo 0 > "$STATE/fails"
  echo "up (public $PUB, app $APP)"
  exit 0
fi

FAILS=$((FAILS + 1)); echo "$FAILS" > "$STATE/fails"
echo "check failed $FAILS (public $PUB, app $APP)"
if [ "$FAILS" -ge 2 ] && [ ! -f "$STATE/down" ]; then
  date '+%F %H:%M %Z' > "$STATE/down"
  if [ "$APP" = 200 ]; then WHERE="the app answers locally, so the Cloudflare tunnel looks broken (systemctl status clipzay-tunnel)"
  else WHERE="the app itself is not answering (systemctl status clipzay; journalctl -u clipzay -n 50)"; fi
  LOG=$(journalctl -u clipzay -n 5 --no-pager -o cat 2>/dev/null | tail -5)
  send "$(printf '🔴 ShalClip is DOWN — public %s, app %s.\n%s\n\n%s' "${PUB:-none}" "${APP:-none}" "$WHERE" "$LOG")"
fi
