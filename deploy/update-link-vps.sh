#!/bin/sh
# Points https://kakashitako-blip.github.io/clipzay/ at the current Cloudflare quick-tunnel URL.
# Runs on the VPS every 2 min (clipzay-link.timer) with a gh-pages deploy key.
# Only pushes when the tunnel URL changed.
set -e

DIR=/root/clipzay-link
export GIT_SSH_COMMAND="ssh -i /root/.ssh/clipzay_pages -o IdentitiesOnly=yes"
REPO=git@github.com:kakashitako-blip/clipzay.git

# only look at the CURRENT tunnel run, so an old URL is never picked up
INV=$(systemctl show -p InvocationID --value clipzay-tunnel)
URL=$(journalctl --no-pager _SYSTEMD_INVOCATION_ID="$INV" | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | tail -1)
[ -n "$URL" ] || exit 0   # tunnel still starting; try next run

if [ ! -d "$DIR/.git" ]; then
  rm -rf "$DIR"
  if git ls-remote --exit-code --heads "$REPO" gh-pages >/dev/null 2>&1; then
    git clone -q --branch gh-pages --depth 1 "$REPO" "$DIR"
  else
    mkdir -p "$DIR" && git -C "$DIR" init -q -b gh-pages && git -C "$DIR" remote add origin "$REPO"
  fi
fi
cd "$DIR"
git config user.name "ShalClip VPS"
git config user.email "clipzay-vps@users.noreply.github.com"
git pull -q origin gh-pages 2>/dev/null || true
grep -q "$URL" index.html 2>/dev/null && grep -q "forwarder v3" index.html && { echo "already -> $URL"; exit 0; }

page() {
cat <<HTML
<!doctype html>
<html lang="my">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ShalClip — Myanmar clipping marketplace</title>
<meta name="description" content="Streamers and brands pay Myanmar clippers per 1,000 views on TikTok, Facebook and YouTube. KBZPay / WavePay payouts.">
<meta property="og:title" content="ShalClip — view တိုင်းအတွက် ငွေရယူပါ">
<meta property="og:description" content="Streamers and brands pay Myanmar clippers per 1,000 views on TikTok, Facebook and YouTube.">
<meta property="og:type" content="website">
<noscript><meta http-equiv="refresh" content="0;url=$URL"></noscript>
<!-- forwarder v3 -->
<script>
  // Browsers/GitHub may cache this page for 10 min, so re-read the newest copy (cache-busted) before forwarding.
  var T = "$URL";
  var p = location.pathname.replace(/^\/clipzay/, "") || "/";
  function go(t) { location.replace(t + p + location.search + location.hash); }
  fetch("/clipzay/index.html?t=" + Date.now(), { cache: "no-store" })
    .then(function (r) { return r.text(); })
    .then(function (h) { var m = h.match(/var T = "(https:[^"]+)"/); go(m ? m[1] : T); })
    .catch(function () { go(T); });
  setTimeout(function () { go(T); }, 4000);
</script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b0f;color:#f3f2f7;font-family:system-ui,sans-serif}a{color:#c8ff3e}</style>
</head>
<body><p>ShalClip ဖွင့်နေပါတယ်… <a href="$URL">Open ShalClip</a></p></body>
</html>
HTML
}
page > index.html
page > 404.html   # deep links like /clipzay/campaigns/3 forward too
touch .nojekyll
git add -A
git commit -q -m "Point to $URL"
git push -q origin gh-pages
echo "link -> $URL"
