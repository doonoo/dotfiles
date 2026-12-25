#!/usr/bin/env bash
# 8-decked-out-extras.sh — install extra CLI goodies + remove unused duplicate packages
set -e

echo "==> Installing git-delta, cava, duf, dust..."
pacman -S --needed --noconfirm git-delta cava duf dust

# Remove unused duplicate apps (replaced by rofi, btop, hyprpolkitagent)
to_remove=()
for pkg in wofi htop polkit-kde-agent; do
  pacman -Q "$pkg" >/dev/null 2>&1 && to_remove+=("$pkg")
done
if [ "${#to_remove[@]}" -gt 0 ]; then
  echo "==> Removing unused duplicates: ${to_remove[*]}"
  pacman -Rns --noconfirm "${to_remove[@]}"
fi

# Enable git-delta as the default git pager for the user
USER_HOME=$(eval echo "~${SUDO_USER:-$USER}")
sudo -u "${SUDO_USER:-$USER}" git config --file "$USER_HOME/.config/git/config" core.pager delta
sudo -u "${SUDO_USER:-$USER}" git config --file "$USER_HOME/.config/git/config" interactive.diffFilter "delta --color-only"

echo "==> All done! Try 'git diff', 'df', 'du', or press SUPER + SHIFT + M for cava."
