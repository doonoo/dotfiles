<div align="center">

# dotfiles

**Arch Linux · Hyprland · Catppuccin Mocha in purple and blue**

![Arch Linux](https://img.shields.io/badge/Arch_Linux-1e1e2e?style=for-the-badge&logo=archlinux&logoColor=89b4fa)
![Hyprland](https://img.shields.io/badge/Hyprland_0.57-1e1e2e?style=for-the-badge&logo=hyprland&logoColor=cba6f7)
![Neovim](https://img.shields.io/badge/Neovim_0.13-1e1e2e?style=for-the-badge&logo=neovim&logoColor=a6e3a1)
![fish](https://img.shields.io/badge/fish-1e1e2e?style=for-the-badge&logo=fishshell&logoColor=b4befe)

<img src="assets/hero.webp" alt="Neovim, yazi and fastfetch tiled on the desktop" width="100%">

</div>

My whole desktop: window manager, bar, menus, terminal, editor and a set of small helper scripts.
Everything shares one theme, and every shortcut is searchable with <kbd>SUPER</kbd> + <kbd>/</kbd>.

[Gallery](#gallery) · [What's inside](#whats-inside) · [Shortcuts](#shortcuts) · [Helper scripts](#helper-scripts) · [Install](#install) · [Day to day](#day-to-day)

## Gallery

<table>
<tr>
<td width="50%"><img src="assets/desktop.webp" alt="Empty desktop with the Waybar pills"><br><sub><b>Desktop</b>: Waybar as floating pills</sub></td>
<td width="50%"><img src="assets/neovim.webp" alt="Neovim start screen"><br><sub><b>Neovim</b>: start screen with a tip of the day</sub></td>
</tr>
<tr>
<td><img src="assets/settings.webp" alt="Settings app"><br><sub><b>Settings app</b>: changes apply live (<code>SUPER + I</code>)</sub></td>
<td><img src="assets/keybinds.webp" alt="Searchable shortcut list"><br><sub><b>Shortcut list</b>: search every key (<code>SUPER + /</code>)</sub></td>
</tr>
<tr>
<td><img src="assets/wallpapers.webp" alt="Wallpaper picker"><br><sub><b>Wallpaper picker</b>: pictures and videos (<code>SUPER + SHIFT + W</code>)</sub></td>
<td align="center"><img src="assets/yazi.webp" alt="yazi file manager" width="75%"><br><sub><b>yazi</b>: files in the terminal (<code>SUPER + SHIFT + E</code>)</sub></td>
</tr>
</table>

## What's inside

### Desktop

| Part | Tool | Config |
|---|---|---|
| Window manager | [Hyprland](https://hypr.land), configured in **Lua** and split into small modules | [`hypr/`](../.config/hypr) |
| Window effects | hyprbars (title bars) and hyprglass (glass look); skipped if they don't match the running Hyprland | [`plugins.lua`](../.config/hypr/conf/plugins.lua) |
| Bar | Waybar, with a different set of pills on each monitor | [`waybar/`](../.config/waybar) |
| Launcher and menus | rofi: apps, windows, emoji, calculator, clipboard | [`rofi/`](../.config/rofi) |
| Workspace overview, wallpaper picker | Quickshell | [`quickshell/`](../.config/quickshell) |
| Notifications, volume pop-up | swaync (Control Center + quick toggles), themed SwayOSD | [`swaync/`](../.config/swaync) · [`swayosd/`](../.config/swayosd) |
| Lock, idle, power menu | hyprlock (weather, layout & Now Playing), hypridle, wlogout | [`hypr/`](../.config/hypr) · [`wlogout/`](../.config/wlogout) |
| Wallpaper | awww for pictures, mpvpaper for video | [`wallpaper`](../.local/bin/wallpaper) |
| App themes | GTK 2/3/4, Qt 5/6, Kvantum, Dolphin | [`gtk-4.0/`](../.config/gtk-4.0) · [`qt6ct/`](../.config/qt6ct) · [`Kvantum/`](../.config/Kvantum) |
| Boot and login | GRUB, Plymouth and SDDM themes, with an optional video login screen | [`setup/`](../Documents/setup) |

### Terminal

| Part | Tool | Config |
|---|---|---|
| Terminal | kitty, JetBrainsMono Nerd Font | [`kitty/`](../.config/kitty) |
| Shell | fish + Starship | [`config.fish`](../.config/fish/config.fish) · [`starship.toml`](../.config/starship.toml) |
| Editor | Neovim | [`nvim/`](../.config/nvim) |
| Files | yazi (Dolphin is the graphical one) | [`yazi/`](../.config/yazi) |
| Tools | eza, bat, fzf (live previews), zoxide, btop, fastfetch, lazygit, delta, cava, duf, dust | [`bat/`](../.config/bat) · [`btop/`](../.config/btop) · [`cava/`](../.config/cava) · [`lazygit/`](../.config/lazygit) · [`fastfetch/`](../.config/fastfetch) |

<details>
<summary><b>Neovim</b>: built for learning</summary>
<br>

A small, commented config that uses Neovim's built-in plugin manager (`vim.pack`).

- **Practice plan** in [`LEARN.md`](../.config/nvim/LEARN.md), from surviving to showing off (`Space h l`)
- **Key menu:** press `Space` and wait
- **Habit coach** that hints at faster keys and never blocks you (`Space u h` toggles it)
- Tip of the day on the start screen
- Completion, error checking and formatting for Python, shell, Lua, TypeScript, HTML, CSS, JSON and Markdown
- Files are only reformatted when you ask (`Space c f`)

| Keys | Action |
|---|---|
| `Space Space` | Find a file |
| `Space /` | Search text in all files |
| `Space y` / `Space e` | yazi / file tree |
| `Space g g` | lazygit |
| `gd` / `K` / `grn` | Definition / docs / rename |

</details>

<details>
<summary><b>yazi</b>: files without leaving the terminal</summary>
<br>

Type `y` to open it. When you quit, the shell moves to the folder you were in. The default keys are kept, with a few added:

| Key | Action |
|---|---|
| `F2` | [Cheat sheet](../.config/yazi/cheatsheet.txt) |
| `E` | Open this folder in Dolphin |
| `T` | Big preview |
| `C` | Compress to zip, 7z or tar.gz |
| `M` | USB drives |
| `!` | Shell here |

It also shows git status next to files and previews images, code, archives and SQLite databases.

</details>

### Extras

- **Antigravity (`agy` + App):** custom Catppuccin Mocha Purple theme ([`catppuccin-mocha-purple.json`](../.gemini/antigravity-cli/themes/catppuccin-mocha-purple.json)), powerline [status line](../.gemini/antigravity-cli/statusline.py), desktop launchers (`SUPER + U / SHIFT + U / CTRL + U / Y`), Waybar button, and [done-alert + guardian hooks](../.config/agy-hooks).
- **Claude Code:** a powerline [status line](../.claude/statusline.py) and [knight-rice](../Projects/claude-mods/mods/knight-rice), a mod with a pixel mascot and a `/themes` picker that recolors Claude Code, the status line and kitty together. [sidebar](../Projects/claude-mods/mods/sidebar) adds a panel with recent chats to click open a live view of everything Claude is doing and the files it changed (`Ctrl+Alt+S`). [guardian](../Projects/claude-mods/mods/guardian) explains commands in plain English and stops dangerous ones, [done-alert](../Projects/claude-mods/mods/done-alert) tells you when Claude is finished, [status-deck](../Projects/claude-mods/mods/status-deck) shows plan usage, music and Neovim tips, and [quick-commands](../Projects/claude-mods/mods/quick-commands) adds `/dots`, `/update-system` and `/cheat`.
- **Anki:** [catppuccin_deckout](../.local/share/Anki2/addons21/catppuccin_deckout), an add-on with a matching theme, stats dashboard, XP, achievements and a five-minute sprint mode.
- **Animated wallpapers:** a [generator](../Documents/setup/animated-wallpapers/make.py) for original looping scenes such as neon grids, starfields and pixel-art castles.

## Shortcuts

The ones worth knowing first. <kbd>SUPER</kbd> + <kbd>/</kbd> lists them all.

| Keys | Action |
|---|---|
| `SUPER + Return` | Terminal |
| `SUPER + Space` | App launcher |
| `SUPER + E` / `SUPER + SHIFT + E` | Dolphin / yazi |
| `SUPER + B` | Browser |
| `SUPER + C` | Close window |
| `SUPER + arrows` | Move focus (add `SHIFT` to move the window) |
| `SUPER + 1-9 / 0` | Desktop 1–5 (left screen) or 6–0 (right screen); add `SHIFT` to move window |
| `SUPER + Tab` | Overview of all desktops with live previews |
| `SUPER + V` / `F` | Float / fullscreen |
| `SUPER + X` | Stack windows as tabs |
| `SUPER + Z` | Switch layout: split, main + stack, scrolling |
| `SUPER + S` | Scratchpad |
| `SUPER + SHIFT + V` | Clipboard history |
| `Print` | Screenshot an area and draw on it |
| `CTRL + Print` | Record an area |
| `SUPER + SHIFT + T` | Copy text from the screen (OCR) |
| `SUPER + ALT + A` | Switch audio output (also middle-click volume pill) |
| `SUPER + SHIFT + M` | Floating audio visualizer (`cava`) |
| `SUPER + U` / `Y` | Antigravity CLI (`SHIFT+U` all chats, `CTRL+U` new) / App |
| `SUPER + G` | Game mode |
| `SUPER + L` / `M` | Lock / power menu |

## Helper scripts

In [`~/.local/bin`](../.local/bin):

| Script | What it does |
|---|---|
| `hypr-settings` | Settings app for gaps, blur, input and more; changes apply live |
| `keybinds` | Searchable list of every shortcut |
| `wallpaper` | Pick, shuffle or auto-change wallpapers, including videos |
| `sddm-wallpaper` | Use a wallpaper on the login screen |
| `overview` | Overview of all desktops |
| `screenrec` | Record an area or a screen, with computer sound, mic or both |
| `ocr` | Select an area and copy the text in it |
| `gamemode` | Turn effects off for more FPS |
| `nightlight` | Warmer screen colors |
| `claude-term` | Open Claude Code: new, continue or resume |
| `agy-term`, `agy-alerts` | Open Antigravity CLI (`agy`) and toggle finish alerts |
| `audio-switch` | Pick default PipeWire audio output in rofi and move live streams |
| `cava-float` | Floating Catppuccin audio visualizer |
| `btop-float` | System monitor in a floating window |
| `update-system` | Update everything with paru |
| `hypr-plugins-build` | Rebuild the Hyprland plugins after an update |
| `waybar-run`, `waybar-updates`, `waybar-weather` | Keep the bar running; updates and weather pills |

## Install

> [!WARNING]
> This is a personal setup. Read the scripts before running them, especially step 2, which changes GRUB, Plymouth and SDDM.
> It's safest to copy just the parts you like.

You need Arch Linux with Hyprland (Lua config) and [paru](https://github.com/Morganamilo/paru).

**1. Get the files.** This is a bare git repo whose work tree is `$HOME`:

```sh
git clone --bare https://github.com/doonoo/dotfiles.git ~/.dotfiles
git --git-dir=$HOME/.dotfiles --work-tree=$HOME config status.showUntrackedFiles no
git --git-dir=$HOME/.dotfiles --work-tree=$HOME checkout
```

If `checkout` says files would be overwritten, move those files somewhere safe and run it again.

**2. Run the setup scripts** from [`~/Documents/setup`](../Documents/setup) in a real terminal:

| Step | Command | Installs |
|---|---|---|
| 1 | `bash 1-install-packages.sh` | Desktop, themes, fonts, command-line tools |
| 2 | `sudo bash 2-system-themes.sh` | Boot menu, boot splash and login themes |
| 3 | `bash 3-fresh-install-essentials.sh` | Drivers, codecs, archives, everyday apps |
| 4 | `sudo bash 4-helpers.sh` | Emoji picker, calculator, OCR, overview |
| 5 | `sudo bash 5-animated-wallpapers.sh` | Video wallpapers and login screen |
| 6 | `sudo bash 6-yazi-extras.sh` | Optional: more yazi previews |
| 7 | `sudo bash 7-neovim.sh` | Neovim, language servers, formatters |
| 8 | `sudo bash 8-decked-out-extras.sh` | `git-delta`, `cava`, `duf`, `dust`, cleanup of unused duplicate apps |

**3. Make it yours.** Some things are specific to my machine:

- **Monitors:** `HDMI-A-4` (left) and `HDMI-A-3` (right) in [`hyprland.lua`](../.config/hypr/hyprland.lua), [`keybinds.lua`](../.config/hypr/conf/keybinds.lua), [`waybar/`](../.config/waybar) and [`overview/shell.qml`](../.config/quickshell/overview/shell.qml)
- **Home folder:** `/home/emmanuel` in the qt5ct and qt6ct configs, `wallpaper-auto.service` and `.claude/settings.json`
- **Graphics:** the drivers in step 3 are for an AMD card
- **Wallpapers:** not included; put your own in `~/Pictures/Wallpapers`

## Day to day

`dot` is `git` for these files (defined in the fish config):

```sh
dot status
dot add ~/.config/whatever
dot commit -m "message"
dot push
```

To check the Hyprland config after an edit: `hyprctl reload; hyprctl configerrors`

## Credits

[Catppuccin](https://github.com/catppuccin/catppuccin) for the palette, with the pinks swapped for mauve and lavender.
Wallpapers in the screenshots belong to their artists.
