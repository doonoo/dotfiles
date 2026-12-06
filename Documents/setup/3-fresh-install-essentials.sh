#!/usr/bin/env bash
# Step 3: the things a fresh Arch install is missing.
# Run as your normal user (NOT sudo):  bash ~/Documents/setup/3-fresh-install-essentials.sh
set -euo pipefail
step() { printf '\n\033[1;35m==> %s\033[0m\n' "$*"; }

pkgs=(
  # GPU (RX 560): 32-bit drivers for Steam/Wine games, diagnostics, GPU monitor
  lib32-mesa lib32-vulkan-radeon mesa-utils vulkan-tools nvtop
  # Help pages:  `man ls`, or quick examples with `tldr tar`
  man-db man-pages tldr
  # Archives (zip/7z/rar) + Dolphin's right-click "Extract here"
  unzip zip p7zip unrar ark
  # USB drives & disks formatted on Windows/cameras, file sync
  ntfs-3g exfatprogs dosfstools rsync xdg-user-dirs
  # Thumbnails for videos/PDFs in Dolphin
  ffmpegthumbs kdegraphics-thumbnailers
  # Everyday apps: PDF viewer, text editor, keyring manager, Flatpak apps
  okular kate seahorse flatpak
  # Video/audio codecs for apps that use GStreamer
  gst-plugins-good gst-plugins-bad gst-plugins-ugly gst-libav
  # Extra fonts so no text shows up as boxes (symbols, icons, more languages)
  noto-fonts-extra ttf-font-awesome ttf-nerd-fonts-symbols
  # Maintenance: fastest mirrors, firmware updates, misc tools
  reflector fwupd tree imagemagick alsa-utils wireless-regdb
)

step "Installing packages"
paru -S --needed --noconfirm "${pkgs[@]}"

step "pacman: faster downloads, nicer progress bar"
sudo sed -i -E 's/^#?ParallelDownloads.*/ParallelDownloads = 10/' /etc/pacman.conf
grep -q '^ILoveCandy' /etc/pacman.conf || sudo sed -i '/^ParallelDownloads/a ILoveCandy' /etc/pacman.conf
sudo sed -i 's/^#VerbosePkgLists/VerbosePkgLists/' /etc/pacman.conf

step "Mirrors: keep the 10 fastest recent US mirrors (refreshed weekly)"
sudo tee /etc/xdg/reflector/reflector.conf >/dev/null <<'EOF'
--save /etc/pacman.d/mirrorlist
--protocol https
--country US
--latest 20
--sort rate
--number 10
EOF
sudo cp -n /etc/pacman.d/mirrorlist /etc/pacman.d/mirrorlist.bak
sudo systemctl start reflector.service || echo "(reflector run failed — old mirrorlist kept)"

step "Timers: weekly SSD trim, clean old package cache, refresh mirrors"
sudo systemctl enable --now fstrim.timer paccache.timer reflector.timer

step "Standard folders (Desktop, Templates, Public…)"
xdg-user-dirs-update

step "Flathub (app store for Flatpak apps)"
flatpak remote-add --if-not-exists --user flathub https://dl.flathub.org/repo/flathub.flatpakrepo

step "Firmware: check for device updates"
fwupdmgr refresh --force >/dev/null 2>&1 || true
fwupdmgr get-updates 2>/dev/null || echo "(no firmware updates found)"

echo -e "\n\033[1;32mStep 3 done. Tell Claude to continue.\033[0m"
