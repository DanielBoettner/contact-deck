#!/usr/bin/env bash
# Explicit deployment from a verified clean checkout; no secrets or auto-deploy.
set -euo pipefail
: "${CONTACT_DECK_SSH_TARGET:?set SSH target}"
: "${CONTACT_DECK_WEB_ROOT:?set dedicated document root}"
: "${CONTACT_DECK_URL:?set public HTTPS URL ending in /}"
[[ "$CONTACT_DECK_SSH_TARGET" =~ ^[A-Za-z0-9._@-]+$ && "$CONTACT_DECK_SSH_TARGET" != -* ]]
[[ "$CONTACT_DECK_WEB_ROOT" =~ ^/[A-Za-z0-9./_-]+/contactdeck$ && "$CONTACT_DECK_WEB_ROOT" != *..* ]]
test -z "$(git status --porcelain --untracked-files=normal)"
npm run verify
remote_root=$(printf '%q' "$CONTACT_DECK_WEB_ROOT")
tar -C dist -cf - index.html Contact-Deck.html manifest.webmanifest sw.js icon-192.png icon-512.png icon-maskable.png |
 ssh -o BatchMode=yes "$CONTACT_DECK_SSH_TARGET" "
 set -eu
 dest=$remote_root
 test -d \"\$dest\" && test ! -L \"\$dest\"
 parent=\$(dirname \"\$dest\")
 stage=\$(mktemp -d \"\$parent/.contactdeck-stage.XXXXXX\")
 tar -xf - -C \"\$stage\" --no-same-owner --no-same-permissions
 test -s \"\$stage/index.html\" && test -s \"\$stage/sw.js\" && test -s \"\$stage/manifest.webmanifest\"
 chown -R --reference=\"\$dest\" \"\$stage\"
 chmod 750 \"\$stage\"; chmod 644 \"\$stage\"/*
 previous=\"\$parent/.contactdeck-release-\$(date -u +%Y%m%dT%H%M%SZ)\"
 test ! -e \"\$previous\"
 mv \"\$dest\" \"\$previous\"
 if ! mv \"\$stage\" \"\$dest\"; then mv \"\$previous\" \"\$dest\"; exit 1; fi
 printf 'Previous release: %s\\n' \"\$previous\"
 "
for f in index.html sw.js manifest.webmanifest Contact-Deck.html; do
  cmp <(curl -fsS --max-time 15 "${CONTACT_DECK_URL}$f") "dist/$f"
done
printf 'Deployment verified: %s\n' "$CONTACT_DECK_URL"
