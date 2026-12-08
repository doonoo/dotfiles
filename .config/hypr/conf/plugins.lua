-- ── Plugins ─────────────────────────────────────────────
-- hyprbars: title bars with buttons on every window.
-- Built locally by `hyprbars-build` (run it again after a Hyprland update).
-- It only loads if it was built for the Hyprland version that's running, so an update
-- can't crash your login; the bars just disappear until you rebuild.
-- Turn it off: set ENABLE_HYPRBARS to false.
local ENABLE_HYPRBARS = true

local c = require("conf.colors")
local dir = os.getenv("HOME") .. "/.local/lib/hyprland/"

local function read(path)
    local f = io.open(path); if not f then return nil end
    local s = f:read("l"); f:close(); return s
end

local function running_version()
    local p = io.popen("pacman -Q hyprland 2>/dev/null")
    local out = p and p:read("a") or ""; if p then p:close() end
    return out:match("hyprland ([%d%.]+)")
end

if ENABLE_HYPRBARS and read(dir .. "hyprbars.version") and read(dir .. "hyprbars.version") == running_version() then
    local ok = pcall(hl.plugin.load, dir .. "hyprbars.so")
    if ok and hl.plugin.hyprbars then
        hl.config({
            plugin = {
                hyprbars = {
                    bar_height        = 26,
                    bar_color         = c.alpha("mantle", "f2"),
                    ["col.text"]      = c.subtext0,
                    bar_text_font     = "JetBrainsMono Nerd Font",
                    bar_text_size     = 10,
                    bar_text_weight   = "medium",
                    bar_text_align    = "center",
                    bar_padding       = 10,
                    bar_button_padding = 7,
                    bar_part_of_window = true,
                    bar_precedence_over_border = true,
                    bar_blur          = true,
                    icon_on_hover     = true,
                    inactive_button_color = c.surface1,
                    on_double_click   = [[hyprctl dispatch 'hl.dsp.window.fullscreen({ mode = "maximized", action = "toggle" })']],
                },
            },
        })
        -- buttons, right to left: close · maximize · float
        hl.plugin.hyprbars.add_button({ bg_color = c.mauve, fg_color = c.crust, size = 13, icon = "\u{F0156}",
            action = [[hyprctl dispatch 'hl.dsp.window.close()']] })
        hl.plugin.hyprbars.add_button({ bg_color = c.blue, fg_color = c.crust, size = 13, icon = "\u{F0293}",
            action = [[hyprctl dispatch 'hl.dsp.window.fullscreen({ mode = "maximized", action = "toggle" })']] })
        hl.plugin.hyprbars.add_button({ bg_color = c.surface2, fg_color = c.text, size = 13, icon = "\u{F0377}",
            action = [[hyprctl dispatch 'hl.dsp.window.float({ action = "toggle" })']] })
    end
end
