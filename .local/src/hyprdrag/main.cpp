#define WLR_USE_UNSTABLE

#include <hyprland/src/Compositor.hpp>
#include <hyprland/src/config/shared/actions/ConfigActions.hpp>
#include <hyprland/src/config/values/types/BoolValue.hpp>
#include <hyprland/src/config/values/types/IntValue.hpp>
#include <hyprland/src/desktop/view/window/Window.hpp>
#include <hyprland/src/input/Keys.hpp>
#include <hyprland/src/ipc/s2/S2.hpp>
#include <hyprland/src/layout/LayoutManager.hpp>
#include <hyprland/src/layout/supplementary/DragController.hpp>
#include <hyprland/src/layout/target/Target.hpp>
#include <hyprland/src/managers/input/InputManager.hpp>
#include <hyprland/src/output/Monitor.hpp>
#include <hyprland/src/plugins/PluginAPI.hpp>
#include <hyprland/src/state/MonitorState.hpp>
#include <hyprland/src/workspace/HLWorkspace.hpp>

#include <algorithm>
#include <cmath>
#include <format>
#include <string>

extern "C" {
#include <lauxlib.h>
#include <lua.h>
}

static HANDLE g_handle = nullptr;

struct SDragDropState {
    struct {
        SP<Config::Values::CBoolValue> enabled;
        SP<Config::Values::CBoolValue> follow;
        SP<Config::Values::CIntValue>  barX;
        SP<Config::Values::CIntValue>  barYMax;
        SP<Config::Values::CIntValue>  barPad;
        SP<Config::Values::CIntValue>  buttonW;
        SP<Config::Values::CIntValue>  buttonGap;
    } config;

    CHyprSignalListener motionListener;
    CHyprSignalListener endedListener;

    bool                active    = false;
    PHLWINDOWREF        window;
    uint32_t            origWs    = 0;
    bool                wasTiled  = false;
    Vector2D            origRelPos;
    Vector2D            origSize;
    uint32_t            hoveredWs = 0;
};

static UP<SDragDropState> g_state;

static void postDragEvent(const std::string& data) {
    if (IPC::Socket2::sock())
        IPC::Socket2::sock()->postEvent({"hyprdrag", data});
}

static uint32_t workspaceBaseForMonitor(const PHLMONITOR& mon) {
    if (mon && mon->m_name == "HDMI-A-3")
        return 5; // right screen: desktops 6..10
    return 0;     // left screen (HDMI-A-4) or fallback: desktops 1..5
}

static uint32_t hitTestWorkspace(const Vector2D& globalPos) {
    if (!g_state || !State::monitorState())
        return 0;

    PHLMONITOR mon = nullptr;
    for (const auto& m : State::monitorState()->monitors()) {
        if (!m)
            continue;
        if (globalPos.x >= m->m_position.x && globalPos.x < m->m_position.x + m->m_size.x &&
            globalPos.y >= m->m_position.y && globalPos.y < m->m_position.y + m->m_size.y) {
            mon = m;
            break;
        }
    }
    if (!mon)
        return 0;

    const double lx = globalPos.x - mon->m_position.x;
    const double ly = globalPos.y - mon->m_position.y;

    const double barX      = static_cast<double>(g_state->config.barX->value());
    const double barYMax   = static_cast<double>(g_state->config.barYMax->value());
    const double barPad    = static_cast<double>(g_state->config.barPad->value());
    const double buttonW   = static_cast<double>(g_state->config.buttonW->value());
    const double buttonGap = static_cast<double>(g_state->config.buttonGap->value());

    if (ly < 0.0 || ly > barYMax)
        return 0;

    const double pillW = 2.0 * barPad + 5.0 * buttonW + 4.0 * buttonGap;
    if (lx < barX || lx > barX + pillW)
        return 0;

    const double rel    = lx - (barX + barPad);
    const double stride = buttonW + buttonGap;
    int          idx    = static_cast<int>(std::floor((rel + buttonGap * 0.5) / stride));
    idx                 = std::clamp(idx, 0, 4);

    return workspaceBaseForMonitor(mon) + static_cast<uint32_t>(idx) + 1;
}

