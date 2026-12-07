#!/bin/bash
# Installs Strait Bible built with Qt5 (latest code from github.com/doonoo/straitbible).
#   sudo bash ~/Documents/setup/straitbible-qt5.sh
# 1. installs qt5pas (the Qt5 library Strait Bible needs) and the build tools
# 2. builds the package as your normal user (makepkg must not run as root)
# 3. replaces the old GTK2 package "straitbible" with "straitbible-git"
# Your Bibles, notes and settings are not touched.
set -euo pipefail

if [ "$(id -u)" -ne 0 ] || [ -z "${SUDO_USER:-}" ]; then
  echo "Run it with sudo: sudo bash $0" >&2
  exit 1
fi
USER_HOME=$(getent passwd "$SUDO_USER" | cut -d: -f6)
BUILD="$USER_HOME/.cache/straitbible-build"
LOG="$BUILD/build.log"

echo "==> Installing qt5pas and build tools"
pacman -S --needed --noconfirm qt5pas git fpc lazarus base-devel

echo "==> Building Strait Bible (Qt5) as $SUDO_USER - this takes a few minutes"
sudo -u "$SUDO_USER" bash -c "
  set -e
  rm -rf '$BUILD'
  mkdir -p '$BUILD'
  curl -fsSL https://raw.githubusercontent.com/doonoo/straitbible/master/packaging/arch/PKGBUILD -o '$BUILD/PKGBUILD'
  cd '$BUILD'
  makepkg -f --noconfirm > '$LOG' 2>&1 || { echo 'Build failed, see $LOG'; tail -20 '$LOG'; exit 1; }
"
PKG=$(ls -t "$BUILD"/straitbible-git-[0-9]*.pkg.tar.zst | head -1)
echo "==> Built $PKG"
grep -o 'built ([a-z0-9]*)' "$LOG" | tail -1 || true

echo "==> Replacing the old package"
pkill -x straitbible 2>/dev/null || true
if pacman -Qq | grep -qx straitbible; then pacman -R --noconfirm straitbible; fi
if pacman -Qq | grep -qx straitbible-git-debug; then pacman -R --noconfirm straitbible-git-debug; fi
pacman -U --noconfirm "$PKG"

echo "==> Done:"
pacman -Q straitbible-git
