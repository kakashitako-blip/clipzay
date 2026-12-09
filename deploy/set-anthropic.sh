#!/bin/sh
# Puts the Claude API key (help chat bot) into the server's env file and restarts the app.
# Run from the repo root: sh deploy/set-anthropic.sh   (the key is typed hidden and never shown or stored locally)
set -e
HOST=$(grep '^HOST=' deploy/deploy.sh | cut -d= -f2)
APP=$(grep '^APP=' deploy/deploy.sh | cut -d= -f2)
printf "Claude API key (hidden): "; stty -echo; read -r KEY; stty echo; echo
case "$KEY" in sk-ant-*) ;; *) echo "That doesn't look like a Claude API key (it starts with sk-ant-)"; exit 1;; esac
printf 'ANTHROPIC_API_KEY=%s\n' "$KEY" | ssh "$HOST" "set -e; cd $APP; f=.env.production.local
  sed -i '/^ANTHROPIC_API_KEY=/d' \$f
  [ -z \"\$(tail -c1 \$f)\" ] || echo >> \$f
  cat >> \$f
  systemctl restart clipzay && sleep 3 && systemctl is-active clipzay"
echo "Done. Open https://shalclip.com and click the orange chat button."
