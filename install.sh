#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INSTALL_DIR="$HOME/.local/share/omarchy-platformer-screensaver"
BIN_DIR="$HOME/.local/bin"
APPS_DIR="$HOME/.local/share/applications"

set_default=false

usage() {
  cat <<'EOF'
Usage: ./install.sh [--set-default]

Installs the Omarchy Platformer Screensaver for the current user:
  - App files  -> ~/.local/share/omarchy-platformer-screensaver/
  - Launcher   -> ~/.local/bin/omarchy-platformer-screensaver
  - App entry  -> ~/.local/share/applications/omarchy-platformer.desktop

Options:
  --set-default   Also shadow ~/.local/bin/omarchy-launch-screensaver so this
                  becomes your default Omarchy idle & menu screensaver.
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

mkdir -p "$INSTALL_DIR/engine" "$BIN_DIR" "$APPS_DIR"

install -m 0644 "$SCRIPT_DIR/shell.qml" "$INSTALL_DIR/shell.qml"
install -m 0644 "$SCRIPT_DIR/ThemePalette.qml" "$INSTALL_DIR/ThemePalette.qml"
install -m 0644 "$SCRIPT_DIR/PlatformerCanvas.qml" "$INSTALL_DIR/PlatformerCanvas.qml"
install -m 0644 "$SCRIPT_DIR/WindowPreview.qml" "$INSTALL_DIR/WindowPreview.qml"
install -m 0644 "$SCRIPT_DIR/engine/sprites.js" "$INSTALL_DIR/engine/sprites.js"
install -m 0644 "$SCRIPT_DIR/engine/level.js" "$INSTALL_DIR/engine/level.js"
install -m 0644 "$SCRIPT_DIR/engine/game.js" "$INSTALL_DIR/engine/game.js"
install -m 0755 "$SCRIPT_DIR/launch.sh" "$INSTALL_DIR/launch.sh"

ln -sf "$INSTALL_DIR/launch.sh" "$BIN_DIR/omarchy-platformer-screensaver"

cat > "$APPS_DIR/omarchy-platformer.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Omarchy Platformer
Comment=Playable retro pixel-art platformer and Omarchy screensaver
Exec=$BIN_DIR/omarchy-platformer-screensaver --play
Icon=applications-games
Terminal=false
Categories=Game;ArcadeGame;
EOF

echo "Installed Omarchy Platformer Screensaver to $INSTALL_DIR"
echo "CLI command: omarchy-platformer-screensaver [force|--play|--windowed|--stage 1-7|--random]"

if [[ "$set_default" == "true" ]]; then
  ln -sf "$INSTALL_DIR/launch.sh" "$BIN_DIR/omarchy-launch-screensaver"
  echo "Wired as default screensaver via $BIN_DIR/omarchy-launch-screensaver"
  if [[ ":$PATH:" != *":$BIN_DIR:"* ]]; then
    echo "Note: ensure $BIN_DIR is ahead of /usr/share/omarchy/bin in your PATH."
  fi
fi
