import QtQuick
import Quickshell
import Quickshell.Io

// Loads Omarchy's active theme palette from ~/.local/state/omarchy/current/theme/colors.toml
// (or OMARCHY_SCREENSAVER_THEME_FILE when testing a specific theme) and adapts cleanly
// for both dark and light modes, including monochrome themes.
QtObject {
  id: root

  readonly property string home: Quickshell.env("HOME")
  readonly property string overridePath: Quickshell.env("OMARCHY_SCREENSAVER_THEME_FILE")
  readonly property string defaultThemePath: home + "/.local/state/omarchy/current/theme/colors.toml"
  readonly property string themeNamePath: home + "/.local/state/omarchy/current/theme.name"
  readonly property string activePath: overridePath && overridePath.length > 0 ? overridePath : defaultThemePath

  property string mode: "dark"
  property string themeName: ""
  readonly property bool isLight: mode === "light"

  property color background: "#1a1b26"
  property color darkBackground: "#13141c"
  property color darkerBackground: "#0e0e14"
  property color lighterBackground: "#24283b"
  property color selection: "#292e42"
  property color muted: "#414868"

  property color foreground: "#a9b1d6"
  property color darkForeground: "#565f89"
  property color brightForeground: "#c0caf5"

  property color accent: "#7aa2f7"
  property color red: "#f7768e"
  property color brightRed: "#ff7a93"
  property color yellow: "#e0af68"
  property color brightYellow: "#ff9e64"
  property color orange: "#eb927b"
  property color green: "#9ece6a"
  property color brightGreen: "#b9f27c"
  property color cyan: "#449dab"
  property color brightCyan: "#0db9d7"
  property color blue: "#7aa2f7"
  property color magenta: "#ad8ee6"
  property color brightMagenta: "#bb9af7"

  // Bumped whenever the palette reloads so Canvas can repaint immediately.
  property int revision: 0

  function hexLuminance(hex) {
    var s = String(hex || "").replace("#", "")
    if (s.length !== 6) return 0.1
    var r = parseInt(s.slice(0, 2), 16) / 255
    var g = parseInt(s.slice(2, 4), 16) / 255
    var b = parseInt(s.slice(4, 6), 16) / 255
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  function mixHex(hexA, hexB, t) {
    var a = String(hexA || "#000000").replace("#", "")
    var b = String(hexB || "#ffffff").replace("#", "")
    if (a.length !== 6 || b.length !== 6) return hexA
    var r = Math.round(parseInt(a.slice(0, 2), 16) * (1 - t) + parseInt(b.slice(0, 2), 16) * t)
    var g = Math.round(parseInt(a.slice(2, 4), 16) * (1 - t) + parseInt(b.slice(2, 4), 16) * t)
    var bl = Math.round(parseInt(a.slice(4, 6), 16) * (1 - t) + parseInt(b.slice(4, 6), 16) * t)
    function p2(n) { return (n < 16 ? "0" : "") + Math.max(0, Math.min(255, n)).toString(16) }
    return "#" + p2(r) + p2(g) + p2(bl)
  }

  function loadColors(raw) {
    var text = String(raw || "")
    if (!text) return

    var lines = text.split("\n")
    var named = Object.create(null)
    var parsedMode = ""

    for (var i = 0; i < lines.length; i++) {
      var modeMatch = lines[i].match(/^\s*mode\s*=\s*["'](dark|light)["']/)
      if (modeMatch) {
        parsedMode = modeMatch[1]
        continue
      }
      var match = lines[i].match(/^\s*([A-Za-z0-9_-]+)\s*=\s*(?:"(#[0-9A-Fa-f]{6})"|'(#[0-9A-Fa-f]{6})'|(#[0-9A-Fa-f]{6}))(?:\s*(?:#.*)?$)/)
      if (!match) continue
      named[match[1]] = match[2] || match[3] || match[4]
    }

    var bg = named.background || named.color0 || "#1a1b26"
    var fg = named.foreground || named.color7 || "#a9b1d6"
    var inferredLight = hexLuminance(bg) > 0.55
    mode = parsedMode || (inferredLight ? "light" : "dark")

    background = bg
    foreground = fg
    darkBackground = named.dark_background || mixHex(bg, mode === "light" ? "#000000" : "#000000", mode === "light" ? 0.04 : 0.22)
    darkerBackground = named.darker_background || mixHex(bg, "#000000", mode === "light" ? 0.08 : 0.40)
    lighterBackground = named.lighter_background || mixHex(bg, fg, mode === "light" ? 0.08 : 0.12)
    selection = named.selection || mixHex(bg, fg, 0.14)
    muted = named.muted || named.color8 || mixHex(bg, fg, 0.35)

    darkForeground = named.dark_foreground || mixHex(fg, bg, 0.40)
    brightForeground = named.bright_foreground || named.color15 || mixHex(fg, mode === "light" ? "#000000" : "#ffffff", 0.25)

    accent = named.accent || named.color4 || "#7aa2f7"
    red = named.red || named.color1 || "#f7768e"
    brightRed = named.bright_red || named.color9 || red
    yellow = named.yellow || named.color3 || "#e0af68"
    brightYellow = named.bright_yellow || named.color11 || yellow
    orange = named.orange || mixHex(red, yellow, 0.5)
    green = named.green || named.color2 || "#9ece6a"
    brightGreen = named.bright_green || named.color10 || green
    cyan = named.cyan || named.color6 || "#449dab"
    brightCyan = named.bright_cyan || named.color14 || cyan
    blue = named.blue || named.color4 || accent
    magenta = named.magenta || named.color5 || "#ad8ee6"
    brightMagenta = named.bright_magenta || named.color13 || magenta

    revision += 1
  }

  function toPaletteObject() {
    return {
      isLight: isLight,
      bg: String(background),
      darkBg: String(darkBackground),
      darkerBg: String(darkerBackground),
      lightBg: String(lighterBackground),
      selection: String(selection),
      muted: String(muted),
      fg: String(foreground),
      darkFg: String(darkForeground),
      brightFg: String(brightForeground),
      accent: String(accent),
      red: String(red),
      brightRed: String(brightRed),
      yellow: String(yellow),
      brightYellow: String(brightYellow),
      orange: String(orange),
      green: String(green),
      brightGreen: String(brightGreen),
      cyan: String(cyan),
      brightCyan: String(brightCyan),
      blue: String(blue),
      magenta: String(magenta),
      brightMagenta: String(brightMagenta)
    }
  }

  property FileView colorsFile: FileView {
    path: root.activePath
    watchChanges: true
    printErrors: false
    onLoaded: root.loadColors(text())
    onFileChanged: reload()
  }

  property FileView themeNameFile: FileView {
    path: root.themeNamePath
    watchChanges: true
    printErrors: false
    onLoaded: {
      if (!root.overridePath || root.overridePath === root.defaultThemePath) {
        var n = String(text() || "").replace(/^\s+|\s+$/g, "")
        if (n) root.themeName = n
      }
    }
    onFileChanged: reload()
  }

  Component.onCompleted: {
    if (overridePath && overridePath !== defaultThemePath) {
      var parts = overridePath.split("/")
      if (parts.length >= 2) themeName = parts[parts.length - 2]
    }
  }
}
