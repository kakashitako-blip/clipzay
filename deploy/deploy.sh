#!/bin/sh
# Deploy from the Mac: copy the source to the VPS, build there, restart. Run from the repo root.
set -e
HOST=root@161.97.124.27
APP=/srv/clipzay
rsync -az --delete --exclude node_modules --exclude .next --exclude data --exclude '.env*' --exclude .audit \
  --exclude ADMIN_LOGIN.txt --exclude .git --exclude .claude ./ "$HOST:$APP/"
ssh "$HOST" "set -e; cd $APP
  chown -R root:root $APP --from=501 2>/dev/null || true   # rsync keeps the Mac uid
  H=\$(sha256sum package-lock.json | cut -c1-64)   # reinstall only when the lockfile changed
  if [ \"\$H\" != \"\$(cat node_modules/.lockhash 2>/dev/null)\" ]; then npm ci --no-audit --no-fund 2>&1 | tail -1; echo \$H > node_modules/.lockhash; fi
  npm run build > /tmp/clipzay-build.log 2>&1 || { tail -25 /tmp/clipzay-build.log; exit 1; }
  grep -m1 Compiled /tmp/clipzay-build.log
  mkdir -p .next/cache && chown -R clipzay:clipzay .next/cache data
  chmod 700 data; chown root:clipzay .env.production.local; chmod 640 .env.production.local
  systemctl restart clipzay && sleep 3 && systemctl is-active clipzay
  curl -s -o /dev/null -w 'local %{http_code}\n' http://127.0.0.1:3030/"
