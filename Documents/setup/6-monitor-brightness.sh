#!/usr/bin/env bash
# Step 6: control real monitor brightness from the bar (scroll on the sun icon)
#   ddcutil talks to the monitors over the HDMI cable (DDC/CI)
#   i2c-dev is the kernel module it needs; load it now and at every boot
set -euo pipefail
pacman -S --needed --noconfirm ddcutil
modprobe i2c-dev
echo i2c-dev > /etc/modules-load.d/i2c-dev.conf
groupadd -f i2c
usermod -aG i2c "${SUDO_USER:-$USER}"
udevadm control --reload-rules && udevadm trigger --subsystem-match=i2c-dev
echo "Done. Go back to Claude."
