# About this machine (read by Claude Code CLI and Claude Desktop's Code tab)

- Arch Linux + Hyprland 0.57 (**Lua config**, modules in `~/.config/hypr/conf/`), kitty, fish + Starship, Waybar, rofi, swaync.
  Exact Lua API: `/usr/share/hypr/stubs/hl.meta.lua`. After edits: `hyprctl reload; hyprctl configerrors`.
- Theme: Catppuccin Mocha, **purple/blue accents (no pink)**. Font: JetBrainsMono Nerd Font.
- Hardware: Ryzen 7 2700, Radeon RX 560, two 1080p monitors (HDMI-A-4 left, HDMI-A-3 right), btrfs + snapper.

# How to work here

- No passwordless sudo: write a script and give the user a `! sudo …` (or `! bash …`) line to run.
- Nerd Font icons get lost when typed into files: write them with Python `chr(0x....)`.
- Check visual changes with `grim` screenshots before saying they're done.
- Dotfiles: bare repo `~/.dotfiles`, use `git --git-dir=$HOME/.dotfiles --work-tree=$HOME` (alias `dot` in fish).
  Commit + push config changes there. Commit identity is the GitHub no-reply address; never put a personal email in it.
- Setup scripts live in `~/Documents/setup/`.
- The user is new to Linux: explain in plain words, keep it short.
