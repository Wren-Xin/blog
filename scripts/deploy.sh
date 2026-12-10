#!/usr/bin/env bash
# Deploy the static site to a remote host over SSH.
# All target details come from the environment.
#
#   DEPLOY_HOST=user@example.com   required
#   DEPLOY_PATH=/var/www/site      required
#   DEPLOY_PORT=22                 optional
#   DEPLOY_SSH_KEY=/path/to/key    optional
#   DEPLOY_ARCHIVE_PATH=/tmp/backup optional
#
# Usage:  DEPLOY_HOST=... DEPLOY_PATH=... ./scripts/deploy.sh

set -euo pipefail

: "${DEPLOY_HOST:?DEPLOY_HOST is required}"
: "${DEPLOY_PATH:?DEPLOY_PATH is required}"
PORT="${DEPLOY_PORT:-22}"
ARCHIVE_PATH="${DEPLOY_ARCHIVE_PATH:-/tmp/site-backups}"

SSH_OPTS=(-p "$PORT" -o StrictHostKeyChecking=accept-new)
# scp uses -P; ssh uses -p.
SCP_OPTS=(-P "$PORT" -o StrictHostKeyChecking=accept-new)
if [[ -n "${DEPLOY_SSH_KEY:-}" ]]; then
  SSH_OPTS+=(-i "$DEPLOY_SSH_KEY")
  SCP_OPTS+=(-i "$DEPLOY_SSH_KEY")
fi

SRC_DIR="$(cd "$(dirname "$0")/.." && pwd)"
STAGE="$(mktemp -d)"
# STAGE cleanup is best-effort: on Git Bash the mktemp /tmp path can be
# rejected by host safe-delete hooks. That must not fail an otherwise
# successful deploy.
trap 'rm -rf -- "$STAGE" 2>/dev/null || true' EXIT

# Only publish the files the site actually needs.
cp -R "$SRC_DIR/index.html" "$SRC_DIR/assets" "$SRC_DIR/notes" "$STAGE/"

echo "Deploying to ${DEPLOY_HOST}:${DEPLOY_PATH} (port ${PORT})"
# Archive the previous version outside webroot.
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
