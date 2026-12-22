import QtQuick
import qs.Ui

// The kitten's place in the bar: dimmed while it is hidden.
BarWidget {
  id: root
  moduleName: "xelland.kitten"
  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight

  readonly property var kitten: bar?.shell?.serviceFor(moduleName) ?? null

  WidgetButton {
    id: button
    anchors.fill: parent
    bar: root.bar
    text: "󰄛"
    dimmed: !root.kitten?.shown
    tooltipText: root.kitten?.shown ? "Hide the kitten (right-click: another coat)" : "Show the kitten"
    onPressed: mouseButton => {
      if (!root.kitten) return
      if (mouseButton === Qt.RightButton) root.kitten.nextCoat()
      else root.kitten.toggle()
    }
  }
}
