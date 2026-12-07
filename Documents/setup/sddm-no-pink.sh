#!/usr/bin/env bash
# Login screen: recolor the power/restart/sleep buttons from red-pink to mauve (blue on hover)
set -euo pipefail
for T in /usr/share/sddm/themes/catppuccin-mocha-mauve-live; do
  sed -i 's/"#F38BA8"/"#CBA6F7"/; s/"#F5E0DC"/"#89B4FA"/' "$T"/Components/{Power,Reboot,Sleep}Button.qml
done
echo "Done. Go back to Claude."
