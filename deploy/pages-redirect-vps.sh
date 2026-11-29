#!/bin/sh
# One-time: turns https://kakashitako-blip.github.io/clipzay/ into a permanent redirect to https://shalclip.com
# (keeps path, query and hash, so old shared links and deep links still land on the right page).
# Replaces the old quick-tunnel forwarder (update-link-vps.sh / clipzay-link.timer), retired 2026-11-29.
set -e
DIR=/root/clipzay-link
export GIT_SSH_COMMAND="ssh -i /root/.ssh/clipzay_pages -o IdentitiesOnly=yes"
cd "$DIR"
git fetch -q origin gh-pages && git reset -q --hard origin/gh-pages

page() {
cat <<'EOF'
<!doctype html>
<html lang="my"><head><meta charset="utf-8">
<title>ShalClip — Myanmar clipping marketplace</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta property="og:title" content="ShalClip — view တိုင်းအတွက် ငွေရယူပါ">
<link rel="canonical" href="https://shalclip.com/">
<!-- moved to shalclip.com -->
<script>
  var p = location.pathname.replace(/^\/clipzay/, "") || "/";
  location.replace("https://shalclip.com" + p + location.search + location.hash);
</script>
<noscript><meta http-equiv="refresh" content="0;url=https://shalclip.com/"></noscript>
</head>
<body><p>ShalClip has moved to <a href="https://shalclip.com/">shalclip.com</a></p></body></html>
EOF
}
page > index.html
page > 404.html
git add index.html 404.html
git diff --cached --quiet || git commit -q -m "Moved to https://shalclip.com"
git push -q origin gh-pages
echo "gh-pages now redirects to shalclip.com"