static void onDragMotion() {
    if (!g_state || !g_state->config.enabled->value() || !g_layoutManager || !g_pInputManager)
        return;

    const auto& dc = g_layoutManager->dragController();
    if (!dc || dc->mode() != MBIND_MOVE)
        return;

    const auto target = dc->target();
    if (!target)
        return;

    const auto win = target->window();
    if (!Desktop::View::validMapped(win))
        return;

    if (!g_state->active) {
        g_state->active   = true;
        g_state->window   = win;
        g_state->wasTiled = dc->draggingTiled();
        g_state->origWs   = (win->m_workspace && win->m_workspace->numberedID()) ? *win->m_workspace->numberedID() : 0;

        if (!g_state->wasTiled) {
            const auto box    = win->getWindowMainSurfaceBox();
            const auto srcMon = win->m_monitor.lock();
            g_state->origRelPos = srcMon ? (box.pos() - srcMon->m_position) : box.pos();
            g_state->origSize   = box.size();
        }

        postDragEvent(std::format("start,{}", g_state->origWs));
    }

    const uint32_t ws = hitTestWorkspace(g_pInputManager->getMouseCoordsInternal());
    if (ws != g_state->hoveredWs) {
        g_state->hoveredWs = ws;
        postDragEvent(std::format("hover,{}", ws));
    }
}

static void onDragEnded() {
    if (!g_state || !g_state->active)
        return;

    const auto     win      = g_state->window.lock();
    const uint32_t origWs   = g_state->origWs;
    const bool     wasTiled = g_state->wasTiled;
    const Vector2D origRel  = g_state->origRelPos;
    const Vector2D origSize = g_state->origSize;

    g_state->active    = false;
    g_state->hoveredWs = 0;
    g_state->window.reset();

    postDragEvent("end");

    if (!g_state->config.enabled->value() || !g_pInputManager || !Desktop::View::validMapped(win))
        return;

    const uint32_t targetWs = hitTestWorkspace(g_pInputManager->getMouseCoordsInternal());
    if (targetWs == 0 || targetWs == origWs)
        return;

    const bool shiftHeld = (g_pInputManager->getModsFromAllKBs() & Input::HL_MODIFIER_SHIFT) != Input::HL_MODIFIER_NONE;
    const bool follow    = g_state->config.follow->value() ^ shiftHeld;

    const uint32_t curWs = (win->m_workspace && win->m_workspace->numberedID()) ? *win->m_workspace->numberedID() : 0;
    if (curWs != targetWs) {
        (void)Config::Actions::moveToWorkspace(std::to_string(targetWs), !follow, win);
    } else if (follow && win->m_workspace) {
        (void)Config::Actions::changeWorkspace(win->m_workspace);
    }

    if (!wasTiled && win->isFloating() && g_layoutManager) {
        const auto dstMon = win->m_monitor.lock();
        if (dstMon && win->layoutTarget()) {
            const double padTop    = dstMon->m_reservedArea.top() + 30.0; // Waybar + hyprbars titlebar
            const double padSide   = 12.0;
            const double padBottom = dstMon->m_reservedArea.bottom() + 12.0;

            const double minX = dstMon->m_position.x + dstMon->m_reservedArea.left() + padSide;
            const double minY = dstMon->m_position.y + padTop;
            const double maxX = std::max(minX, dstMon->m_position.x + dstMon->m_size.x - dstMon->m_reservedArea.right() - padSide - origSize.x);
            const double maxY = std::max(minY, dstMon->m_position.y + dstMon->m_size.y - padBottom - origSize.y);

            const double nx = std::clamp(dstMon->m_position.x + origRel.x, minX, maxX);
            const double ny = std::clamp(dstMon->m_position.y + origRel.y, minY, maxY);
            g_layoutManager->setTargetGeom(CBox{nx, ny, origSize.x, origSize.y}, win->layoutTarget());
        }
    }
}

