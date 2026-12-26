// Workspace overview · Catppuccin Mocha
// Toggle: SUPER + TAB  (runs `overview`, which calls: qs -c overview ipc call overview toggle)
// Click a window to jump to it, click a desktop to go there, Esc / click outside to close,
// number keys 1-0 jump to that desktop.
import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland
import Quickshell.Wayland

ShellRoot {
    id: root
    property bool open: false

    // Catppuccin Mocha
    readonly property color crust: "#11111b"
    readonly property color base: "#1e1e2e"
    readonly property color surface0: "#313244"
    readonly property color surface1: "#45475a"
    readonly property color text: "#cdd6f4"
    readonly property color subtext: "#a6adc8"
    readonly property color mauve: "#cba6f7"
    readonly property color blue: "#89b4fa"

    // Which desktops belong to which screen (matches hyprland.lua)
    function idsFor(name) {
        if (name === "HDMI-A-4") return [1, 2, 3, 4, 5]
        if (name === "HDMI-A-3") return [6, 7, 8, 9, 10]
        return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    }

    IpcHandler {
        target: "overview"
        function toggle(): void { root.open = !root.open }
        function close(): void { root.open = false }
    }

    onOpenChanged: if (open) { Hyprland.refreshWorkspaces(); Hyprland.refreshToplevels() }

    Process { id: proc }
    function hypr(lua, keepOpen) {
        proc.command = ["hyprctl", "eval", lua]
        proc.running = true
        if (!keepOpen) root.open = false
    }
    function moveWindow(addr, id) {
        hypr("hl.dispatch(hl.dsp.window.move({ workspace = '" + id + "', window = 'address:" + addr + "', follow = false }))", true)
        refresh.restart()
    }
    // Drag and drop state, shared by both screens (positions are in global desktop pixels)
    property var dragWin: null        // HyprlandToplevel being dragged
    property real dragW: 0
    property real dragH: 0
    property point dragPos: Qt.point(0, 0)
    property point dragOffset: Qt.point(0, 0)
    property int dropId: -1
    function dropAt(gx, gy) {          // which desktop (on any screen) is under this global point
        for (const inst of screens.instances) {
            const id = inst.cardAt(gx - inst.modelData.x, gy - inst.modelData.y)
            if (id > 0) return id
        }
        return -1
    }
    Timer { id: refresh; interval: 150; onTriggered: { Hyprland.refreshToplevels(); Hyprland.refreshWorkspaces() } }
    function goWorkspace(id) { hypr("hl.dispatch(hl.dsp.focus({ workspace = '" + id + "' }))") }
    function goWindow(addr) { hypr("hl.dispatch(hl.dsp.focus({ window = 'address:" + addr + "' }))") }

    Variants {
        id: screens
        model: Quickshell.screens

        PanelWindow {
            id: win
            required property var modelData
            screen: modelData
            visible: root.open
            color: "transparent"
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.namespace: "overview"
            WlrLayershell.keyboardFocus: root.open ? WlrKeyboardFocus.OnDemand : WlrKeyboardFocus.None

            readonly property var ids: root.idsFor(modelData.name)
            readonly property var hmon: Hyprland.monitorFor(modelData)
            readonly property int activeId: hmon && hmon.activeWorkspace ? hmon.activeWorkspace.id : -1
            // Card size: fit all of this screen's desktops in a row (or two rows if many)
            readonly property int perRow: Math.min(ids.length, 5)
            readonly property real cardW: Math.min(360, (width - 80 - (perRow - 1) * 24) / perRow)
            readonly property real cardH: cardW * modelData.height / modelData.width
            readonly property real scale: cardW / modelData.width

            function stepDesktop(d) {          // scroll: go to next/previous desktop on this screen, stay open
                let i = ids.indexOf(activeId); if (i < 0) i = 0
                const next = ids[(i + d + ids.length) % ids.length]
                root.hypr("hl.dispatch(hl.dsp.focus({ workspace = '" + next + "' }))", true)
                refresh.restart()
            }
            function cardAt(px, py) {           // px/py in window coordinates -> desktop id or -1
                for (let i = 0; i < cards.count; i++) {
                    const c = cards.itemAt(i)
                    const p = c.mapFromItem(null, px, py)
                    if (p.x >= 0 && p.y >= 0 && p.x <= c.width && p.y <= c.height) return c.wsId
                }
                return -1
            }

            Rectangle {
                anchors.fill: parent
                color: Qt.rgba(0.07, 0.07, 0.11, 0.55)
                MouseArea { anchors.fill: parent; onClicked: root.open = false }
                WheelHandler { onWheel: e => win.stepDesktop(e.angleDelta.y < 0 ? 1 : -1) }
            }

            Item {
                id: keys
                anchors.fill: parent
                focus: root.open
                Keys.onPressed: event => {
                    if (event.key === Qt.Key_Escape) { root.open = false; event.accepted = true }
                    else if (event.key >= Qt.Key_1 && event.key <= Qt.Key_9) root.goWorkspace(event.key - Qt.Key_0)
                    else if (event.key === Qt.Key_0) root.goWorkspace(10)
                }
            }

            Column {
                anchors.centerIn: parent
                spacing: 18
                WheelHandler { onWheel: e => win.stepDesktop(e.angleDelta.y < 0 ? 1 : -1) }

                Text {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: "Overview"
                    color: root.mauve
                    font { family: "JetBrainsMono Nerd Font"; pixelSize: 22; bold: true }
                }

                Grid {
                    columns: win.perRow
                    spacing: 24

                    Repeater {
                        id: cards
                        model: win.ids

                        Column {
                            id: card
                            required property int modelData
                            readonly property int wsId: modelData
                            readonly property var windows: Hyprland.toplevels.values.filter(
                                t => t.workspace && t.workspace.id === card.wsId)
                            spacing: 6

                            Text {
                                text: "Desktop " + (card.wsId === 10 ? "0" : card.wsId) + (card.windows.length ? "  ·  " + card.windows.length : "")
                                color: card.wsId === win.activeId ? root.mauve : root.subtext
                                font { family: "JetBrainsMono Nerd Font"; pixelSize: 13; bold: card.wsId === win.activeId }
                            }

                            Rectangle {
                                width: win.cardW; height: win.cardH
                                radius: 12
                                color: root.base
                                clip: true
                                border.color: root.dragWin && root.dropId === card.wsId ? root.blue
                                    : card.wsId === win.activeId ? root.mauve
                                    : bgArea.containsMouse ? root.blue : root.surface1
                                border.width: root.dragWin && root.dropId === card.wsId ? 3 : 2

                                MouseArea {
                                    id: bgArea
                                    anchors.fill: parent
                                    hoverEnabled: true
                                    onClicked: root.goWorkspace(card.wsId)
                                }

                                Text {
                                    visible: card.windows.length === 0
                                    anchors.centerIn: parent
                                    text: "empty"
                                    color: root.surface1
                                    font { family: "JetBrainsMono Nerd Font"; pixelSize: 12 }
                                }

                                Repeater {
                                    model: card.windows

                                    Rectangle {
                                        id: w
                                        required property var modelData
                                        readonly property var ipc: modelData.lastIpcObject || ({})
                                        readonly property var at: ipc.at || [0, 0]
                                        readonly property var sz: ipc.size || [0, 0]
                                        x: (at[0] - win.modelData.x) * win.scale
                                        y: (at[1] - win.modelData.y) * win.scale
                                        width: Math.max(8, sz[0] * win.scale)
                                        height: Math.max(8, sz[1] * win.scale)
                                        z: ipc.floating ? 2 : 1
                                        radius: 6
                                        color: root.surface0
                                        clip: true
                                        border.width: wArea.containsMouse ? 2 : 1
                                        border.color: wArea.containsMouse ? root.blue : root.surface1

                                        ScreencopyView {
                                            anchors.fill: parent
                                            anchors.margins: 1
                                            captureSource: w.modelData.wayland
                                            live: root.open
                                        }
                                        Text {
                                            visible: !w.modelData.wayland
                                            anchors.centerIn: parent
                                            text: w.ipc.class || ""
                                            color: root.text
                                            font { family: "JetBrainsMono Nerd Font"; pixelSize: 10 }
                                        }
                                        opacity: root.dragWin === w.modelData ? 0.35 : 1
                                        MouseArea {
                                            id: wArea
                                            anchors.fill: parent
                                            hoverEnabled: true
                                            preventStealing: true
                                            property point start
                                            property bool dragged: false
                                            onPressed: m => { start = Qt.point(m.x, m.y); dragged = false }
                                            onPositionChanged: m => {
                                                if (!pressed) return
                                                if (!dragged && Math.abs(m.x - start.x) + Math.abs(m.y - start.y) > 6) {
                                                    dragged = true
                                                    root.dragW = w.width; root.dragH = w.height
                                                    root.dragOffset = Qt.point(m.x, m.y)
                                                    root.dragWin = w.modelData
                                                }
                                                if (dragged) {
                                                    const p = mapToItem(null, m.x, m.y)   // keeps coming even past this screen's edge
                                                    root.dragPos = Qt.point(p.x + win.modelData.x, p.y + win.modelData.y)
                                                    root.dropId = root.dropAt(root.dragPos.x, root.dragPos.y)
                                                }
                                            }
                                            onReleased: m => {
                                                if (dragged) {
                                                    const target = root.dropId
                                                    if (target > 0 && target !== card.wsId) root.moveWindow(w.ipc.address, target)
                                                    root.dragWin = null; root.dropId = -1; dragged = false
                                                } else {
                                                    root.goWindow(w.ipc.address)
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                Text {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: "click a window or desktop  ·  drag a window to move it  ·  scroll to flip desktops  ·  1-0 jump  ·  Esc close"
                    color: root.surface1
                    font { family: "JetBrainsMono Nerd Font"; pixelSize: 12 }
                }
            }

            Rectangle {
                visible: root.dragWin !== null
                z: 100
                x: root.dragPos.x - win.modelData.x - root.dragOffset.x
                y: root.dragPos.y - win.modelData.y - root.dragOffset.y
                width: root.dragW; height: root.dragH
                radius: 6
                color: root.surface0
                border.width: 2
                border.color: root.blue
                clip: true
                ScreencopyView {
                    anchors.fill: parent
                    anchors.margins: 2
                    captureSource: root.dragWin ? root.dragWin.wayland : null
                    live: true
                }
            }
        }
    }
}
