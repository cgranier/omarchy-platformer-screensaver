import QtQuick
import QtQuick.Window

// Native Wayland fullscreen / windowed arcade host (launched via qml6) for
// playable mode, stage jumping (1-7 + G random), and live theme hot-swapping!
Window {
  id: previewWin
  width: 1280
  height: 720
  visible: true
  title: "Omarchy Platformer Screensaver"
  color: currentPalette.darkerBg

  property bool playMode: false
  property bool fullScreenMode: false
  property bool randomMode: false
  property int startStage: 0
  property int startSeed: 0
  property string watchedThemePath: ""
  property string lastThemeRaw: ""
  property int paletteRevision: 0
  property var savedScores: ({})
  visibility: fullScreenMode ? Window.FullScreen : Window.Windowed

  property var currentPalette: ({
    isLight: false,
    bg: "#1a1b26",
    darkBg: "#13141c",
    darkerBg: "#0e0e14",
    lightBg: "#24283b",
    selection: "#292e42",
    muted: "#414868",
    fg: "#a9b1d6",
    darkFg: "#565f89",
    brightFg: "#c0caf5",
    accent: "#7aa2f7",
    red: "#f7768e",
    brightRed: "#ff7a93",
    yellow: "#e0af68",
    brightYellow: "#ff9e64",
    orange: "#eb927b",
    green: "#9ece6a",
    brightGreen: "#b9f27c",
    cyan: "#449dab",
    brightCyan: "#0db9d7",
    blue: "#7aa2f7",
    magenta: "#ad8ee6",
    brightMagenta: "#bb9af7"
  })

  function hexLuminance(hex) {
    var s = String(hex || "").replace("#", "")
    if (s.length !== 6) return 0.1
    return 0.2126 * (parseInt(s.slice(0, 2), 16) / 255)
         + 0.7152 * (parseInt(s.slice(2, 4), 16) / 255)
         + 0.0722 * (parseInt(s.slice(4, 6), 16) / 255)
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

  function parseThemeToml(raw) {
    if (!raw || raw === lastThemeRaw) return
    lastThemeRaw = raw
    var lines = String(raw).split("\n")
    var named = Object.create(null)
    var parsedMode = ""
    for (var i = 0; i < lines.length; i++) {
      var mm = lines[i].match(/^\s*mode\s*=\s*["'](dark|light)["']/)
      if (mm) { parsedMode = mm[1]; continue }
      var m = lines[i].match(/^\s*([A-Za-z0-9_-]+)\s*=\s*(?:"(#[0-9A-Fa-f]{6})"|'(#[0-9A-Fa-f]{6})'|(#[0-9A-Fa-f]{6}))(?:\s*(?:#.*)?$)/)
      if (!m) continue
      named[m[1]] = m[2] || m[3] || m[4]
    }
    var bg = named.background || named.color0 || "#1a1b26"
    var fg = named.foreground || named.color7 || "#a9b1d6"
    var isLight = (parsedMode || (hexLuminance(bg) > 0.55 ? "light" : "dark")) === "light"
    var red = named.red || named.color1 || "#f7768e"
    var yellow = named.yellow || named.color3 || "#e0af68"
    var green = named.green || named.color2 || "#9ece6a"
    var cyan = named.cyan || named.color6 || "#449dab"
    var accent = named.accent || named.color4 || "#7aa2f7"
    var magenta = named.magenta || named.color5 || "#ad8ee6"

    currentPalette = {
      isLight: isLight,
      bg: bg,
      darkBg: named.dark_background || mixHex(bg, "#000000", isLight ? 0.04 : 0.22),
      darkerBg: named.darker_background || mixHex(bg, "#000000", isLight ? 0.08 : 0.40),
      lightBg: named.lighter_background || mixHex(bg, fg, isLight ? 0.08 : 0.12),
      selection: named.selection || mixHex(bg, fg, 0.14),
      muted: named.muted || named.color8 || mixHex(bg, fg, 0.35),
      fg: fg,
      darkFg: named.dark_foreground || mixHex(fg, bg, 0.40),
      brightFg: named.bright_foreground || named.color15 || mixHex(fg, isLight ? "#000000" : "#ffffff", 0.25),
      accent: accent,
      red: red,
      brightRed: named.bright_red || named.color9 || red,
      yellow: yellow,
      brightYellow: named.bright_yellow || named.color11 || yellow,
      orange: named.orange || mixHex(red, yellow, 0.5),
      green: green,
      brightGreen: named.bright_green || named.color10 || green,
      cyan: cyan,
      brightCyan: named.bright_cyan || named.color14 || cyan,
      blue: named.blue || named.color4 || accent,
      magenta: magenta,
      brightMagenta: named.bright_magenta || named.color13 || magenta
    }
    paletteRevision += 1
  }

  function loadThemeFile(path) {
    if (!path) return
    var xhr = new XMLHttpRequest()
    xhr.open("GET", "file://" + path)
    xhr.onreadystatechange = function() {
      if (xhr.readyState === XMLHttpRequest.DONE && xhr.responseText) {
        parseThemeToml(xhr.responseText)
      }
    }
    xhr.send()
  }

  function loadScoresFile(path) {
    if (!path) return
    var xhr = new XMLHttpRequest()
    xhr.open("GET", "file://" + path)
    xhr.onreadystatechange = function() {
      if (xhr.readyState === XMLHttpRequest.DONE && xhr.responseText) {
        try {
          var parsed = JSON.parse(xhr.responseText)
          if (parsed && typeof parsed === "object") savedScores = parsed
        } catch (e) {}
      }
    }
    xhr.send()
  }

  // Live theme hot-swap poll every 1.5s so switching Omarchy themes updates the game seamlessly!
  Timer {
    running: previewWin.watchedThemePath.length > 0
    interval: 1500
    repeat: true
    onTriggered: previewWin.loadThemeFile(previewWin.watchedThemePath)
  }

  Component.onCompleted: {
    var args = Qt.application.arguments
    var themePath = ""
    var scoresPath = ""
    for (var i = 0; i < args.length; i++) {
      if (args[i] === "--play") playMode = true
      else if (args[i] === "--fullscreen") fullScreenMode = true
      else if (args[i] === "--random") randomMode = true
      else if (args[i] === "--theme-file" && i + 1 < args.length) themePath = args[i + 1]
      else if (args[i] === "--scores-file" && i + 1 < args.length) scoresPath = args[i + 1]
      else if (args[i] === "--seed" && i + 1 < args.length) {
        var sd = parseInt(args[i + 1], 10)
        if (!isNaN(sd)) { startSeed = sd; randomMode = true }
      } else if (args[i] === "--stage" && i + 1 < args.length) {
        var st = parseInt(args[i + 1], 10)
        if (!isNaN(st) && st >= 1) startStage = st - 1
      }
    }
    if (themePath) {
      watchedThemePath = themePath
      loadThemeFile(themePath)
    }
    if (scoresPath) loadScoresFile(scoresPath)
    if (randomMode) gameCanvas.generateRandom(startSeed > 0 ? startSeed : 0)
    else if (startStage > 0) gameCanvas.jumpToStage(startStage)
    if (playMode && gameCanvas.gameState && !gameCanvas.gameState.manualMode) {
      gameCanvas.toggleManualMode()
    }
    keyRoot.forceActiveFocus()
  }

  onActiveChanged: if (active) Qt.callLater(function() { keyRoot.forceActiveFocus() })
  onVisibleChanged: if (visible) Qt.callLater(function() { keyRoot.forceActiveFocus() })

  Timer {
    running: true
    interval: 80
    repeat: false
    onTriggered: keyRoot.forceActiveFocus()
  }

  Item {
    id: keyRoot
    anchors.fill: parent
    focus: true
    Keys.priority: Keys.BeforeItem

    Keys.onPressed: function(event) {
      if (event.key === Qt.Key_Escape || event.key === Qt.Key_Q) {
        previewWin.close()
        Qt.quit()
      } else if (event.key === Qt.Key_Tab || event.key === Qt.Key_Backtab) {
        gameCanvas.toggleManualMode()
      } else if (event.key === Qt.Key_R) {
        gameCanvas.restartStage()
      } else if (event.key === Qt.Key_N) {
        gameCanvas.nextStage()
      } else if (event.key === Qt.Key_G) {
        gameCanvas.generateRandom(0)
      } else if (event.key >= Qt.Key_1 && event.key <= Qt.Key_7) {
        gameCanvas.jumpToStage(event.key - Qt.Key_1)
      } else if (event.key === Qt.Key_Left || event.key === Qt.Key_A) {
        gameCanvas.setInput("left", true)
      } else if (event.key === Qt.Key_Right || event.key === Qt.Key_D) {
        gameCanvas.setInput("right", true)
      } else if (event.key === Qt.Key_Space || event.key === Qt.Key_Up || event.key === Qt.Key_W) {
        if (!event.isAutoRepeat) gameCanvas.setInput("jump", true)
      } else if (event.key === Qt.Key_Shift || event.key === Qt.Key_K || event.key === Qt.Key_X) {
        if (!event.isAutoRepeat) gameCanvas.setInput("dash", true)
      }
      event.accepted = true
    }

    Keys.onReleased: function(event) {
      if (event.key === Qt.Key_Left || event.key === Qt.Key_A) gameCanvas.setInput("left", false)
      if (event.key === Qt.Key_Right || event.key === Qt.Key_D) gameCanvas.setInput("right", false)
      if (event.key === Qt.Key_Space || event.key === Qt.Key_Up || event.key === Qt.Key_W) {
        if (!event.isAutoRepeat) gameCanvas.setInput("jump", false)
      }
      event.accepted = true
    }

    PlatformerCanvas {
      id: gameCanvas
      anchors.fill: parent
      themePalette: previewWin.currentPalette
      paletteRevision: previewWin.paletteRevision
      manualMode: previewWin.playMode
      randomMode: previewWin.randomMode
      initialSeed: previewWin.startSeed
      initialStage: previewWin.startStage
      savedScores: previewWin.savedScores
    }

    MouseArea {
      anchors.fill: parent
      onPressed: keyRoot.forceActiveFocus()
    }
  }
}
