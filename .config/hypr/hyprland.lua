-- ╭──────────────────────────────────────────────────────╮
-- │  Hyprland · Catppuccin Mocha                          │
-- │  Modules live in ~/.config/hypr/conf/                 │
-- │  Original default config: ~/Documents/setup/          │
-- ╰──────────────────────────────────────────────────────╯

-- ── Monitors ────────────────────────────────────────────
-- Two 1080p screens side by side (use `nwg-displays` to rearrange)
hl.monitor({ output = "HDMI-A-4", mode = "1920x1080@60", position = "0x0",    scale = 1 })  -- physical left
hl.monitor({ output = "HDMI-A-3", mode = "1920x1080@60", position = "1920x0", scale = 1 })  -- physical right
hl.monitor({ output = "",         mode = "preferred",    position = "auto",   scale = "auto" })

-- Workspaces 1-5 on the left screen, 6-10 on the right
for i = 1, 10 do
    hl.workspace_rule({ workspace = tostring(i), monitor = (i <= 5) and "HDMI-A-4" or "HDMI-A-3", persistent = i == 1 or i == 6 })
end

require("conf.env")
require("conf.autostart")
require("conf.look")
require("conf.rules")
require("conf.keybinds")
require("conf.plugins")

-- ── Input ───────────────────────────────────────────────
hl.config({
    input = {
        kb_layout    = "us",
        follow_mouse = 1,
        sensitivity  = 0,
        touchpad = { natural_scroll = true },
    },
})

hl.gesture({ fingers = 3, direction = "horizontal", action = "workspace" })

-- ── Settings app (SUPER + I) ────────────────────────────
-- Loaded last so it can override look.lua. Delete conf/settings.lua to undo.
if io.open(os.getenv("HOME") .. "/.config/hypr/conf/settings.lua") then require("conf.settings") end
