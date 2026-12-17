#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

force=false
windowed=false
play_mode=false
theme_name=""
stage_num=""

usage() {
  cat <<'EOF'
Usage: ./launch.sh [force] [options]

Launch the Omarchy Platformer Screensaver.

Options:
  force, --force        Launch even if Omarchy's screensaver toggle is off
  --windowed            Run in a 1280x720 preview window (via qml6) instead of fullscreen overlay
  --play                Playable arcade mode (A/D or Arrows, Space=Jump/2x Jump, Shift=Dash, 1-4=Stage, R=Reset, Tab=AI, Esc=Quit)
  --stage <1-4>         Start on a specific stage (1=Skyline, 2=Citadel, 3=Hyper-Compile, 4=Beat the Clock Boss)
  --theme <name|path>   Test with a specific Omarchy theme (e.g. catppuccin-latte, gruvbox)
  -h, --help            Show this help
EOF
}

while (($# > 0)); do
  case "$1" in
    force|--force)
      force=true
      ;;
    --windowed)
      windowed=true
      ;;
    --play)
      play_mode=true
      ;;
    --stage)
      shift
      [[ -n "${1:-}" ]] || { echo "Missing value for --stage (1-4)" >&2; exit 1; }
      stage_num="$1"
      ;;
    --theme)
      shift
      [[ -n "${1:-}" ]] || { echo "Missing value for --theme" >&2; exit 1; }
      theme_name="$1"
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

# Respect Omarchy's screensaver toggle in normal screensaver mode
if [[ "$force" == "false" && "$windowed" == "false" && "$play_mode" == "false" ]]; then
  if command -v omarchy-toggle-enabled >/dev/null 2>&1 && omarchy-toggle-enabled screensaver-off; then
    exit 0
  fi
fi

# Resolve theme colors.toml path
theme_file="$HOME/.local/state/omarchy/current/theme/colors.toml"
if [[ -n "$theme_name" ]]; then
  if [[ -f "$theme_name" ]]; then
    theme_file="$theme_name"
  elif [[ -f "$HOME/.config/omarchy/themes/$theme_name/colors.toml" ]]; then
    theme_file="$HOME/.config/omarchy/themes/$theme_name/colors.toml"
  elif [[ -f "/usr/share/omarchy/themes/$theme_name/colors.toml" ]]; then
    theme_file="/usr/share/omarchy/themes/$theme_name/colors.toml"
  else
    echo "Theme not found: $theme_name" >&2
    exit 1
  fi
fi

if [[ "$windowed" == "true" || "$play_mode" == "true" ]]; then
  # Use a native Wayland QtQuick window for --play and --windowed so Hyprland
  # routes keyboard input directly to the game without layer-shell focus races.
  export QML_XHR_ALLOW_FILE_READ=1
  export QML_DISABLE_DISK_CACHE=1
  qml_args=("$SCRIPT_DIR/WindowPreview.qml" "--" "--theme-file" "$theme_file")
  if [[ "$play_mode" == "true" ]]; then
    qml_args+=("--play")
  fi
  if [[ "$windowed" == "false" ]]; then
    qml_args+=("--fullscreen")
  fi
  if [[ -n "$stage_num" ]]; then
    qml_args+=("--stage" "$stage_num")
  fi
  exec qml6 "${qml_args[@]}"
else
  export OMARCHY_SCREENSAVER_THEME_FILE="$theme_file"
  if [[ -n "$stage_num" ]]; then
    export OMARCHY_SCREENSAVER_STAGE="$stage_num"
  fi
  exec quickshell -n -p "$SCRIPT_DIR/shell.qml"
fi
