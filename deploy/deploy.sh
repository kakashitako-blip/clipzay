#!/bin/sh
# Deploy from the Mac. Run from the repo root.
# 1. Copy the source to a side folder on the VPS (/srv/clipzay-build) and build it there, while the live site keeps
#    serving the old build. (Building inside /srv/clipzay broke pages for 30-60 s on every deploy: "This page couldn't
#    load", 2026-12-09.)
# 2. Copy the source into /srv/clipzay, swap the new .next in, restart (a few seconds).
# 3. If /login does not answer 200 within 20 s (not /: since the sign-in wall it redirects), put the old build back and restart again.
set -e
HOST=root@161.97.124.27
APP=/srv/clipzay
BUILD=/srv/clipzay-build

rsync -az --delete --exclude node_modules --exclude '.next*' --exclude data --exclude '.env*' --exclude .audit \
  --exclude ADMIN_LOGIN.txt --exclude .git --exclude .claude ./ "$HOST:$BUILD/"

ssh "$HOST" "set -e
  cd $BUILD
  chown -R root:root $BUILD --from=501 2>/dev/null || true   # rsync keeps the Mac uid
  ln -sfn $APP/.env.production.local .env.production.local     # the build sees the same env as the live app
  [ -L data ] && rm data; mkdir -p data                         # own empty data dir: Turbopack refuses links out of the project
  [ -d node_modules ] || cp -a $APP/node_modules .             # first run: start from the live install
  H=\$(sha256sum package-lock.json | cut -c1-64)                 # reinstall only when the lockfile changed
  NEW_DEPS=0
  if [ \"\$H\" != \"\$(cat node_modules/.lockhash 2>/dev/null)\" ]; then npm ci --no-audit --no-fund 2>&1 | tail -1; echo \$H > node_modules/.lockhash; NEW_DEPS=1; fi
  rm -rf .next
  npm run build > /tmp/clipzay-build.log 2>&1 || { tail -25 /tmp/clipzay-build.log; echo 'BUILD FAILED, live site untouched'; exit 1; }
  grep -m1 Compiled /tmp/clipzay-build.log

  # --- swap: from here the live folder changes ---
  rsync -a --delete --exclude node_modules --exclude '.next*' --exclude data --exclude '.env*' --exclude .audit \
    --exclude ADMIN_LOGIN.txt --exclude .git --exclude .claude $BUILD/ $APP/
  cd $APP
  [ \$NEW_DEPS = 1 ] && rsync -a --delete $BUILD/node_modules/ $APP/node_modules/
  rm -rf .next.old
  mv .next .next.old
  mv $BUILD/.next .next
  mkdir -p .next/cache && chown -R clipzay:clipzay .next/cache data
  chmod 700 data; chown root:clipzay .env.production.local; chmod 640 .env.production.local
  # ship changes to the app's own unit (e.g. worker count) with the code
  cmp -s deploy/systemd/clipzay.service /etc/systemd/system/clipzay.service || { cp deploy/systemd/clipzay.service /etc/systemd/system/; systemctl daemon-reload; echo 'clipzay.service updated'; }
  systemctl restart clipzay
  ok=0; for i in 1 2 3 4 5 6 7 8 9 10; do
    sleep 2
    [ \"\$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3030/login)\" = 200 ] && { ok=1; break; }
  done
  if [ \$ok = 1 ]; then systemctl is-active clipzay; echo 'local 200'; exit 0; fi
  echo 'NEW BUILD NOT ANSWERING: rolling back to the previous build'
  rm -rf .next.failed; mv .next .next.failed; mv .next.old .next
  systemctl restart clipzay; sleep 3; systemctl is-active clipzay
  curl -s -o /dev/null -w 'rollback local %{http_code}\n' http://127.0.0.1:3030/login
  exit 1"
