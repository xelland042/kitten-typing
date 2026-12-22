import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Io
import Quickshell.Services.Mpris
import Quickshell.Wayland
import "cat.js" as Cat

// The kitten on screen. cat.js moves and draws it; this feeds it events and
// stops drawing the moment it sits still.
Item {
  id: root

  property var shell: null
  property var manifest: null
  property bool shown: true
  property bool asleep: false
  readonly property var kit: Cat.create(now())
  readonly property bool playing: Mpris.players.values.some(player => player.isPlaying)
  readonly property bool festive: Cat.festiveNow(config.festive, clock.date)
  readonly property alias coat: config.coat
  readonly property var look: ({
    highlight: config.highlight, outline: config.outline, festive: festive, mouse: config.mouseColor,
    caps: Cat.KEYCAPS[festive ? "festive" : config.keycaps] || Cat.KEYCAPS.cream,
    phones: Cat.HEADPHONES[config.headphones] || Cat.HEADPHONES.orange
  })

  // Where the stage is, in the coordinates all screens share. There can be no
  // screen at all for a moment, while the machine sleeps or wakes.
  readonly property var home: Quickshell.screens.find(s => s.name === config.monitor) || Quickshell.screens[0] || null
  readonly property real stageW: Cat.W * config.scale
  readonly property real stageH: Cat.H * config.scale
  property bool held: false
  property real heldX: 0
  property real heldY: 0
  readonly property real stageX: held || !home ? heldX : home.x + (home.width - stageW) * config.x
  readonly property real stageY: held || !home ? heldY : home.y + (home.height - stageH) * config.y

  signal repaint()

  function now() { return Date.now() / 1000 }
  function go() { asleep = false; frames.running = shown }
  function sound(name) { if (sounds.item) sounds.item.play(name) }

  onLookChanged: go()
  onPlayingChanged: { kit.playing = playing; go() }
  Component.onCompleted: { kit.playing = playing; go() }

  function toggle() { shown = !shown; go() }

  function wear(coat) {
    shown = true
    if (coat === config.coat) return go()
    Cat.swap(kit, Cat.coat(config.coat), now())
    config.coat = coat
    file.writeAdapter()
    go()
  }

  function clamp(v, low, high) { return Math.max(low, Math.min(high, v)) }

  function grab() {
    heldX = stageX
    heldY = stageY
    held = true
    Cat.grab(kit, now())
    sound("boing")
  }

  function drag(dx, dy) {
    var all = Quickshell.screens
    heldX = clamp(heldX + dx, Math.min(...all.map(s => s.x)), Math.max(...all.map(s => s.x + s.width)) - stageW)
    heldY = clamp(heldY + dy, Math.min(...all.map(s => s.y)), Math.max(...all.map(s => s.y + s.height)) - stageH)
    Cat.drag(kit, dx, dy, now())
  }

  // It settles wholly on whichever screen has the middle of it.
  function drop() {
    if (!held) return
    var x = heldX + stageW / 2, y = heldY + stageH / 2
    var target = Quickshell.screens.find(s => x >= s.x && x < s.x + s.width && y >= s.y && y < s.y + s.height) || home
    config.monitor = target.name
    config.x = clamp((heldX - target.x) / (target.width - stageW), 0, 1)
    config.y = clamp((heldY - target.y) / (target.height - stageH), 0, 1)
    held = false
    Cat.drop(kit, now())
    file.writeAdapter()
    go()
  }

  SystemClock { id: clock; precision: SystemClock.Hours }

  FileView {
    id: file
    path: Quickshell.env("HOME") + "/.config/kitten-typing.json"
    blockLoading: true
    watchChanges: true
    onFileChanged: reload()
    onLoadFailed: error => { if (error === FileViewError.FileNotFound) writeAdapter() }

    JsonAdapter {
      id: config
      property var coat: "tuxedo"
      property real scale: 0.8
      property real opacity: 1
      property real x: 0.98
      property real y: 0.98
      property string monitor: ""
      property bool overFullscreen: false
      property bool outline: false
      property bool highlight: true
      property bool letters: false
      property string keycaps: "cream"
      property string mouseColor: "#fbfaf1"
      property string headphones: "orange"
      property string festive: "auto"
      property string keySound: "none"
      property string mouseSound: "none"
      property bool catSounds: false
      property real volume: 0.4
      onCoatChanged: root.go()
    }
  }

  Loader {
    id: sounds
    active: config.keySound !== "none" || config.mouseSound !== "none" || config.catSounds
    source: "Sounds.qml"
    onLoaded: item.config = config
  }

  Connections {
    target: Hyprland
    enabled: root.shown
    function onRawEvent(event) {
      if (event.name !== "custom" || !event.data.startsWith("kitten:")) return
      var what = event.data.split(":"), at = root.now()
      if (what[1] === "key") { Cat.key(root.kit, what[2], at); root.sound("key") }
      else if (what[1] === "shut") Cat.shut(root.kit, at)
      else if (what[1] === "click") { Cat.click(root.kit, what[2], at); root.sound("mouse") }
      else if (what[1] === "move") { var p = what[2].split(","); Cat.move(root.kit, Number(p[0]), Number(p[1]), at) }
      root.go()
    }
  }

  IpcHandler {
    target: "kitten"
    function toggle(): void { root.toggle() }
    function coat(name: string): string {
      if (name !== "next" && !Cat.COATS[name]) return "coats: next " + Cat.COAT_NAMES.join(" ")
      root.wear(name === "next" ? Cat.nextCoat(config.coat) : name)
      return config.coat
    }
  }

  Timer {
    interval: 5000
    repeat: true
    running: root.shown && !root.asleep
    onTriggered: {
      Cat.fidget(root.kit, root.now())
      root.go()
      root.asleep = root.kit.asleep
    }
  }

  FrameAnimation {
    id: frames
    onTriggered: {
      var head = { x: root.stageX + Cat.W * 0.49 * config.scale, y: root.stageY + Cat.H * 0.36 * config.scale }
      if (!Cat.tick(root.kit, root.now(), head)) stop()
      root.repaint()
    }
  }

  // One window per screen, but only the screen the cat is on has it mapped,
  // except while it is carried: then each shows the part of it that is there.
  Variants {
    model: Quickshell.screens

    PanelWindow {
      id: window
      required property var modelData
      screen: modelData
      visible: root.shown && (root.held || modelData === root.home)
      // shortcut: covers the screen so dragging cannot jitter, which redraws all
      // of it per frame; shrink it to the stage if that ever shows up in power use.
      anchors { top: true; bottom: true; left: true; right: true }
      exclusionMode: ExclusionMode.Ignore
      color: "transparent"
      WlrLayershell.layer: config.overFullscreen ? WlrLayer.Overlay : WlrLayer.Top
      WlrLayershell.namespace: "kitten"
      // Only the cat and its desk take the pointer; everything around them clicks
      // through. Spelled out because Region { item } misses its parent moving.
      mask: Region {
        x: stage.x + 108 * config.scale
        y: stage.y + 74 * config.scale
        width: 144 * config.scale
        height: 312 * config.scale
        Region {
          x: stage.x + 18 * config.scale
          y: stage.y + 380 * config.scale
          width: 330 * config.scale
          height: 70 * config.scale
        }
      }

      Item {
        id: stage
        width: root.stageW
        height: root.stageH
        x: root.stageX - window.modelData.x
        y: root.stageY - window.modelData.y
        opacity: config.opacity

        Connections {
          target: root
          function onRepaint() {
            if (!window.visible) return
            desk.x = root.kit.x.deskx * config.scale
            desk.y = root.kit.x.desky * config.scale
            cat.requestPaint()
          }
          function onLookChanged() { desk.requestPaint() }
        }

        Canvas {
          id: desk
          readonly property bool letters: config.letters
          width: parent.width
          height: parent.height
          onWidthChanged: requestPaint()
          onLettersChanged: requestPaint()
          onPaint: {
            var c = getContext("2d")
            c.save(); c.scale(config.scale, config.scale)
            Cat.drawDesk(c, root.look.caps, letters)
            c.restore()
          }
        }

        Canvas {
          id: cat
          width: parent.width
          height: parent.height
          onWidthChanged: requestPaint()
          onPaint: {
            var c = getContext("2d")
            c.save(); c.scale(config.scale, config.scale)
            Cat.draw(c, root.kit, Cat.coat(config.coat), root.look)
            c.restore()
          }
        }

        MouseArea {
          anchors.fill: parent
          hoverEnabled: true
          acceptedButtons: Qt.LeftButton | Qt.RightButton

          property point from
          property point last
          property real stroked: 0

          onPressed: mouse => { from = last = mapToItem(window.contentItem, mouse.x, mouse.y); stroked = 0 }
          onPositionChanged: mouse => {
            var at = mapToItem(window.contentItem, mouse.x, mouse.y), dx = at.x - last.x, dy = at.y - last.y
            last = at
            if (pressedButtons & Qt.LeftButton) {
              if (!root.held && Math.hypot(at.x - from.x, at.y - from.y) > 6) root.grab()
              if (!root.held) return
              root.drag(dx, dy)
            } else if (mouse.y < Cat.H * 0.45 * config.scale) {
              // A pointer passing over is not a stroke.
              stroked += Math.min(20, Math.hypot(dx, dy))
              if (stroked < 90) return
              if (root.now() - root.kit.pet > 1) root.sound("purr")
              Cat.pet(root.kit, root.now())
            }
            root.go()
          }
          onExited: stroked = 0
          onReleased: root.drop()
          onCanceled: root.drop()
          onClicked: mouse => { if (mouse.button === Qt.RightButton) coats.visible = true }
          onWheel: wheel => { config.scale = root.clamp(config.scale + (wheel.angleDelta.y > 0 ? 0.05 : -0.05), 0.4, 2); file.writeAdapter() }
        }
      }

      PopupWindow {
        id: coats
        grabFocus: true
        color: "transparent"
        implicitWidth: panel.width
        implicitHeight: panel.height
        anchor {
          window: window
          rect { x: stage.x; y: stage.y; width: stage.width; height: stage.height }
          edges: Edges.Top
          gravity: Edges.Top
          adjustment: PopupAdjustment.All
        }

        Rectangle {
          id: panel
          width: choices.width + 20
          height: choices.height + 20
          radius: 10
          color: "#2b303b"

          Coats {
            id: choices
            anchors.centerIn: parent
            current: config.coat
            onPicked: coat => { coats.visible = false; root.wear(coat) }
          }
        }
      }
    }
  }
}
