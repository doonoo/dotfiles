#!/usr/bin/env bash
# Step 1 of the beautify setup: install everything.
# Run as your normal user (NOT sudo):  bash ~/Documents/setup/1-install-packages.sh
# paru will ask for your password once.
set -euo pipefail

pkgs=(
  # ── Desktop shell pieces ──
  waybar          # top bar
  rofi            # app launcher / menus (Wayland support is built in now)
  swaync          # notification center (replaces dunst)
  hyprlock        # lock screen
  hypridle        # auto-lock / screen-off when idle
  awww            # animated wallpaper daemon (formerly swww)
  wlogout         # power menu (lock / logout / reboot / shutdown)
  swayosd         # pretty volume pop-up
  hyprpolkitagent # password prompts for GUI apps
  hyprsunset      # night light
  hyprpicker      # color picker
  hyprshot satty  # screenshots + annotate
  cliphist wl-clipboard  # clipboard history
  nwg-displays    # GUI monitor arrangement
  gnome-keyring xdg-desktop-portal-gtk

  # ── Theming ──
  adw-gtk-theme papirus-icon-theme nwg-look
  qt6ct qt5ct kvantum
  catppuccin-cursors-mocha
  kvantum-theme-catppuccin-git
  papirus-folders-catppuccin-git
  ttf-jetbrains-mono-nerd inter-font

  # ── Boot & login themes ──
  catppuccin-mocha-grub-theme-git
  catppuccin-sddm-theme-mocha qt6-svg qt6-declarative qt5-quickcontrols2
  plymouth-theme-catppuccin-mocha-git

  # ── Useful apps & CLI tools ──
  btop fastfetch yazi eza bat zoxide fzf fd
  mpv loupe pavucontrol blueman playerctl pacman-contrib
)

# AUR builds need makepkg's toolchain (fakeroot, debugedit, gcc, ...)
sudo pacman -S --needed --noconfirm base-devel

paru -S --needed --noconfirm --skipreview "${pkgs[@]}"

# dunst would fight swaync over notifications
if pacman -Q dunst &>/dev/null; then sudo pacman -Rns --noconfirm dunst; fi

echo -e "\n\033[1;32mStep 1 done. Tell Claude to continue.\033[0m"
