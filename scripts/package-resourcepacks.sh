#!/usr/bin/env bash
set -euo pipefail

VERSION="${1:-1.0.0}"
OUT_DIR="${2:-release-assets}"
mkdir -p "$OUT_DIR"

JAVA_ZIP="$(cd "$OUT_DIR" && pwd)/BetterThanWolves-Java-RP-${VERSION}.zip"
BEDROCK_PACK="$(cd "$OUT_DIR" && pwd)/BetterThanWolves-Bedrock-RP-${VERSION}.mcpack"

(cd resourcepack/java && zip -rq "$JAVA_ZIP" .)
(cd resourcepack/bedrock && zip -rq "$BEDROCK_PACK" .)

sha1sum "$JAVA_ZIP" | awk '{print $1}' > "$OUT_DIR/java-pack.sha1"
sha1sum "$BEDROCK_PACK" | awk '{print $1}' > "$OUT_DIR/bedrock-pack.sha1"

echo "Packaged Java RP: $JAVA_ZIP (SHA-1: $(cat "$OUT_DIR/java-pack.sha1"))"
echo "Packaged Bedrock RP: $BEDROCK_PACK (SHA-1: $(cat "$OUT_DIR/bedrock-pack.sha1"))"
