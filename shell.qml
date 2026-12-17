import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Io
import Quickshell.Wayland

// Fullscreen native Wayland layer-shell screensaver across all monitors.
// Launches via: quickshell -n -p /path/to/omarchy-platformer-screensaver/shell.qml
ShellRoot {
  id: root

  readonly property string home: Quickshell.env("HOME")
  readonly property string scoresDir: home + "/.local/state/omarchy-platformer-screensaver"
  readonly property string scoresPath: scoresDir + "/scores.json"
  readonly property bool randomMode: Quickshell.env("OMARCHY_SCREENSAVER_RANDOM") === "1"
  readonly property int initialSeed: {
    var raw = parseInt(Quickshell.env("OMARCHY_SCREENSAVER_SEED"), 10)
    return isNaN(raw) ? 0 : raw
  }
  readonly property int startStage: {
    var raw = parseInt(Quickshell.env("OMARCHY_SCREENSAVER_STAGE"), 10)
    return isNaN(raw) || raw < 1 ? -1 : (raw - 1)
  }

  property bool ready: false
  property bool dismissArmed: false
  property var savedScores: ({})

  readonly property string focusMonitorName: {
    if (Hyprland.focusedMonitor && Hyprland.focusedMonitor.name) {
      return Hyprland.focusedMonitor.name
    }
    return Quickshell.screens.length > 0 ? Quickshell.screens[0].name : ""
  }

  ThemePalette {
    id: theme
  }

  FileView {
    path: root.scoresPath
    watchChanges: false
    printErrors: false
    onLoaded: {
      try {
        var parsed = JSON.parse(text())
        if (parsed && typeof parsed === "object") root.savedScores = parsed
      } catch (e) {}
    }
  }

  Process {
    id: scoreWriter
  }

  function saveScores(jsonStr) {
    if (!jsonStr || scoreWriter.running) return
    try {
      var parsed = JSON.parse(jsonStr)
      if (parsed && typeof parsed === "object") root.savedScores = parsed
    } catch (e) { return }
    scoreWriter.command = [
      "bash", "-c",
      "mkdir -p \"$1\" && printf '%s\n' \"$2\" > \"$1/scores.json\"",
      "_", root.scoresDir, jsonStr
    ]
    scoreWriter.running = true
  }

  // Defer mapping by one tick so WlrLayershell.layer and WlrLayershell.keyboardFocus
  // are committed before the surface maps on Hyprland (matching Omarchy's own overlays).
  Timer {
    running: true
    interval: 20
    repeat: false
    onTriggered: root.ready = true
  }

  Timer {
    running: true
    interval: 300
    repeat: false
    onTriggered: root.dismissArmed = true
  }

  function requestDismiss() {
    if (!root.dismissArmed) return
    Qt.quit()
  }

  Variants {
    model: Quickshell.screens

    PanelWindow {
      id: win
      required property var modelData
      readonly property int screenIdx: Math.max(0, Quickshell.screens.indexOf(win.modelData))
      readonly property bool ownsKeyboard: root.focusMonitorName !== ""
        ? (win.modelData && win.modelData.name === root.focusMonitorName)
        : (screenIdx === 0)

      screen: modelData
      visible: root.ready
      color: theme.darkerBackground
      anchors { top: true; bottom: true; left: true; right: true }
      exclusionMode: ExclusionMode.Ignore
      WlrLayershell.layer: WlrLayer.Overlay
      WlrLayershell.keyboardFocus: (root.ready && ownsKeyboard)
        ? WlrKeyboardFocus.Exclusive
        : WlrKeyboardFocus.None
      WlrLayershell.namespace: "omarchy-platformer-screensaver"

      onBackingWindowVisibleChanged: {
        if (backingWindowVisible && ownsKeyboard) {
          Qt.callLater(function() { inputCatcher.forceActiveFocus() })
          focusRetryTimer.restart()
        }
      }

      Timer {
        id: focusRetryTimer
        interval: 80
        repeat: false
        onTriggered: if (win.ownsKeyboard) inputCatcher.forceActiveFocus()
      }

      PlatformerCanvas {
        id: gameCanvas
        anchors.fill: parent
        themePalette: theme.toPaletteObject()
        paletteRevision: theme.revision
        manualMode: false
        randomMode: root.randomMode
        initialSeed: root.initialSeed > 0 ? (root.initialSeed + win.screenIdx) : 0
        initialStage: root.startStage >= 0 ? root.startStage : win.screenIdx
        savedScores: root.savedScores
        onRecordUpdated: function(scoresJson) { root.saveScores(scoresJson) }
      }

      Item {
        id: inputCatcher
        anchors.fill: parent
        focus: true
        Keys.priority: Keys.BeforeItem

        Keys.onPressed: function(event) {
          root.requestDismiss()
          event.accepted = true
        }
      }

      MouseArea {
        anchors.fill: parent
        hoverEnabled: true
        cursorShape: Qt.BlankCursor

        property bool hasAnchor: false
        property real anchorX: 0
        property real anchorY: 0

        onPressed: root.requestDismiss()
        onWheel: root.requestDismiss()

        onPositionChanged: function(mouse) {
          if (!root.dismissArmed) return
          if (!hasAnchor) {
            hasAnchor = true
            anchorX = mouse.x
            anchorY = mouse.y
            return
          }
          var dx = mouse.x - anchorX
          var dy = mouse.y - anchorY
          if (dx * dx + dy * dy > 64) {
            root.requestDismiss()
          }
        }
      }
    }
  }
}
