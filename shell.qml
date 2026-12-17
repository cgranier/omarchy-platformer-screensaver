import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Io
import Quickshell.Wayland

// Fullscreen native Wayland layer-shell screensaver across all monitors
// with Drop-In Arcade Cabinet Mode: press Space or Enter mid-run to take over!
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
  property bool grabActive: false
  property bool focusPulseOff: false
  property bool dismissArmed: false
  property bool playerJoined: false
  property var savedScores: ({})

  signal dropInRequested()
  signal keyInput(string name, bool active)
  signal jumpStageRequested(int idx)
  signal nextStageRequested()
  signal randomStageRequested()
  signal restartStageRequested()
  signal toggleAiRequested()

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

  // Defer mapping slightly so WlrLayershell properties are committed first.
  Timer {
    running: true
    interval: 40
    repeat: false
    onTriggered: root.ready = true
  }

  // Re-prime Hyprland keyboard grab after ~260ms so launching from Omarchy Menu
  // (whose own Overlay fades out over ~200ms) never steals focus back to a window underneath.
  Timer {
    running: true
    interval: 260
    repeat: false
    onTriggered: {
      root.focusPulseOff = true
      reprimeEnd.start()
    }
  }

  Timer {
    id: reprimeEnd
    interval: 35
    repeat: false
    onTriggered: {
      root.focusPulseOff = false
      root.grabActive = true
    }
  }

  Timer {
    running: true
    interval: 350
    repeat: false
    onTriggered: root.dismissArmed = true
  }

  function requestDismiss() {
    if (!root.dismissArmed) return
    Qt.quit()
  }

  function handleKeyPress(event) {
    // Esc / Q always exits immediately
    if (event.key === Qt.Key_Escape || (root.playerJoined && event.key === Qt.Key_Q)) {
      Qt.quit()
      event.accepted = true
      return
    }

    // Drop-In Arcade Takeover: pressing Space or Enter while watching the
    // screensaver lets Player 1 seamlessly take control right where the AI is!
    if (!root.playerJoined) {
      if (!root.dismissArmed) {
        event.accepted = true
        return
      }
      if (event.key === Qt.Key_Space || event.key === Qt.Key_Return || event.key === Qt.Key_Enter) {
        root.playerJoined = true
        root.dropInRequested()
        event.accepted = true
        return
      }
      root.requestDismiss()
      event.accepted = true
      return
    }

    // Active Player 1 controls
    if (event.key === Qt.Key_Left || event.key === Qt.Key_A) {
      root.keyInput("left", true)
    } else if (event.key === Qt.Key_Right || event.key === Qt.Key_D) {
      root.keyInput("right", true)
    } else if (event.key === Qt.Key_Space || event.key === Qt.Key_Up || event.key === Qt.Key_W) {
      if (!event.isAutoRepeat) root.keyInput("jump", true)
    } else if (event.key === Qt.Key_Shift || event.key === Qt.Key_K || event.key === Qt.Key_X) {
      if (!event.isAutoRepeat) root.keyInput("dash", true)
    } else if (event.key === Qt.Key_R) {
      root.restartStageRequested()
    } else if (event.key === Qt.Key_N) {
      root.nextStageRequested()
    } else if (event.key === Qt.Key_G) {
      root.randomStageRequested()
    } else if (event.key === Qt.Key_Tab || event.key === Qt.Key_Backtab) {
      root.playerJoined = false
      root.toggleAiRequested()
    } else if (event.key >= Qt.Key_1 && event.key <= Qt.Key_7) {
      root.jumpStageRequested(event.key - Qt.Key_1)
    }
    event.accepted = true
  }

  function handleKeyRelease(event) {
    if (!root.playerJoined) return
    if (event.key === Qt.Key_Left || event.key === Qt.Key_A) root.keyInput("left", false)
    if (event.key === Qt.Key_Right || event.key === Qt.Key_D) root.keyInput("right", false)
    if (event.key === Qt.Key_Space || event.key === Qt.Key_Up || event.key === Qt.Key_W) {
      if (!event.isAutoRepeat) root.keyInput("jump", false)
    }
    event.accepted = true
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
      focusable: ownsKeyboard
      color: theme.darkerBackground
      anchors { top: true; bottom: true; left: true; right: true }
      exclusionMode: ExclusionMode.Ignore
      WlrLayershell.layer: WlrLayer.Overlay
      WlrLayershell.keyboardFocus: (ownsKeyboard && !root.focusPulseOff)
        ? WlrKeyboardFocus.Exclusive
        : WlrKeyboardFocus.None
      WlrLayershell.namespace: "omarchy-platformer-screensaver"

      // Explicit Hyprland focus grab guarantees keyboard events route here
      // even when launched from the Omarchy Menu overlay.
      HyprlandFocusGrab {
        id: focusGrab
        active: root.grabActive && win.ownsKeyboard && win.visible
        windows: [win]
        onActiveChanged: if (active) Qt.callLater(function() { inputCatcher.forceActiveFocus() })
      }

      function acquireFocus() {
        if (!win.ownsKeyboard || !win.visible) return
        Qt.callLater(function() { inputCatcher.forceActiveFocus() })
      }

      onVisibleChanged: acquireFocus()
      onBackingWindowVisibleChanged: acquireFocus()
      onOwnsKeyboardChanged: acquireFocus()

      Timer {
        running: win.visible && win.ownsKeyboard && !inputCatcher.activeFocus
        interval: 120
        repeat: true
        onTriggered: inputCatcher.forceActiveFocus()
      }

      Connections {
        target: root
        function onDropInRequested() { gameCanvas.triggerDropIn() }
        function onKeyInput(name, active) { gameCanvas.setInput(name, active) }
        function onJumpStageRequested(idx) { gameCanvas.jumpToStage(idx) }
        function onNextStageRequested() { gameCanvas.nextStage() }
        function onRandomStageRequested() { gameCanvas.generateRandom(0) }
        function onRestartStageRequested() { gameCanvas.restartStage() }
        function onToggleAiRequested() { gameCanvas.toggleManualMode() }
      }

      PlatformerCanvas {
        id: gameCanvas
        anchors.fill: parent
        themePalette: theme.toPaletteObject()
        paletteRevision: theme.revision
        themeName: theme.themeName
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

        Keys.onPressed: function(event) { root.handleKeyPress(event) }
        Keys.onReleased: function(event) { root.handleKeyRelease(event) }
      }

      MouseArea {
        anchors.fill: parent
        hoverEnabled: true
        cursorShape: root.playerJoined ? Qt.ArrowCursor : Qt.BlankCursor

        property bool hasAnchor: false
        property real anchorX: 0
        property real anchorY: 0

        onEntered: if (win.ownsKeyboard) inputCatcher.forceActiveFocus()

        onPressed: {
          if (root.playerJoined) {
            inputCatcher.forceActiveFocus()
          } else {
            root.requestDismiss()
          }
        }
        onWheel: if (!root.playerJoined) root.requestDismiss()

        onPositionChanged: function(mouse) {
          if (root.playerJoined || !root.dismissArmed) return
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
