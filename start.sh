#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

PORT="${PORT:-3000}"
DIST_DIR="$PROJECT_DIR/dist"
METADATA_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

/usr/bin/time -p mkdir -p "$DIST_DIR" "$METADATA_DIR"

if [[ ! -f "$DIST_DIR/index.html" ]]; then
  /usr/bin/time -p bash -c 'cat > "$1"' _ "$DIST_DIR/.build-placeholder"
fi

printf '{"project":"%s","directory":"%s"}\n' "$PROJECT_DIR" "$DIST_DIR" > "$METADATA_DIR/deployment-output.json"

if command -v python3 >/dev/null 2>&1; then
  exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$DIST_DIR"
else
  exec /usr/bin/time -p npx --yes serve -l "tcp://0.0.0.0:$PORT" "$DIST_DIR"
fi
