#!/bin/sh
# Telegram alert for a failed ShalClip job. Wired as OnFailure=clipzay-alert@%n.service on the backup/cron units.
# Usage: alert.sh <unit-name>
# Settings (root-only file, never in git): /root/.clipzay-alert.env with
#   TG_BOT_TOKEN=<bot token>   TG_CHAT_ID=<your chat id>
UNIT="${1:-unknown unit}"
ENVF=/root/.clipzay-alert.env
[ -r "$ENVF" ] && . "$ENVF"
LOG=$(journalctl -u "$UNIT" -n 8 --no-pager -o cat 2>/dev/null | grep -v ExperimentalWarning | grep -v trace-warnings | tail -5)
MSG=$(printf '⚠️ ShalClip: %s FAILED on %s at %s\n\n%s' "$UNIT" "$(hostname)" "$(date '+%F %H:%M %Z')" "$LOG")
if [ -z "$TG_BOT_TOKEN" ] || [ -z "$TG_CHAT_ID" ]; then
  echo "alert: $ENVF not set up — would have sent: $MSG" >&2
  exit 0
fi
curl -fsS -m 20 "https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage" \
  --data-urlencode "chat_id=${TG_CHAT_ID}" --data-urlencode "text=${MSG}" -o /dev/null \
  && echo "alert sent for $UNIT"
