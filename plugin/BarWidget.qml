import QtQuick
import qs.Ui

// The kitten's place in the bar: dimmed while it is hidden.
BarWidget {
  id: root
  moduleName: "xelland.kitten"
  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight

  property bool popupOpen: false
  function close() { popupOpen = false }

  readonly property var kitten: bar?.shell?.serviceFor(moduleName) ?? null

  WidgetButton {
    id: button
    anchors.fill: parent
    bar: root.bar
    text: "󰄛"
    dimmed: !root.kitten?.shown
    tooltipText: root.kitten?.shown ? "Hide the kitten (right-click: pick a coat)" : "Show the kitten"
    onPressed: mouseButton => {
      if (!root.kitten) return
      if (mouseButton === Qt.RightButton) root.popupOpen = !root.popupOpen
      else root.kitten.toggle()
    }
  }

  PopupCard {
    id: popup
    anchorItem: root
    bar: root.bar
    owner: root
    open: root.popupOpen
    contentWidth: popup.fittedContentWidth(choices.implicitWidth + popup.verticalContentInset)
    contentHeight: popup.fittedContentHeight(choices.implicitHeight)

    Coats {
      id: choices
      current: root.kitten?.coat
      onPicked: coat => { root.close(); root.kitten.wear(coat) }
    }
  }
}
