-- ── Keybindings ─────────────────────────────────────────
-- Press SUPER + /  to see all of these in a searchable list.
local mod = "SUPER"
local d   = hl.dsp

local terminal    = "kitty"
local fileManager = "dolphin"
local browser     = "brave"
local launcher    = "rofi -show drun"

_G.KEYBIND_ACTIONS = {}
local function bind(keys, action, desc, opts)
    opts = opts or {}
    opts.description = desc
    _G.KEYBIND_ACTIONS[#_G.KEYBIND_ACTIONS + 1] = { keys = keys, desc = desc, action = action }
    hl.bind(keys, action, opts)
end

-- Run any registered Hyprland bind by its description (used when clicking items in `keybinds`)
function run_keybind_by_desc(desc)
    for _, b in ipairs(_G.KEYBIND_ACTIONS) do
        if b.desc == desc then
            if type(b.action) == "function" then
                b.action()
            else
                hl.dispatch(b.action)
            end
            return
        end
    end
end

-- Apps
bind(mod .. " + Q",            d.exec_cmd(terminal),    "Terminal")
bind(mod .. " + RETURN",       d.exec_cmd(terminal),    "Terminal")
bind(mod .. " + E",            d.exec_cmd(fileManager), "File manager")
bind(mod .. " + SHIFT + E",    d.exec_cmd("kitty --class yazi-float yazi"), "File manager in a terminal (yazi)")
bind(mod .. " + B",            d.exec_cmd(browser),     "Browser")
bind(mod .. " + R",            d.exec_cmd(launcher),    "App launcher")
bind(mod .. " + SPACE",        d.exec_cmd(launcher),    "App launcher")
bind(mod .. " + PERIOD",       d.exec_cmd("rofi -show run"), "Run command")
bind(mod .. " + SHIFT + V",    d.exec_cmd("cliphist list | rofi -dmenu -p 'Clipboard' -display-columns 2 | cliphist decode | wl-copy"), "Clipboard history")
bind(mod .. " + SLASH",        d.exec_cmd("keybinds"),      "Hotkeys for current app (smart cheat sheet)")
bind(mod .. " + SHIFT + SLASH", d.exec_cmd("keybinds pick"), "Pick any app's cheat sheet / search all hotkeys")
bind(mod .. " + SHIFT + B",    d.exec_cmd("btop-float"), "System monitor")
bind(mod .. " + SHIFT + M",    d.exec_cmd("cava-float"), "Audio visualizer (cava)")
bind(mod .. " + ALT + A",      d.exec_cmd("audio-switch"), "Switch audio output")
bind(mod .. " + A",            d.exec_cmd("claude-term continue"), "Claude Code: continue last chat")
bind(mod .. " + SHIFT + A",    d.exec_cmd("claude-term resume"),   "Claude Code: pick a past chat")
bind(mod .. " + CTRL + A",     d.exec_cmd("claude-term new"),      "Claude Code: new chat")
bind(mod .. " + D",            d.exec_cmd("claude-desktop"),       "Claude Desktop")
bind(mod .. " + SHIFT + D",    d.exec_cmd("deepseek-harness"),     "DeepSeek Harness Desktop")
bind(mod .. " + CTRL + D",     d.exec_cmd("kitty --class deepseek --directory \"$HOME\" fish -C dsh-tui"), "DeepSeek TUI")
bind(mod .. " + U",            d.exec_cmd("agy-term continue"), "Antigravity CLI: continue last chat")
bind(mod .. " + SHIFT + U",    d.exec_cmd("agy-term view"),     "Antigravity CLI: all chats (Agent View)")
bind(mod .. " + CTRL + U",     d.exec_cmd("agy-term new"),      "Antigravity CLI: new chat")
bind(mod .. " + Y",            d.exec_cmd("antigravity"),       "Antigravity App")
bind(mod .. " + O",            d.exec_cmd("chatgpt"),           "ChatGPT Desktop")
bind(mod .. " + SHIFT + O",    d.exec_cmd("kitty --class codex --directory \"$HOME\" fish -C codex"), "Codex CLI (OpenAI)")

-- Helpers
bind("ALT + TAB",              d.exec_cmd("rofi -show window"), "Switch window (search open windows)")
bind(mod .. " + COMMA",        d.exec_cmd("rofi -modi emoji -show emoji"), "Emoji picker")
bind(mod .. " + EQUAL",        d.exec_cmd("rofi -show calc -modi calc -no-show-match -no-sort -calc-command \"echo -n '{result}' | wl-copy\""), "Calculator (Enter copies the result)")
bind(mod .. " + SHIFT + T",    d.exec_cmd("ocr"),          "Copy text from a screen area (OCR)")
bind(mod .. " + G",            d.exec_cmd("gamemode"),     "Game mode on/off (effects off, more FPS)")
bind(mod .. " + I",            d.exec_cmd("hypr-settings"), "Settings")
bind(mod .. " + K",            d.exec_cmd("hyprctl switchxkblayout all next"), "Switch keyboard layout (US / US International)")

-- Session
bind(mod .. " + L",            d.exec_cmd("loginctl lock-session"), "Lock screen")
bind(mod .. " + M",            d.exec_cmd("wlogout -b 5 -T 400 -B 400"), "Power menu")
bind(mod .. " + N",            d.exec_cmd("swaync-client -t -sw"), "Notification center")
bind(mod .. " + W",            d.exec_cmd("wallpaper random"),     "Random wallpaper")
bind(mod .. " + SHIFT + W",    d.exec_cmd("wallpaper pick"),       "Pick wallpaper")
bind(mod .. " + ALT + W",      d.exec_cmd("wallpaper auto"),       "Auto-change wallpaper (pick interval)")
bind(mod .. " + SHIFT + N",    d.exec_cmd("nightlight"),           "Toggle night light")
bind(mod .. " + SHIFT + R",    d.exec_cmd("pkill -x waybar"), "Restart top bar")

-- Screenshots & color picker
bind("Print",                  d.exec_cmd("hyprshot -m region --raw | satty --filename - --output-filename ~/Pictures/Screenshots/$(date +%F_%H-%M-%S).png --copy-command wl-copy --early-exit"), "Screenshot region (annotate)")
bind("SHIFT + Print",          d.exec_cmd("hyprshot -m output -o ~/Pictures/Screenshots"), "Screenshot monitor")
bind(mod .. " + Print",        d.exec_cmd("hyprshot -m window -o ~/Pictures/Screenshots"), "Screenshot window")
bind("CTRL + Print",           d.exec_cmd("screenrec region"), "Record screen area (press again to stop)")
bind("CTRL + SHIFT + Print",   d.exec_cmd("screenrec screen"), "Record whole monitor (press again to stop)")
bind("CTRL + ALT + Print",     d.exec_cmd("screenrec audio"),  "Recording sound: off / computer / mic / both")
bind(mod .. " + SHIFT + S",    d.exec_cmd("hyprshot -m region --clipboard-only"), "Screenshot region to clipboard")
bind(mod .. " + SHIFT + C",    d.exec_cmd("hyprpicker -a -f hex"), "Color picker")

-- Windows
bind(mod .. " + C",            d.window.close(),                         "Close window")
bind(mod .. " + V",            function()
    -- float at a comfortable size in the middle of the screen (or tile it again)
    local w = hl.get_active_window()
    local was_floating = w and w.floating   -- read it before it changes
    hl.dispatch(d.window.float({ action = "toggle" }))
    if w and not was_floating then
        hl.timer(function()                  -- wait a moment for it to become floating
            local m = hl.get_active_monitor()
            hl.dispatch(d.window.resize({ x = math.floor(m.width * 0.6), y = math.floor(m.height * 0.65) }))
            hl.dispatch(d.window.center())
        end, { timeout = 60, type = "oneshot" })
    end
end,                                                                     "Float / tile window (floats centered)")
bind(mod .. " + F",            d.window.fullscreen({ mode = "fullscreen", action = "toggle" }), "Fullscreen")
bind(mod .. " + SHIFT + F",    d.window.fullscreen({ mode = "maximized",  action = "toggle" }), "Maximize")
bind(mod .. " + P",            d.window.pseudo(),                        "Pseudo-tile")
bind(mod .. " + J",            d.layout("togglesplit"),                  "Toggle split direction")
bind(mod .. " + T",            d.window.pin(),                           "Pin floating window")
bind(mod .. " + TAB",          d.exec_cmd("overview"),                   "Overview: all desktops with live previews")

for _, dir in ipairs({ "left", "right", "up", "down" }) do
    bind(mod .. " + " .. dir,             d.focus({ direction = dir }),       "Focus " .. dir)
    bind(mod .. " + SHIFT + " .. dir,     d.window.move({ direction = dir }), "Move window " .. dir)
    bind(mod .. " + ALT + " .. dir,       d.window.swap({ direction = dir }), "Swap window with the one " .. dir)
    bind(mod .. " + CTRL + SHIFT + " .. dir, d.window.move({ into_or_create_group = dir }), "Tabs: stack this window with the one " .. dir)
end

-- Tabs: stack windows in one spot with a tab bar (drag a window onto the bar to add it)
bind(mod .. " + X",             d.group.toggle(),                   "Tabs: turn this window into a tab group / undo")
bind(mod .. " + bracketright",  d.group.next(),                     "Tabs: next tab")
bind(mod .. " + bracketleft",   d.group.prev(),                     "Tabs: previous tab")
bind(mod .. " + SHIFT + X",     d.window.move({ out_of_group = "right" }), "Tabs: take this tab out of the group")

-- Layouts: how windows are arranged on a desktop
local layouts = { "dwindle", "master", "scrolling" }
local layout_names = { dwindle = "Split (each new window splits the space)",
                       master = "Main + stack (one big window, the rest stacked)",
                       scrolling = "Scrolling (windows in a long row, scroll through them)" }
bind(mod .. " + Z", function()
    local cur = hl.get_config("general.layout")
    local nxt = layouts[1]
    for i, l in ipairs(layouts) do if l == cur then nxt = layouts[i % #layouts + 1] end end
    hl.config({ general = { layout = nxt } })
    hl.dispatch(d.exec_cmd("notify-send -t 2500 -a Layout 'Layout' '" .. layout_names[nxt] .. "'"))
end,                                                                "Switch layout: split / main+stack / scrolling")
bind(mod .. " + SHIFT + RETURN", d.layout("swapwithmaster"),        "Main+stack layout: make this the main window")
bind(mod .. " + grave",          d.focus({ last = true }), "Jump back to the previous window")
local step = 40
bind(mod .. " + CTRL + left",  d.window.resize({ x = -step, y = 0, relative = true }), "Resize narrower", { repeating = true })
bind(mod .. " + CTRL + right", d.window.resize({ x =  step, y = 0, relative = true }), "Resize wider",    { repeating = true })
bind(mod .. " + CTRL + up",    d.window.resize({ x = 0, y = -step, relative = true }), "Resize shorter",  { repeating = true })
bind(mod .. " + CTRL + down",  d.window.resize({ x = 0, y =  step, relative = true }), "Resize taller",   { repeating = true })

-- Workspaces
-- Left screen (HDMI-A-4): desktops 1-5. Right screen (HDMI-A-3): desktops 6-9, 0 (= 10).
-- Also bind numpad keys by keycode (KP_1..KP_0) so SUPER + numpad and SUPER + SHIFT + numpad
-- work even though XKB treats numpad keys separately from the top number row (and Shift inverts Num Lock).
local kp_codes = { "code:87", "code:88", "code:89", "code:83", "code:84", "code:85", "code:79", "code:80", "code:81", "code:90" }
for i = 1, 10 do
    local key   = (i == 10) and "0" or tostring(i)
    local side  = (i <= 5) and "left screen" or "right screen"
    bind(mod .. " + " .. key,
        d.focus({ workspace = i }),
        "Go to desktop " .. key .. " (" .. side .. ")")
    bind(mod .. " + SHIFT + " .. key,
        d.window.move({ workspace = i }),
        "Move window to desktop " .. key .. " (" .. side .. ")")
    hl.bind(mod .. " + " .. kp_codes[i],         d.focus({ workspace = i }))
    hl.bind(mod .. " + SHIFT + " .. kp_codes[i], d.window.move({ workspace = i }))
end
bind(mod .. " + S",            d.workspace.toggle_special("magic"),          "Toggle scratchpad")
bind(mod .. " + ALT + S",      d.window.move({ workspace = "special:magic" }), "Move window to scratchpad")
-- ── Mouse wheel ─────────────────────────────────────────
-- Step through this screen's 5 desktops (wraps around, empty ones included)
-- (monitor: which screen; default = the focused one)
local function step_desktop(delta, mon)
    mon = mon or hl.get_active_monitor()
    local ws = mon and mon.active_workspace
    local base = (mon and mon.name == "HDMI-A-3") and 5 or 0
    local cur = (ws and ws.id > base and ws.id <= base + 5) and (ws.id - base) or 1
    return base + ((cur - 1 + delta) % 5) + 1
end
-- Used by scrolling on the bar's desktop dots: steps the screen under the mouse.
--   hyprctl eval 'scroll_desktops(1)'
function scroll_desktops(delta)
    hl.dispatch(d.focus({ workspace = step_desktop(delta, hl.get_monitor_at_cursor()) }))
end
local function zoom(delta)
    local z = tonumber((hl.get_config("cursor.zoom_factor"))) or 1
    z = math.max(1, math.min(6, z * (delta > 0 and 1.25 or 0.8)))
    if z < 1.05 then z = 1 end
    hl.config({ cursor = { zoom_factor = z } })
end
bind(mod .. " + mouse_down",           function() hl.dispatch(d.focus({ workspace = step_desktop(1) })) end,  "Scroll: next desktop (this screen)")
bind(mod .. " + mouse_up",             function() hl.dispatch(d.focus({ workspace = step_desktop(-1) })) end, "Scroll: previous desktop (this screen)")
bind(mod .. " + SHIFT + mouse_down",   function() hl.dispatch(d.window.move({ workspace = step_desktop(1) })) end,  "Scroll: move window to next desktop")
bind(mod .. " + SHIFT + mouse_up",     function() hl.dispatch(d.window.move({ workspace = step_desktop(-1) })) end, "Scroll: move window to previous desktop")
bind(mod .. " + ALT + mouse_up",       d.exec_cmd("swayosd-client --output-volume +5"), "Scroll: volume up (anywhere)")
bind(mod .. " + ALT + mouse_down",     d.exec_cmd("swayosd-client --output-volume -5"), "Scroll: volume down (anywhere)")
bind(mod .. " + ALT + mouse:274",      d.exec_cmd("swayosd-client --output-volume mute-toggle"), "Middle-click: mute / unmute")
bind(mod .. " + CTRL + mouse_up",      function() zoom(1) end,                         "Scroll: zoom in (magnifier)")
bind(mod .. " + CTRL + mouse_down",    function() zoom(-1) end,                        "Scroll: zoom out")
bind(mod .. " + CTRL + mouse:274",     function() hl.config({ cursor = { zoom_factor = 1 } }) end, "Middle-click: reset zoom")
bind(mod .. " + CTRL + ALT + right", d.focus({ workspace = "m+1" }), "Next desktop (this screen)")
bind(mod .. " + CTRL + ALT + left",  d.focus({ workspace = "m-1" }), "Previous desktop (this screen)")

-- Mouse
hl.bind(mod .. " + mouse:272", d.window.drag(),   { mouse = true })
hl.bind(mod .. " + mouse:273", d.window.resize(), { mouse = true })

-- Media keys (with on-screen pop-up)
bind("XF86AudioRaiseVolume", d.exec_cmd("swayosd-client --output-volume raise"),      "Volume up",   { locked = true, repeating = true })
bind("XF86AudioLowerVolume", d.exec_cmd("swayosd-client --output-volume lower"),      "Volume down", { locked = true, repeating = true })
bind("XF86AudioMute",        d.exec_cmd("swayosd-client --output-volume mute-toggle"), "Mute",        { locked = true })
bind("XF86AudioMicMute",     d.exec_cmd("swayosd-client --input-volume mute-toggle"),  "Mute mic",    { locked = true })
bind("XF86AudioNext",  d.exec_cmd("playerctl next"),       "Next track",  { locked = true })
bind("XF86AudioPrev",  d.exec_cmd("playerctl previous"),   "Prev track",  { locked = true })
bind("XF86AudioPlay",  d.exec_cmd("playerctl play-pause"), "Play/pause",  { locked = true })
bind("XF86AudioPause", d.exec_cmd("playerctl play-pause"), "Play/pause",  { locked = true })
