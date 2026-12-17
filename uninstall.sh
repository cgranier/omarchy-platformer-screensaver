#!/usr/bin/env bash
set -euo pipefail

INSTALL_DIR="$HOME/.local/share/omarchy-platformer-screensaver"
BIN_DIR="$HOME/.local/bin"
APPS_DIR="$HOME/.local/share/applications"
VIBES_DIR="$HOME/Games/vibes/omarchy-platformer"
UWSM_ENV_FILE="$HOME/.config/uwsm/env.d/omarchy-platformer-screensaver.conf"
MENU_EXT_FILE="$HOME/.config/omarchy/extensions/omarchy-menu.jsonc"
BASH_PROFILE="$HOME/.bash_profile"

MARKER_START="# >>> omarchy-platformer-screensaver >>>"
MARKER_END="# <<< omarchy-platformer-screensaver <<<"

# Restore Omarchy's stock screensaver symlink if we created it
if [[ -L "$BIN_DIR/omarchy-launch-screensaver" ]]; then
  target="$(readlink -f "$BIN_DIR/omarchy-launch-screensaver" 2>/dev/null || true)"
  if [[ "$target" == *omarchy-platformer-screensaver* ]]; then
    rm -f "$BIN_DIR/omarchy-launch-screensaver"
  fi
fi

# Remove UWSM env drop-in
rm -f "$UWSM_ENV_FILE"

# Strip our marked block from ~/.bash_profile
if [[ -f "$BASH_PROFILE" ]] && grep -Fq "$MARKER_START" "$BASH_PROFILE"; then
  tmp_file="$(mktemp)"
  awk -v s="$MARKER_START" -v e="$MARKER_END" '
    $0 == s { skip = 1; next }
    $0 == e { skip = 0; next }
    !skip { print }
  ' "$BASH_PROFILE" > "$tmp_file"
  mv "$tmp_file" "$BASH_PROFILE"
fi

# Remove menu extension ONLY if it was generated solely by us
if [[ -f "$MENU_EXT_FILE" ]] && grep -Fq "// Managed by omarchy-platformer-screensaver" "$MENU_EXT_FILE"; then
  rm -f "$MENU_EXT_FILE"
fi

rm -f "$BIN_DIR/omarchy-platformer-screensaver"
rm -f "$APPS_DIR/omarchy-platformer.desktop"
rm -rf "$INSTALL_DIR" "$VIBES_DIR"

echo "Uninstalled Omarchy Platformer Screensaver and restored stock Omarchy screensaver."
