#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR=""
if [[ -n "${BASH_SOURCE[0]:-}" && -f "${BASH_SOURCE[0]}" ]]; then
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
fi

REPO_URL="https://github.com/cgranier/omarchy-platformer-screensaver.git"
TMP_CLONE=""
cleanup() {
  if [[ -n "$TMP_CLONE" && -d "$TMP_CLONE" ]]; then
    rm -rf "$TMP_CLONE"
  fi
}
trap cleanup EXIT

# Support one-line `curl -fsSL .../install.sh | bash` installs seamlessly!
if [[ -z "$SCRIPT_DIR" || ! -f "$SCRIPT_DIR/shell.qml" ]]; then
  echo "Fetching omarchy-platformer-screensaver from GitHub..."
  TMP_CLONE="$(mktemp -d)"
  git clone --depth 1 "$REPO_URL" "$TMP_CLONE"
  SCRIPT_DIR="$TMP_CLONE"
fi

INSTALL_DIR="$HOME/.local/share/omarchy-platformer-screensaver"
OVERRIDE_BIN_DIR="$INSTALL_DIR/override-bin"
BIN_DIR="$HOME/.local/bin"
APPS_DIR="$HOME/.local/share/applications"
VIBES_DIR="$HOME/Games/vibes/omarchy-platformer"
UWSM_ENV_DIR="$HOME/.config/uwsm/env.d"
UWSM_ENV_FILE="$UWSM_ENV_DIR/omarchy-platformer-screensaver.conf"
MENU_EXT_DIR="$HOME/.config/omarchy/extensions"
MENU_EXT_FILE="$MENU_EXT_DIR/omarchy-menu.jsonc"
BASH_PROFILE="$HOME/.bash_profile"

MARKER_START="# >>> omarchy-platformer-screensaver >>>"
MARKER_END="# <<< omarchy-platformer-screensaver <<<"

set_default=false

usage() {
  cat <<'EOF'
Usage: ./install.sh [--set-default]

Installs the Omarchy Platformer Screensaver for the current user:
  - App files  -> ~/.local/share/omarchy-platformer-screensaver/
  - Launcher   -> ~/.local/bin/omarchy-platformer-screensaver
  - App entry  -> ~/.local/share/applications/omarchy-platformer.desktop
  - Game Vibes -> ~/Games/vibes/omarchy-platformer/ (index.html + icon.svg)

Options:
  --set-default   Wire this up as your default Omarchy idle & menu screensaver
                  (adds a dedicated override-bin PATH hook for omarchy-launch-screensaver
                  and menu extension — cleanly reversible via ./uninstall.sh).
  -h, --help      Show this help
EOF
}

