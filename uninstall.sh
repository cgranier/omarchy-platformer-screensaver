#!/usr/bin/env bash
set -euo pipefail

INSTALL_DIR="$HOME/.local/share/omarchy-platformer-screensaver"
BIN_DIR="$HOME/.local/bin"
APPS_DIR="$HOME/.local/share/applications"

# Restore Omarchy's stock screensaver if we shadowed omarchy-launch-screensaver
if [[ -L "$BIN_DIR/omarchy-launch-screensaver" ]]; then
  target="$(readlink -f "$BIN_DIR/omarchy-launch-screensaver" 2>/dev/null || true)"
  if [[ "$target" == *omarchy-platformer-screensaver* ]]; then
    rm -f "$BIN_DIR/omarchy-launch-screensaver"
    echo "Restored default Omarchy screensaver (removed $BIN_DIR/omarchy-launch-screensaver)."
  fi
fi

rm -f "$BIN_DIR/omarchy-platformer-screensaver"
rm -f "$APPS_DIR/omarchy-platformer.desktop"
rm -rf "$INSTALL_DIR"

echo "Uninstalled Omarchy Platformer Screensaver."
