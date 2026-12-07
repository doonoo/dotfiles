// Wallpaper picker · Catppuccin Mocha
// Opened by `wallpaper pick` (SUPER + SHIFT + W, or clicking the wallpaper button in the bar).
// The selected / hovered wallpaper plays a live preview if it's animated.
// Type to search · arrows or scroll to move · Enter or click to apply · Esc to close.
import QtQuick
import QtQuick.Controls
import Qt.labs.folderlistmodel
import QtMultimedia
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland
import Quickshell.Wayland

ShellRoot {
    id: root
    property bool open: false
    property string current: ""          // full path of the wallpaper in use
    readonly property string home: Quickshell.env("HOME")
    readonly property string dir: home + "/Pictures/Wallpapers"
    readonly property string thumbs: home + "/.cache/wallpaper-thumbs"
    readonly property string previews: home + "/.cache/wallpaper-previews"
    readonly property var exts: ["png", "jpg", "jpeg", "webp", "gif", "mp4", "webm", "mkv", "mov"]

    // Catppuccin Mocha
    readonly property color crust: "#11111b"
    readonly property color base: "#1e1e2e"
    readonly property color surface0: "#313244"
    readonly property color surface1: "#45475a"
    readonly property color overlay0: "#6c7086"
    readonly property color text: "#cdd6f4"
    readonly property color subtext: "#a6adc8"
    readonly property color mauve: "#cba6f7"
    readonly property color blue: "#89b4fa"
    readonly property string font: "JetBrainsMono Nerd Font"

    IpcHandler {
        target: "picker"
        function open(): void { root.show() }
        function close(): void { root.open = false }
        function toggle(): void { if (root.open) root.open = false; else root.show() }
    }

    function show() {
        readCurrent.running = true
        root.open = true
    }

    Process {
        id: readCurrent
        command: ["readlink", "-f", root.home + "/.cache/current_wallpaper"]
        stdout: StdioCollector { onStreamFinished: root.current = this.text.trim() }
    }
    Process { id: apply }
    function choose(path) {
        apply.command = ["wallpaper", path]
        apply.running = true
        root.open = false
    }

    function screenToUse() {
        const want = Hyprland.focusedMonitor ? Hyprland.focusedMonitor.name : ""
        for (const s of Quickshell.screens) if (s.name === want) return s
        return Quickshell.screens[0]
    }

    PanelWindow {
        id: win
        screen: root.screenToUse()
        visible: root.open
        color: "transparent"
        anchors { top: true; bottom: true; left: true; right: true }
        exclusionMode: ExclusionMode.Ignore
        WlrLayershell.layer: WlrLayer.Overlay
        WlrLayershell.namespace: "wallpicker"
        WlrLayershell.keyboardFocus: root.open ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None

        onVisibleChanged: if (visible) { search.text = ""; search.forceActiveFocus(); jumpToCurrent.restart() }

        Rectangle {               // dim backdrop, click to close
            anchors.fill: parent
            color: Qt.rgba(0.07, 0.07, 0.11, 0.45)
            MouseArea { anchors.fill: parent; onClicked: root.open = false }
        }

        Rectangle {
            id: panel
            width: Math.min(parent.width - 120, 1240)
            height: Math.min(parent.height - 120, 820)
            anchors.centerIn: parent
            radius: 18
            color: Qt.rgba(0.118, 0.118, 0.18, 0.94)
            border.width: 2
            border.color: root.mauve
            MouseArea { anchors.fill: parent }   // clicks inside don't close

            Column {
                anchors.fill: parent
                anchors.margins: 22
                spacing: 16

                Row {                                   // header: title + search
                    width: parent.width
                    spacing: 14
                    Text {
                        text: "\u{F02E9}  Wallpaper"
                        color: root.mauve
                        font { family: root.font; pixelSize: 20; bold: true }
                        anchors.verticalCenter: parent.verticalCenter
                    }
                    Rectangle {
                        width: parent.width - 220
                        height: 40
                        radius: 12
                        color: root.surface0
                        border.width: search.activeFocus ? 1 : 0
                        border.color: root.blue
                        TextField {
                            id: search
                            anchors.fill: parent
                            leftPadding: 14
                            color: root.text
                            placeholderText: "Search…"
                            placeholderTextColor: root.overlay0
                            font { family: root.font; pixelSize: 15 }
                            background: null
                            Keys.onPressed: e => {
                                if (e.key === Qt.Key_Escape) { root.open = false; e.accepted = true }
                                else if (e.key === Qt.Key_Return || e.key === Qt.Key_Enter) {
                                    if (grid.currentItem) root.choose(grid.currentItem.path); e.accepted = true
                                }
                                else if (e.key === Qt.Key_Right) { grid.moveCurrentIndexRight(); e.accepted = true }
                                else if (e.key === Qt.Key_Left)  { grid.moveCurrentIndexLeft();  e.accepted = true }
                                else if (e.key === Qt.Key_Down)  { grid.moveCurrentIndexDown();  e.accepted = true }
                                else if (e.key === Qt.Key_Up)    { grid.moveCurrentIndexUp();    e.accepted = true }
                            }
                        }
                    }
                    Text {
                        text: grid.count + " wallpapers"
                        color: root.overlay0
                        font { family: root.font; pixelSize: 13 }
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                GridView {
                    id: grid
                    width: parent.width
                    height: parent.height - 56 - 30
                    clip: true
                    cellWidth: Math.floor(width / 4)
                    cellHeight: Math.floor(cellWidth * 9 / 16) + 40
                    highlightMoveDuration: 120
                    keyNavigationWraps: true
                    boundsBehavior: Flickable.StopAtBounds
                    ScrollBar.vertical: ScrollBar { policy: ScrollBar.AsNeeded }

                    model: FolderListModel {
                        id: files
                        folder: "file://" + root.dir
                        showDirs: false
                        caseSensitive: false
                        sortField: FolderListModel.Name
                        nameFilters: {
                            const q = search.text.trim() ? "*" + search.text.trim() + "*" : "*"
                            return root.exts.map(e => q + "." + e)
                        }
                    }

                    delegate: Item {
                        id: card
                        required property int index
                        required property string fileName
                        required property string filePath
                        required property string fileBaseName
                        required property string fileSuffix
                        readonly property string path: filePath
                        readonly property bool isVideo: /^(mp4|webm|mkv|mov)$/i.test(fileSuffix)
                        readonly property bool isGif: /^gif$/i.test(fileSuffix)
                        readonly property bool selected: GridView.isCurrentItem
                        readonly property bool live: root.open && selected && (isVideo || isGif)
                        readonly property bool isCurrent: filePath === root.current
                        width: grid.cellWidth
                        height: grid.cellHeight

                        Rectangle {
                            id: frame
                            anchors { fill: parent; margins: 8 }
                            radius: 12
                            color: card.selected ? root.surface0 : "transparent"
                            border.width: card.selected ? 2 : 0
                            border.color: root.mauve

                            Rectangle {
                                id: pic
                                anchors { top: parent.top; left: parent.left; right: parent.right; margins: 8 }
                                height: width * 9 / 16
                                radius: 9
                                color: root.crust
                                clip: true

                                Image {
                                    anchors.fill: parent
                                    source: "file://" + root.thumbs + "/" + card.fileBaseName + ".jpg"
                                    fillMode: Image.PreserveAspectCrop
                                    asynchronous: true
                                    sourceSize.width: 480
                                    cache: true
                                }
                                Loader {                       // live preview for videos
                                    anchors.fill: parent
                                    active: card.live && card.isVideo
                                    sourceComponent: Video {
                                        source: "file://" + root.previews + "/" + card.fileBaseName + ".mp4"
                                        fillMode: VideoOutput.PreserveAspectCrop
                                        loops: MediaPlayer.Infinite
                                        muted: true
                                        autoPlay: true
                                        // no preview clip yet? play the wallpaper itself
                                        onErrorOccurred: if (source.toString().indexOf("/wallpaper-previews/") >= 0)
                                                             source = "file://" + card.filePath
                                    }
                                }
                                Loader {                       // live preview for GIFs
                                    anchors.fill: parent
                                    active: card.live && card.isGif
                                    sourceComponent: AnimatedImage {
                                        source: "file://" + card.filePath
                                        fillMode: Image.PreserveAspectCrop
                                        playing: true
                                    }
                                }
                                Rectangle {                    // "in use" badge
                                    visible: card.isCurrent
                                    anchors { top: parent.top; right: parent.right; margins: 6 }
                                    width: badge.width + 14; height: 22; radius: 11
                                    color: root.mauve
                                    Text {
                                        id: badge
                                        anchors.centerIn: parent
                                        text: "\u{F012C} in use"
                                        color: root.crust
                                        font { family: root.font; pixelSize: 11; bold: true }
                                    }
                                }
                            }

                            Text {
                                anchors { top: pic.bottom; topMargin: 7; left: parent.left; right: parent.right; leftMargin: 10; rightMargin: 10 }
                                horizontalAlignment: Text.AlignHCenter
                                elide: Text.ElideRight
                                text: (card.isVideo || card.isGif ? "\u{F040A} " : "") + card.fileBaseName
                                color: card.selected ? root.mauve : root.subtext
                                font { family: root.font; pixelSize: 12; bold: card.selected }
                            }

                            MouseArea {
                                anchors.fill: parent
                                hoverEnabled: true
                                onEntered: grid.currentIndex = card.index     // hover = select = live preview
                                onClicked: root.choose(card.filePath)
                            }
                        }
                    }
                }

                Text {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: "type to search  ·  arrows / scroll to move  ·  Enter or click to apply  ·  Esc to close"
                    color: root.surface1
                    font { family: root.font; pixelSize: 12 }
                }
            }
        }

        Timer {     // once the list has loaded, start on the wallpaper in use
            id: jumpToCurrent
            interval: 120
            onTriggered: {
                if (files.status !== FolderListModel.Ready) { restart(); return }
                const i = files.indexOf("file://" + root.current)
                grid.currentIndex = i >= 0 ? i : 0
                grid.positionViewAtIndex(grid.currentIndex, GridView.Center)
            }
        }
    }
}
