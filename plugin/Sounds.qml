import QtQuick
import QtMultimedia

// In a file of its own so Qt Multimedia is only loaded once a sound is turned on.
Item {
  id: root
  property var config

  function play(name) {
    var effect = { key: keys, mouse: clicks, purr: purr, boing: boing }[name]
    if (effect.source != "") effect.play()
  }
  function url(name) { return name === "none" ? "" : Qt.resolvedUrl("sounds/" + name + ".wav") }

  SoundEffect { id: keys; source: root.url(root.config.keySound); volume: root.config.volume }
  SoundEffect { id: clicks; source: root.url(root.config.mouseSound); volume: root.config.volume }
  SoundEffect { id: purr; source: root.config.catSounds ? root.url("purr") : ""; volume: root.config.volume }
  SoundEffect { id: boing; source: root.config.catSounds ? root.url("boing") : ""; volume: root.config.volume }
}