while (($# > 0)); do
  case "$1" in
    --set-default)
      set_default=true
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
  shift
done

for dep in quickshell qml6; do
  if ! command -v "$dep" >/dev/null 2>&1; then
    echo "Warning: '$dep' was not found on PATH. Install it before running." >&2
  fi
done

mkdir -p "$INSTALL_DIR/engine" "$BIN_DIR" "$APPS_DIR" "$VIBES_DIR"

install -m 0644 "$SCRIPT_DIR/shell.qml" "$INSTALL_DIR/shell.qml"
install -m 0644 "$SCRIPT_DIR/ThemePalette.qml" "$INSTALL_DIR/ThemePalette.qml"
install -m 0644 "$SCRIPT_DIR/PlatformerCanvas.qml" "$INSTALL_DIR/PlatformerCanvas.qml"
install -m 0644 "$SCRIPT_DIR/WindowPreview.qml" "$INSTALL_DIR/WindowPreview.qml"
install -m 0644 "$SCRIPT_DIR/engine/sprites.js" "$INSTALL_DIR/engine/sprites.js"
install -m 0644 "$SCRIPT_DIR/engine/level.js" "$INSTALL_DIR/engine/level.js"
install -m 0644 "$SCRIPT_DIR/engine/game.js" "$INSTALL_DIR/engine/game.js"
install -m 0755 "$SCRIPT_DIR/launch.sh" "$INSTALL_DIR/launch.sh"

if [[ -f "$SCRIPT_DIR/index.html" ]]; then
  install -m 0644 "$SCRIPT_DIR/index.html" "$VIBES_DIR/index.html"
fi
if [[ -f "$SCRIPT_DIR/icon.svg" ]]; then
  install -m 0644 "$SCRIPT_DIR/icon.svg" "$VIBES_DIR/icon.svg"
fi

ln -sf "$INSTALL_DIR/launch.sh" "$BIN_DIR/omarchy-platformer-screensaver"

cat > "$APPS_DIR/omarchy-platformer.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Omarchy Platformer
Comment=Playable retro pixel-art platformer and Omarchy screensaver
Exec=$BIN_DIR/omarchy-platformer-screensaver --play
Icon=$VIBES_DIR/icon.svg
Terminal=false
Categories=Game;ArcadeGame;
EOF

echo "Installed Omarchy Platformer Screensaver to $INSTALL_DIR"
echo "Installed Game Vibes edition to $VIBES_DIR"
echo "CLI command: omarchy-platformer-screensaver [force|--play|--windowed|--stage 1-7|--random]"

if [[ "$set_default" == "true" ]]; then
  # Dedicated override directory containing ONLY omarchy-launch-screensaver so
  # nothing else in ~/.local/bin unexpectedly shadows system binaries.
  mkdir -p "$OVERRIDE_BIN_DIR" "$UWSM_ENV_DIR" "$MENU_EXT_DIR"
  ln -sf "$INSTALL_DIR/launch.sh" "$OVERRIDE_BIN_DIR/omarchy-launch-screensaver"
  ln -sf "$INSTALL_DIR/launch.sh" "$BIN_DIR/omarchy-launch-screensaver"

  # 1. UWSM session env (applies to desktop session on next login)
  cat > "$UWSM_ENV_FILE" <<'EOF'
# Managed by omarchy-platformer-screensaver (removed by uninstall.sh)
export PATH="$HOME/.local/share/omarchy-platformer-screensaver/override-bin:$PATH"
EOF

  # 2. Login shell hook (applies immediately to omarchy.idle's `bash -lc` invocations)
  if [[ ! -f "$BASH_PROFILE" ]]; then
    cat > "$BASH_PROFILE" <<'EOF'
# Standard login shell bootstrap
[[ -f ~/.profile ]] && source ~/.profile
[[ -f ~/.bashrc ]] && source ~/.bashrc
EOF
  fi

  if ! grep -Fq "$MARKER_START" "$BASH_PROFILE"; then
    cat >> "$BASH_PROFILE" <<EOF

$MARKER_START
export PATH="\$HOME/.local/share/omarchy-platformer-screensaver/override-bin:\$PATH"
$MARKER_END
EOF
  fi

  # 3. Omarchy Menu extension (hot-reloads live without restarting the shell)
  if [[ ! -f "$MENU_EXT_FILE" ]]; then
    cat > "$MENU_EXT_FILE" <<'EOF'
{
  // Managed by omarchy-platformer-screensaver
  "system.screensaver": {"icon":"󱄄","label":"Screensaver","action":"omarchy-platformer-screensaver force"}
}
EOF
    echo "Updated Omarchy menu via $MENU_EXT_FILE"
  elif grep -Fq "omarchy-platformer-screensaver" "$MENU_EXT_FILE"; then
    echo "Omarchy menu already configured in $MENU_EXT_FILE"
  else
    echo "Note: $MENU_EXT_FILE already exists; to wire the Omarchy menu entry, add:"
    echo '  "system.screensaver": {"icon":"󱄄","label":"Screensaver","action":"omarchy-platformer-screensaver force"}'
  fi

  echo "Wired as default Omarchy screensaver (active immediately for idle + menu)."
fi
