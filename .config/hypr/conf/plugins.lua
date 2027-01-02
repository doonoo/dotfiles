-- ── Plugins ─────────────────────────────────────────────
-- hyprbars: title bars with buttons on every window.
-- Built locally by `hyprbars-build` (run it again after a Hyprland update).
-- It only loads if it was built for the Hyprland version that's running, so an update
-- can't crash your login; the bars just disappear until you rebuild.
-- hyprglass: "liquid glass" look (frosted blur, edge light, refraction) on see-through windows.
-- Built from ~/.local/src/hyprglass (branch hyprland-0.57); game mode turns it off.
-- Turn either off: set ENABLE_HYPRBARS / ENABLE_HYPRGLASS to false.
local ENABLE_HYPRBARS  = true
local ENABLE_HYPRGLASS = true
local ENABLE_HYPRDRAG  = true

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

-- ── hyprglass ──
local function built_for_running(name)
    local v = read(dir .. name .. ".version")
    return v and v == running_version()
end
if ENABLE_HYPRGLASS and built_for_running("hyprglass") then
    pcall(hl.plugin.load, dir .. "hyprglass.so")
    if hl.plugin.hyprglass then
        local hg = hl.plugin.hyprglass
        hg.config({
            default_theme = "dark",
            tint_color    = 0x8a7cc81c,          -- faint violet tint
            blur_strength = 1.6,
            blur_iterations = 3,
            refraction_strength = 0.45,
            chromatic_aberration = 0.25,
            fresnel_strength = 0.45,
            specular_strength = 0.5,
            bevel_strength = 0.35,
            bevel_color   = 0xcba6f755,           -- mauve edge line
            focus_light   = 0.5,                  -- glowing edge on the window you're using
            focus_light_color = 0x89b4fa88,       -- blue
            dark = { brightness = 0.8, saturation = 0.85, adaptive_dim = 0.45 },
            layers = { enabled = true },
        })
        hg.layer("swaync", { preset = "subtle" })
        hg.layer("rofi",   { preset = "subtle" })
    end
end

-- ── hyprdrag (drag windows onto top-bar desktop numbers) ──
if ENABLE_HYPRDRAG and built_for_running("hyprdrag") then
    local ok = pcall(hl.plugin.load, dir .. "hyprdrag.so")
    if ok and hl.plugin.hyprdrag then
        hl.config({
            plugin = {
                hyprdrag = {
                    enabled    = true,
                    follow     = false,  -- true = switch to that desktop on drop (hold Shift to invert)
                    bar_x      = 150,
                    bar_y_max  = 54,
                    bar_pad    = 5,
                    button_w   = 32,
                    button_gap = 2,
                },
            },
        })
    end
end
