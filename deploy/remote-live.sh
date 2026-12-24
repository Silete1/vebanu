#!/usr/bin/env bash
# Runs ON the server (called by deploy/live.sh): the standing release takes the live rule, and keeps it at every later deploy.
# Back to staging only: rm ~/anu-website/live, then the same `docker compose up` with "$(cat hosts)".
set -euo pipefail
cd "$HOME/anu-website/src/deploy"
export RELEASE="$(docker inspect anu-website-web-1 --format '{{.Config.Image}}' | cut -d: -f2)"
export SITE_HOSTS="$(tr -d '\n' < hosts-live)"
export CERT_RESOLVER="$(docker inspect coolify-proxy --format '{{join .Args " "}}' | grep -o 'certificatesresolvers\.[a-zA-Z0-9_-]*' | head -1 | cut -d. -f2)"
CERT_RESOLVER="${CERT_RESOLVER:-letsencrypt}"
docker compose up -d --no-build web
touch "$HOME/anu-website/live"
echo "release $RELEASE answers www.anu.ltd and anu.ltd"
