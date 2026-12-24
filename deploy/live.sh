#!/usr/bin/env bash
# THIS GOES LIVE: www.anu.ltd and anu.ltd are answered by our server from here on (deploy/hosts-live). Only with the
# owner's own word, and only after he changed the DNS: it refuses until the domain's name servers lead to the server.
#   bash deploy/live.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
. deploy/server.sh
ADDRESS=65.21.246.142
for name in anu.ltd www.anu.ltd; do
  for ns in ns-cloud-c1.googledomains.com ns-cloud-c2.googledomains.com; do
    found="$(nslookup -type=A "$name" "$ns" 2>/dev/null | tr -d '\r' | sed -n '/Name:/,$p' | grep -oE '[0-9]+(\.[0-9]+){3}' | sort -u | tr '\n' ' ' || true)"
    [ "$found" = "$ADDRESS " ] || { echo "Not switched: $name answers ${found:-nothing} at $ns, not $ADDRESS"; exit 1; }
  done
done
on_server "bash ~/anu-website/src/deploy/remote-live.sh"
for i in $(seq 1 30); do curl -sf -o /dev/null -m 5 https://www.anu.ltd/en/services && break; sleep 2; done
for u in https://www.anu.ltd/en/services https://www.anu.ltd/ar/insights https://www.anu.ltd/sitemap.xml https://anu.ltd/; do
  echo "$u -> $(curl -s -o /dev/null -m 15 -w '%{http_code} %{redirect_url}' "$u" || true)"
done
