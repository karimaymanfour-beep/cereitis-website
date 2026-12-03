#!/usr/bin/env bash
# Rebuild the reel's three photos and seven logos from the supplied and downloaded files (all
# git-ignored: licensed or trademarked, and the repository is public).
#
#   tools/prepare-photos.sh <aerial-ship-in-canal> <maersk-containers> <canal-convoy> <logo-svg-dir>
#
# Run from this reel's folder. Each photo becomes a band for the top of its beat; the build fades
# it into the navy and grades it (data-color-grading), so no grade is baked in here.
# <logo-svg-dir> holds the official logos from Wikimedia Commons, named evergreen.svg, one.svg,
# maersk.svg, msc.svg, cma-cgm.svg, hapag-lloyd.svg and cosco.svg (sources in CLIPS.md).
set -euo pipefail
[ $# -eq 4 ] || { sed -n 2,11p "$0"; exit 1; }
SHIP=$1 MAERSK=$2 CONVOY=$3 LOGOS=$4
mkdir -p assets/footage assets/logos

# Hook: 1080 x 900, the ship centred (it sits 40% across the source).
ffmpeg -loglevel error -y -i "$SHIP" -vf "scale=-2:900:flags=lanczos,crop=1080:900:iw*0.40-540:0,unsharp=5:5:0.3" -q:v 2 assets/footage/hook-canal.jpg
# November: 1080 x 760, centred.
ffmpeg -loglevel error -y -i "$MAERSK" -vf "scale=-2:760:flags=lanczos,crop=1080:760,unsharp=5:5:0.25" -q:v 2 assets/footage/nov-containers.jpg
# For Egypt: 1080 x 720, centred (the source is small: 700 px wide).
ffmpeg -loglevel error -y -i "$CONVOY" -vf "scale=-2:720:flags=lanczos,crop=1080:720,unsharp=5:5:0.35" -q:v 2 assets/footage/egypt-convoy.jpg

for s in evergreen one maersk msc cma-cgm hapag-lloyd cosco; do cp "$LOGOS/$s.svg" "assets/logos/$s.svg"; done
node tools/make-logos.cjs

for f in assets/footage/*.jpg; do printf '%s ' "$f"; ffprobe -v error -show_entries stream=width,height -of csv=p=0 "$f"; done
