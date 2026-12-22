import QtQuick
import "cat.js" as Cat

// Every coat at once, so any of them is one click away.
Grid {
  id: root
  property var current
  property real tile: 72
  signal picked(string coat)

  columns: 4
  spacing: 6

  Repeater {
    model: Cat.COAT_NAMES

    Rectangle {
      id: cell
      required property string modelData
      width: root.tile
      height: root.tile * 1.2
      radius: 6
      // Neither black nor white: both kinds of cat have to show on it.
      color: area.containsMouse ? "#8d99ab" : "#69758a"
      border.width: modelData === root.current ? 3 : 0
      border.color: "#f0ab51"

      Canvas {
        anchors.fill: parent
        onWidthChanged: requestPaint()
        onPaint: {
          var c = getContext("2d"), zoom = width / 290
          c.reset(); c.scale(zoom, zoom); c.translate(-52, -52)
          Cat.drawCat(c, Cat.create(0), Cat.coat(cell.modelData), {}, 0)
        }
      }

      MouseArea {
        id: area
        anchors.fill: parent
        hoverEnabled: true
        cursorShape: Qt.PointingHandCursor
        onClicked: root.picked(cell.modelData)
      }
    }
  }
}
