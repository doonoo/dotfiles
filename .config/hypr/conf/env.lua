-- ── Environment ─────────────────────────────────────────
hl.env("XCURSOR_THEME",   "catppuccin-mocha-mauve-cursors")
hl.env("XCURSOR_SIZE",    "24")
hl.env("HYPRCURSOR_THEME","catppuccin-mocha-mauve-cursors")
hl.env("HYPRCURSOR_SIZE", "24")

-- Qt apps (Dolphin etc.) use qt6ct + Kvantum Catppuccin
hl.env("QT_QPA_PLATFORMTHEME", "qt6ct")
hl.env("QT_QPA_PLATFORM",      "wayland;xcb")
hl.env("QT_WAYLAND_DISABLE_WINDOWDECORATION", "1")

-- Prefer Wayland everywhere
hl.env("GDK_BACKEND",          "wayland,x11,*")
hl.env("SDL_VIDEODRIVER",      "wayland")
hl.env("CLUTTER_BACKEND",      "wayland")
hl.env("ELECTRON_OZONE_PLATFORM_HINT", "auto")

-- SSH keys unlocked by GNOME Keyring (gcr-ssh-agent)
hl.env("SSH_AUTH_SOCK", os.getenv("XDG_RUNTIME_DIR") .. "/gcr/ssh")
