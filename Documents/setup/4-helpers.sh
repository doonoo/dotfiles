#!/usr/bin/env bash
# Step 4: small helpers + workspace overview
#   rofi-emoji / wtype   -> emoji picker (types the emoji for you)
#   rofi-calc            -> calculator inside rofi
#   tesseract(+eng)      -> read text from a screenshot (OCR)
#   quickshell           -> draws the workspace overview
set -euo pipefail
pacman -S --needed --noconfirm rofi-emoji rofi-calc tesseract tesseract-data-eng wtype quickshell
echo "Done. Go back to Claude."
