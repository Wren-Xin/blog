#!/usr/bin/env bash
# Deploy the static site to a remote host over SSH.
# All target details come from the environment — no host, path, port or
# credential is stored in this repository.
#
#   DEPLOY_HOST=user@example.com   required
#   DEPLOY_PATH=/var/www/site      required
#   DEPLOY_PORT=22                 optional
#   DEPLOY_SSH_KEY=/path/to/key    optional
#
# Usage:  DEPLOY_HOST=... DEPLOY_PATH=... ./scripts/deploy.sh

set -euo pipefail

: "${DEPLOY_HOST:?DEPLOY_HOST is required}"
: "${DEPLOY_PATH:?DEPLOY_PATH is required}"
PORT="${DEPLOY_PORT:-22}"
ARCHIVE_PATH="${DEPLOY_ARCHIVE_PATH:-/root/site-backups/wrenxin.com}"

SSH_OPTS=(-p "$PORT" -o StrictHostKeyChecking=accept-new)
# scp uses uppercase -P for port; ssh uses lowercase -p. Keep them separate.
SCP_OPTS=(-P "$PORT" -o StrictHostKeyChecking=accept-new)
if [[ -n "${DEPLOY_SSH_KEY:-}" ]]; then
  SSH_OPTS+=(-i "$DEPLOY_SSH_KEY")
  SCP_OPTS+=(-i "$DEPLOY_SSH_KEY")
fi

SRC_DIR="$(cd "$(dirname "$0")/.." && pwd)"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

# Only publish the files the site actually needs.
cp -R "$SRC_DIR/index.html" "$SRC_DIR/assets" "$STAGE/"

echo "Deploying to ${DEPLOY_HOST}:${DEPLOY_PATH} (port ${PORT})"
# Archive the previous version OUTSIDE webroot. Never leave .bak files where
# nginx can serve them — old page titles become public evidence of a mismatch.
ssh "${SSH_OPTS[@]}" "$DEPLOY_HOST" bash -s <<ARCHIVE
set -euo pipefail
archive_dir='$ARCHIVE_PATH'
webroot='$DEPLOY_PATH'
mkdir -p "\$webroot" "\$archive_dir"
if [ -f "\$webroot/index.html" ]; then
  stamp=\$(date +%Y%m%d-%H%M%S)
  cp -a "\$webroot/index.html" "\$archive_dir/index.html.\$stamp"
  echo "Archived previous index.html to \$archive_dir/index.html.\$stamp"
fi
ARCHIVE
scp "${SCP_OPTS[@]}" -r "$STAGE"/. "$DEPLOY_HOST:$DEPLOY_PATH/"
echo "Done."
