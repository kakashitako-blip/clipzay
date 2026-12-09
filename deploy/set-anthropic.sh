#!/bin/sh
# Puts the Claude API key (help chat bot) into the server's env file and restarts the app.
# Run from the repo root: sh deploy/set-anthropic.sh   (the key is typed hidden and never shown or stored locally)
set -e
HOST=$(grep '^HOST=' deploy/deploy.sh | cut -d= -f2)
APP=$(grep '^APP=' deploy/deploy.sh | cut -d= -f2)
printf "Claude API key (hidden): "; stty -echo; read -r KEY; stty echo; echo
KEY=$(printf '%s' "$KEY" | tr -d '[:space:]"'"'"'')
case "$KEY" in sk-ant-api*) ;; sk-ant-admin*) echo "That is an Admin key. Create a normal API key (Console -> API keys)."; exit 1;; *) echo "That doesn't look like a Claude API key (it starts with sk-ant-api)"; exit 1;; esac
# Check the key with Anthropic before saving it (key is sent via stdin, never on the command line).
CODE=$(printf 'x-api-key: %s\nanthropic-version: 2023-06-01\n' "$KEY" | curl -s -o /dev/null -w '%{http_code}' -H @- https://api.anthropic.com/v1/models)
case "$CODE" in
  200) echo "Key works.";;
  401) echo "Anthropic says this key is invalid (401). Copy it again in full, or create a new one."; exit 1;;
  403) echo "Key is valid but blocked (403): check billing/credits in the Console."; exit 1;;
  *) echo "Couldn't check the key (HTTP $CODE). Check your internet and try again."; exit 1;;
esac
printf 'ANTHROPIC_API_KEY=%s\n' "$KEY" | ssh "$HOST" "set -e; cd $APP; f=.env.production.local
  sed -i '/^ANTHROPIC_API_KEY=/d' \$f
  [ -z \"\$(tail -c1 \$f)\" ] || echo >> \$f
  cat >> \$f
  systemctl restart clipzay && sleep 3 && systemctl is-active clipzay"
echo "Done. Open https://shalclip.com and click the orange chat button."
