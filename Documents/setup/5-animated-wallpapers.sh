#!/usr/bin/env bash
# Step 5: animated wallpapers
#   mpvpaper  -> plays video wallpapers on the desktop (both screens)
#   A copy of the Catppuccin login theme that can play a video background
#   (a copy, so package updates don't overwrite it; the original stays installed)
set -euo pipefail
pacman -S --needed --noconfirm mpvpaper

SRC=/usr/share/sddm/themes/catppuccin-mocha-mauve
DST=/usr/share/sddm/themes/catppuccin-mocha-mauve-live
rm -rf "$DST"
cp -r "$SRC" "$DST"
install -m644 "$(dirname "$0")/sddm-live/Main.qml" "$DST/Main.qml"
sed -i 's/^Name=.*/Name=Catppuccin Mocha mauve (animated)/' "$DST/metadata.desktop"
sed -i 's/^Current=.*/Current=catppuccin-mocha-mauve-live/' /etc/sddm.conf.d/10-theme.conf
echo "Done. Go back to Claude."
