import QtQuick 2.15
import QtQuick.Window 2.15
import QtQuick.Controls 2.15
import QtMultimedia
import "Components"

Item {
  id: root
  height: Screen.height
  width: Screen.width
  Rectangle {
    id: background
    anchors.fill: parent
    height: parent.height
    width: parent.width
    z: 0
    color: "#1E1E2E"
  }
  // Animated wallpaper support: if Background is a video, play it (muted, looping) and show
  // BackgroundStill underneath as a fallback while it loads.
  property bool bgIsVideo: /\.(mp4|webm|mkv|mov)$/i.test(config.Background)
  Image {
    id: backgroundImage
    anchors.fill: parent
    height: parent.height
    width: parent.width
    fillMode: Image.PreserveAspectCrop
    visible: config.CustomBackground == "true" ? true : false
    z: 1
    source: root.bgIsVideo ? (config.BackgroundStill || "") : config.Background
    asynchronous: false
    cache: true
    mipmap: true
    clip: true
  }
  Video {
    id: backgroundVideo
    anchors.fill: parent
    z: 2
    visible: root.bgIsVideo && config.CustomBackground == "true"
    source: root.bgIsVideo ? Qt.resolvedUrl(config.Background) : ""
    fillMode: VideoOutput.PreserveAspectCrop
    loops: MediaPlayer.Infinite
    muted: true
    autoPlay: true
  }
  Item {
    id: mainPanel
    z: 3
    anchors {
      fill: parent
      margins: 50
    }
    Clock {
      id: time
      visible: config.ClockEnabled == "true" ? true : false
    }
    LoginPanel {
      id: loginPanel
      anchors.fill: parent
    }
  }
}
