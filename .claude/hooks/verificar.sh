#!/bin/bash
# Antes de que el agente termine: si las pruebas fallan, no le deja y le dice qué falla.
INPUT=$(cat)
[ "$(echo "$INPUT" | jq -r '.stop_hook_active')" = "true" ] && exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
if ! OUT=$(npx playwright test 2>&1); then
  echo "Las pruebas de Playwright fallan. No termines todavía:" >&2
  echo "$OUT" | grep -E '^\s+\[|failed|passed' | head -30 >&2
  exit 2
fi
exit 0
