#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
NODE_DIR="$PROJECT_DIR/node-v22.12.0-darwin-arm64/bin"

export PATH="$NODE_DIR:$PATH"

cd "$SCRIPT_DIR"
npm run dev
