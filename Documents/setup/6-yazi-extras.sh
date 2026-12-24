#!/usr/bin/env bash
# Step 6: optional extras for yazi (the terminal file manager)
#   resvg               -> previews of SVG pictures
#   glow                -> nicely formatted Markdown previews
#   mediainfo           -> "Show media info" for music and video
#   perl-image-exiftool -> camera details of photos
set -euo pipefail
pacman -S --needed --noconfirm resvg glow mediainfo perl-image-exiftool
echo "Done."
