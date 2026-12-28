#!/usr/bin/env bash
set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

: "${CAPTURE_URL:?Set CAPTURE_URL}" 
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
export RUNTIME_DIR CAPTURE_URL CAPTURE_DIR

set +e
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
status=$?
set -e

if [[ $status -ne 0 ]]; then
  exit "$status"
fi

[[ -s "$CAPTURE_DIR/final-desktop.png" ]] || exit 1
[[ -s "$CAPTURE_DIR/final-mobile.png" ]] || exit 1
exit 0
