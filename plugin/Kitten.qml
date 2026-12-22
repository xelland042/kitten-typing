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
  readonly property var look: ({
    highlight: config.highlight, outline: config.outline, mouse: config.mouseColor,
    caps: Cat.KEYCAPS[config.keycaps] || Cat.KEYCAPS.cream,
    phones: Cat.HEADPHONES[config.headphones] || Cat.HEADPHONES.orange
  })

  function now() { return Date.now() / 1000 }
  function go() { asleep = false; frames.running = shown }
  function sound(name) { if (sounds.item) sounds.item.play(name) }

  onLookChanged: { desk.requestPaint(); go() }
  onPlayingChanged: { kit.playing = playing; go() }
  Component.onCompleted: { kit.playing = playing; go() }

  function wear(coat) {
    Cat.swap(kit, Cat.coat(config.coat), now())
    config.coat = coat
    file.writeAdapter()
    go()
  }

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
      property string keySound: "none"
      property string mouseSound: "none"
      property bool catSounds: false
      property real volume: 0.4
      onCoatChanged: root.go()
      onLettersChanged: desk.requestPaint()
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
      else if (what[1] === "click") { Cat.click(root.kit, at); root.sound("mouse") }
      else if (what[1] === "move") { var p = what[2].split(","); Cat.move(root.kit, Number(p[0]), Number(p[1]), at) }
      root.go()
    }
  }

  IpcHandler {
    target: "kitten"
    function toggle(): void { root.shown = !root.shown; root.go() }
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
      var head = { x: window.screen.x + stage.x + Cat.W * 0.49 * config.scale, y: window.screen.y + stage.y + Cat.H * 0.36 * config.scale }
      if (!Cat.tick(root.kit, root.now(), head)) stop()
      desk.x = root.kit.x.deskx * config.scale
      desk.y = root.kit.x.desky * config.scale
      cat.requestPaint()
    }
  }

  PanelWindow {
    id: window
    visible: root.shown
    screen: Quickshell.screens.find(s => s.name === config.monitor) || Quickshell.screens[0]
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
      property bool held: false
      property real heldX: 0
      property real heldY: 0
      width: Cat.W * config.scale
      height: Cat.H * config.scale
      x: held ? heldX : (window.width - width) * config.x
      y: held ? heldY : (window.height - height) * config.y
      opacity: config.opacity

      Canvas {
        id: desk
        width: parent.width
        height: parent.height
        onWidthChanged: requestPaint()
        onPaint: {
          var c = getContext("2d")
          c.save(); c.scale(config.scale, config.scale)
          Cat.drawDesk(c, root.look.caps, config.letters)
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
            if (!stage.held && Math.hypot(at.x - from.x, at.y - from.y) > 6) {
              stage.heldX = stage.x; stage.heldY = stage.y; stage.held = true
              Cat.grab(root.kit, root.now()); root.sound("boing")
            }
            if (!stage.held) return
            stage.heldX = Math.max(0, Math.min(window.width - stage.width, stage.heldX + dx))
            stage.heldY = Math.max(0, Math.min(window.height - stage.height, stage.heldY + dy))
            Cat.drag(root.kit, dx, dy, root.now())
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
        onReleased: letGo()
        onCanceled: letGo()
        onClicked: mouse => { if (mouse.button === Qt.RightButton) root.wear(Cat.nextCoat(config.coat)) }
        onWheel: wheel => { config.scale = Math.max(0.4, Math.min(2, config.scale + (wheel.angleDelta.y > 0 ? 0.05 : -0.05))); file.writeAdapter() }

        function letGo() {
          if (!stage.held) return
          config.x = stage.heldX / (window.width - stage.width)
          config.y = stage.heldY / (window.height - stage.height)
          stage.held = false
          Cat.drop(root.kit, root.now())
          file.writeAdapter()
          root.go()
        }
      }
    }
  }
}
