-- ── Window & layer rules ────────────────────────────────

-- Ignore maximize requests from apps (keeps tiling tidy)
hl.window_rule({ name = "suppress-maximize", match = { class = ".*" }, suppress_event = "maximize" })

-- Fix XWayland drag ghosts
hl.window_rule({
    name  = "fix-xwayland-drags",
    match = { class = "^$", title = "^$", xwayland = true, float = true, fullscreen = false, pin = false },
    no_focus = true,
})

-- Small utility windows float, centered
for _, cls in ipairs({
    "org.pulseaudio.pavucontrol", "blueman-manager", "nm-connection-editor",
    "nwg-look", "nwg-displays", "qt6ct", "qt5ct", "kvantummanager",
    "org.gnome.Loupe", "imv", "mpv", "com.gabm.satty", "hyprland-run", "local.hypr.settings", "xdg-desktop-portal-gtk",
}) do
    hl.window_rule({ match = { class = "^(" .. (cls:gsub("%.", "\\.")) .. ")$" }, float = true, center = true })
end
hl.window_rule({ match = { class = "^(org.pulseaudio.pavucontrol|blueman-manager|nm-connection-editor)$" }, size = "900 600" })

-- File pickers / dialogs
hl.window_rule({ match = { title = "^(Open File|Save File|Save As|Open Folder|File Upload.*|Select.*)$" }, float = true, center = true, size = "1000 650" })
hl.window_rule({ match = { title = "^(Picture-in-Picture)$" }, float = true, pin = true, keep_aspect_ratio = true })

-- Don't let the screen sleep while something is fullscreen (videos, games)
hl.window_rule({ match = { fullscreen = true }, idle_inhibit = "fullscreen" })

-- Blur behind the bar, launcher, notifications and power menu
hl.layer_rule({ match = { namespace = "waybar" },              blur = true, ignore_alpha = 0.2 })
hl.layer_rule({ match = { namespace = "rofi" },                blur = true, ignore_alpha = 0.2, animation = "popin 90%" })
hl.layer_rule({ match = { namespace = "swaync-control-center" }, blur = true, ignore_alpha = 0.2 })
hl.layer_rule({ match = { namespace = "swaync-notification-window" }, blur = true, ignore_alpha = 0.2 })
hl.layer_rule({ match = { namespace = "logout_dialog" },       blur = true, animation = "fade" })
hl.layer_rule({ match = { namespace = "swayosd" },             blur = true, ignore_alpha = 0.2 })

-- Floating btop (SUPER + SHIFT + B)
hl.window_rule({ match = { class = "^(btop-float)$" }, float = true, center = true, size = "1100 700" })

-- Floating cava audio visualizer (SUPER + SHIFT + M)
hl.window_rule({ match = { class = "^(cava-float)$" }, float = true, center = true, size = "960 320" })

-- Floating yazi (SUPER + SHIFT + E)
hl.window_rule({ match = { class = "^(yazi-float)$" }, float = true, center = true, size = "1400 800" })

-- Small floating terminal (used by bar buttons)
hl.window_rule({ match = { class = "^(floating-term)$" }, float = true, center = true, size = "700 220" })

-- Workspace overview (Quickshell): blur behind it and fade in/out
hl.layer_rule({ match = { namespace = "overview" }, blur = true, ignore_alpha = 0.3, animation = "fade" })
hl.window_rule({ match = { class = "^(local\\.hypr\\.settings)$" }, size = "620 720" })
hl.layer_rule({ match = { namespace = "wallpicker" }, blur = true, ignore_alpha = 0.3, animation = "fade" })
hl.layer_rule({ match = { namespace = "dragdrop" },   no_anim = true })
