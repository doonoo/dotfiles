-- ── Look & feel ─────────────────────────────────────────
local c = require("conf.colors")

hl.config({
    general = {
        gaps_in     = 5,
        gaps_out    = 12,
        border_size = 2,
        col = {
            active_border   = { colors = { c.alpha("mauve", "ff"), c.alpha("blue", "ff") }, angle = 45 },
            inactive_border = c.alpha("surface1", "aa"),
        },
        resize_on_border = true,
        layout           = "dwindle",
        snap = { enabled = true },
    },

    decoration = {
        rounding       = 12,
        rounding_power = 2,
        active_opacity   = 1.0,
        inactive_opacity = 0.92,

        shadow = {
            enabled      = true,
            range        = 18,
            render_power = 3,
            color        = c.alpha("crust", "ee"),
            color_inactive = c.alpha("crust", "88"),
        },

        blur = {
            enabled   = true,
            size      = 8,
            passes    = 3,
            noise     = 0.02,
            contrast  = 1.0,
            brightness = 0.9,
            vibrancy  = 0.2,
            popups    = true,
            new_optimizations = true,
        },
    },

    animations = { enabled = true },

    dwindle = { preserve_split = true, smart_split = false },
    master  = { new_status = "master", mfact = 0.55 },
    scrolling = { column_width = 0.5, fullscreen_on_one_column = true, follow_focus = true },

    -- Tabs ("groups"): several windows share one spot, with a tab bar on top (SUPER + X)
    group = {
        drag_into_group = 1,                 -- drag a window onto a tab bar to add it
        merge_groups_on_drag = true,
        col = {
            border_active   = { colors = { c.alpha("mauve", "ff"), c.alpha("blue", "ff") }, angle = 45 },
            border_inactive = c.alpha("surface1", "aa"),
        },
        groupbar = {
            enabled = true,
            font_family = "JetBrainsMono Nerd Font",
            font_size = 11,
            height = 18,
            gradients = true,
            rounding = 8,
            gaps_in = 3,
            gaps_out = 3,
            middle_click_close = true,
            scrolling = true,                -- scroll the tab bar to switch tabs
            text_color = c.crust,
            text_color_inactive = c.text,
            col = {
                active   = c.alpha("mauve", "ee"),
                inactive = c.alpha("surface0", "cc"),
            },
        },
    },

    misc = {
        force_default_wallpaper = 0,
        disable_hyprland_logo   = true,
        disable_splash_rendering = true,
        background_color        = c.base,
        focus_on_activate       = true,
        enable_swallow          = true,      -- apps launched from kitty replace it while open
        swallow_regex           = "^(kitty)$",
        animate_manual_resizes  = true,
    },

    cursor = {
        enable_hyprcursor     = true,
        sync_gsettings_theme  = true,
        hide_on_key_press     = true,
    },

    binds = { workspace_back_and_forth = true, allow_workspace_cycles = true },

    layers = { allow_new_top_layers_over_existing_fullscreen = true },
})

-- ── Animations: smooth, springy, not slow ──────────────
hl.curve("smooth",    { type = "bezier", points = { {0.25, 1}, {0.5, 1} } })
hl.curve("overshoot", { type = "bezier", points = { {0.05, 0.9}, {0.1, 1.05} } })
hl.curve("linear",    { type = "bezier", points = { {0, 0}, {1, 1} } })
hl.curve("snappy",    { type = "spring", mass = 1, stiffness = 260, damping = 22 })

hl.animation({ leaf = "global",        enabled = true, speed = 8,   bezier = "smooth" })
hl.animation({ leaf = "windows",       enabled = true, speed = 4.5, spring = "snappy" })
hl.animation({ leaf = "windowsIn",     enabled = true, speed = 4,   spring = "snappy", style = "popin 80%" })
hl.animation({ leaf = "windowsOut",    enabled = true, speed = 2,   bezier = "smooth", style = "popin 80%" })
hl.animation({ leaf = "border",        enabled = true, speed = 6,   bezier = "smooth" })
hl.animation({ leaf = "borderangle",   enabled = true, speed = 60,  bezier = "linear", style = "loop" })
hl.animation({ leaf = "fade",          enabled = true, speed = 4,   bezier = "smooth" })
hl.animation({ leaf = "layersIn",      enabled = true, speed = 3,   bezier = "overshoot", style = "slide" })
hl.animation({ leaf = "layersOut",     enabled = true, speed = 2,   bezier = "smooth",    style = "fade" })
hl.animation({ leaf = "workspaces",    enabled = true, speed = 4,   bezier = "overshoot", style = "slide" })
hl.animation({ leaf = "specialWorkspace", enabled = true, speed = 4, bezier = "overshoot", style = "slidevert" })