static int luaEmitPreview(lua_State* L) {
    const char* data = luaL_checkstring(L, 1);
    postDragEvent(data);
    return 0;
}

APICALL EXPORT std::string PLUGIN_API_VERSION() {
    return HYPRLAND_API_VERSION;
}

APICALL EXPORT PLUGIN_DESCRIPTION_INFO PLUGIN_INIT(HANDLE handle) {
    g_handle = handle;

    const std::string HASH        = __hyprland_api_get_hash();
    const std::string CLIENT_HASH = __hyprland_api_get_client_hash();
    auto              stripHg     = [](std::string s) {
        if (auto p = s.find("_hg_"); p != std::string::npos) {
            auto e = s.find("_hc_", p);
            if (e != std::string::npos)
                s.erase(p, e - p);
        }
        return s;
    };
    if (stripHg(HASH) != stripHg(CLIENT_HASH)) {
        HyprlandAPI::addNotification(g_handle, "[hyprdrag] Version mismatch (rebuild with hypr-plugins-build)",
                                     CHyprColor{1.0, 0.2, 0.2, 1.0}, 5000);
        throw std::runtime_error("[hyprdrag] Version mismatch");
    }

    g_state = makeUnique<SDragDropState>();

    g_state->config.enabled   = makeShared<Config::Values::CBoolValue>("plugin:hyprdrag:enabled", "Enable dragging windows onto top-bar desktop numbers", true);
    g_state->config.follow    = makeShared<Config::Values::CBoolValue>("plugin:hyprdrag:follow", "Switch to target desktop when dropping a window (hold Shift to invert)", false);
    g_state->config.barX      = makeShared<Config::Values::CIntValue>("plugin:hyprdrag:bar_x", "Monitor-local X start of the workspace pill", 150);
    g_state->config.barYMax   = makeShared<Config::Values::CIntValue>("plugin:hyprdrag:bar_y_max", "Monitor-local bottom Y of the drop zone", 54);
    g_state->config.barPad    = makeShared<Config::Values::CIntValue>("plugin:hyprdrag:bar_pad", "Horizontal inner padding of the workspace pill", 5);
    g_state->config.buttonW   = makeShared<Config::Values::CIntValue>("plugin:hyprdrag:button_w", "Width of each desktop drop target button", 32);
    g_state->config.buttonGap = makeShared<Config::Values::CIntValue>("plugin:hyprdrag:button_gap", "Gap between desktop drop target buttons", 2);

    HyprlandAPI::addConfigValueV2(g_handle, g_state->config.enabled);
    HyprlandAPI::addConfigValueV2(g_handle, g_state->config.follow);
    HyprlandAPI::addConfigValueV2(g_handle, g_state->config.barX);
    HyprlandAPI::addConfigValueV2(g_handle, g_state->config.barYMax);
    HyprlandAPI::addConfigValueV2(g_handle, g_state->config.barPad);
    HyprlandAPI::addConfigValueV2(g_handle, g_state->config.buttonW);
    HyprlandAPI::addConfigValueV2(g_handle, g_state->config.buttonGap);

    HyprlandAPI::addLuaFunction(g_handle, "hyprdrag", "emit", ::luaEmitPreview);

    if (g_layoutManager && g_layoutManager->dragController()) {
        g_state->motionListener = g_layoutManager->dragController()->m_events.motion.listen([] { onDragMotion(); });
        g_state->endedListener  = g_layoutManager->dragController()->m_events.ended.listen([] { onDragEnded(); });
    }

    HyprlandAPI::reloadConfig();

    return {"hyprdrag", "Drag windows onto top-bar desktop numbers to move them across desktops.", "local", "1.0"};
}

APICALL EXPORT void PLUGIN_EXIT() {
    if (g_state && g_state->active)
        postDragEvent("end");
    g_state.reset();
}
