#!/usr/bin/env bash
# Rebuild the reel's photos and logos from the supplied files (all git-ignored: licensed or
# trademarked, and the repository is public).
#
#   tools/prepare-photos.sh <nato-hall> <rheinmetall-hall> <lockheed-sign> <booz-allen-building> \
#     <rheinmetall-logo.png> <lockheed-martin-logo.png> <booz-allen-logo.png>
#
# Run from this reel's folder. Each photo becomes a 1080 x 780 band for the top of its beat;
# the build fades it into the navy and grades it (data-color-grading), so no grade is baked in.
set -euo pipefail
[ $# -eq 7 ] || { sed -n 2,9p "$0"; exit 1; }
NATO=$1 HALL=$2 SIGN=$3 BUILDING=$4 RHM=$5 LMT=$6 BOOZ=$7
mkdir -p assets/footage assets/logos

band() { # source, output: fill 1080 x 780, centred
  ffmpeg -loglevel error -y -i "$1" -vf "scale=-2:780:flags=lanczos,crop=1080:780,unsharp=5:5:0.25" -q:v 2 "assets/footage/$2"
}
band "$NATO" nato-hall.jpg
band "$HALL" rheinmetall-hall.jpg
band "$SIGN" lockheed-sign.jpg
band "$BUILDING" booz-building.jpg

# Official logo files as supplied, then their one-colour cream versions.
cp "$RHM" assets/logos/rheinmetall.png
cp "$LMT" assets/logos/lockheed-martin.png
cp "$BOOZ" assets/logos/booz-allen.png
python3 -I tools/make-logos.py

for f in assets/footage/*.jpg; do printf '%s ' "$f"; ffprobe -v error -show_entries stream=width,height -of csv=p=0 "$f"; done
