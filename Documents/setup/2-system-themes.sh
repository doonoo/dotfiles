#!/usr/bin/env bash
# Step 2 of the beautify setup: boot menu, boot splash, login screen, folder icons.
# Run with:  sudo bash ~/Documents/setup/2-system-themes.sh
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Run me with sudo."; exit 1; }
USER_HOME=$(getent passwd "${SUDO_USER:-emmanuel}" | cut -d: -f6)
WALL="$(readlink -f "$USER_HOME/.cache/current_wallpaper" 2>/dev/null || echo "$USER_HOME/Pictures/Wallpapers/cottages-river.png")"
step() { printf '\n\033[1;35m==> %s\033[0m\n' "$*"; }

set_grub() {  # set_grub KEY VALUE  (replace or append in /etc/default/grub)
  if grep -qE "^#?$1=" /etc/default/grub; then
    sed -i -E "s|^#?$1=.*|$1=$2|" /etc/default/grub
  else
    echo "$1=$2" >> /etc/default/grub
  fi
}

step "1/4  GRUB: Catppuccin Mocha theme at 1920x1080"
cp -n /etc/default/grub /etc/default/grub.bak
THEME=/usr/share/grub/themes/catppuccin-mocha/theme.txt
[[ -f $THEME ]] || { echo "GRUB theme not found at $THEME"; exit 1; }
set_grub GRUB_THEME "\"$THEME\""
set_grub GRUB_GFXMODE "1920x1080,auto"
set_grub GRUB_TERMINAL_OUTPUT "gfxterm"
set_grub GRUB_CMDLINE_LINUX_DEFAULT "\"loglevel=3 quiet splash\""
grep -E '^GRUB_(THEME|GFXMODE|TERMINAL_OUTPUT|CMDLINE_LINUX_DEFAULT)=' /etc/default/grub

step "2/4  Plymouth: Catppuccin Mocha boot splash (rebuilds initramfs)"
plymouth-set-default-theme -R catppuccin-mocha

step "3/4  SDDM login screen: Catppuccin Mocha (mauve) + your wallpaper"
SDDM_THEME=/usr/share/sddm/themes/catppuccin-mocha-mauve
install -m644 "$WALL" "$SDDM_THEME/backgrounds/wallpaper.png"
cat > "$SDDM_THEME/theme.conf.user" <<'EOF'
[General]
Font="Inter"
FontSize=11
CustomBackground="true"
Background="backgrounds/wallpaper.png"
EOF
mkdir -p /etc/sddm.conf.d
cat > /etc/sddm.conf.d/10-theme.conf <<'EOF'
[Theme]
Current=catppuccin-mocha-mauve
CursorTheme=catppuccin-mocha-mauve-cursors
CursorSize=24
EOF
echo "SDDM theme set."

step "4/4  Papirus folder icons: Catppuccin mauve"
papirus-folders -C cat-mocha-mauve --theme Papirus-Dark

step "Rebuilding GRUB menu (snapshot entries included)"
grub-mkconfig -o /boot/grub/grub.cfg

printf '\n\033[1;32mAll done! Reboot to see the new boot menu, splash and login screen.\033[0m\n'
echo "Backup of your old GRUB settings: /etc/default/grub.bak"
