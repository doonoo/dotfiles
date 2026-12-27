# About this machine (read by Antigravity CLI `agy`, the Antigravity App and IDE)

- Arch Linux + Hyprland 0.57 (**Lua config**, modules in `~/.config/hypr/conf/`), kitty, fish + Starship, Waybar, rofi, swaync.
  Exact Lua API: `/usr/share/hypr/stubs/hl.meta.lua`. After edits: `hyprctl reload; hyprctl configerrors`.
- Theme: Catppuccin Mocha, **purple/blue accents (no pink)**. Font: JetBrainsMono Nerd Font.
- Hardware: Ryzen 7 2700, Radeon RX 560, two 1080p monitors (HDMI-A-4 left, HDMI-A-3 right), btrfs + snapper.

# How to work here

- No passwordless sudo: write a script and give the user a `sudo …` (or `bash …`) line to paste into their own terminal.
- Nerd Font icons get lost when typed into files: write them with Python `chr(0x....)`.
- Check visual changes with `grim` screenshots before saying they're done.
- The terminal sandbox can't write `~/.config` or `~/.local/bin`: use the file edit tools, or ask to bypass the sandbox for that one command.
- Dotfiles: bare repo `~/.dotfiles`, use `git --git-dir=$HOME/.dotfiles --work-tree=$HOME` (alias `dot` in fish).
  Commit + push config changes there. Commit identity is the GitHub no-reply address; never put a personal email in it.
- Setup scripts live in `~/Documents/setup/`.
- Antigravity desktop hooks: registered in `~/.gemini/config/hooks.json`, scripts in `~/.config/agy-hooks/` (done alert + guardian). Launcher: `agy-term`, keys SUPER+U / SHIFT+U / CTRL+U, App on SUPER+Y.
- Google Drive research sync: when saving `.md` notes/research files for the user (e.g., in `~/Documents/`), also upload them to Google Drive under `Research/` (folder ID `1aYxLPQwwf8gzGrc1Po3Q9u_LNHGUDjT6`; `Research/ADHD/` is `1JW_mbnmybMno3bVlHtPrzGzma9yoXQvb`) using the `gdrive` plugin CLI (`gdrive mutate upload <file> --parent <folder-id>`).
- The user is new to Linux: explain in plain words, keep it short.
