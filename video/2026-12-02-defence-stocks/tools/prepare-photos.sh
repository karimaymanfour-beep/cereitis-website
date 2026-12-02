#!/usr/bin/env bash
# Rebuild the reel's photos, logos and flag from the supplied files (all git-ignored: licensed
# or trademarked, and the repository is public).
#
#   tools/prepare-photos.sh <rheinmetall-hall> <booz-allen-building> \
#     <rheinmetall-logo.png> <booz-allen-logo.png> <lockheed-martin-logo.png> <us-flag>
#
# Run from this reel's folder.
set -euo pipefail
[ $# -eq 6 ] || { sed -n 2,7p "$0"; exit 1; }
HALL=$1 BUILDING=$2 RHM=$3 BOOZ=$4 LMT=$5 FLAG=$6
mkdir -p assets/footage assets/logos
GRADE="eq=contrast=1.04:saturation=1.03"

# Rheinmetall hall: full-bleed background behind the chart, centred on the banner and the
# vehicle, softened a little (it is upscaled and sits under a navy layer).
ffmpeg -loglevel error -y -i "$HALL" -vf "scale=-1:1920:flags=lanczos,crop=1080:1920:1020:0,$GRADE,gblur=sigma=2.2" -q:v 3 assets/footage/rheinmetall-hall.jpg

# Booz Allen building: a band across the top, with the full lettering.
ffmpeg -loglevel error -y -i "$BUILDING" -vf "scale=1080:-1:flags=lanczos,$GRADE,unsharp=5:5:0.3" -q:v 2 assets/footage/booz-building.jpg

# Logos as supplied (official files); the flag scaled to 1000 px wide.
cp "$RHM" assets/logos/rheinmetall.png
cp "$BOOZ" assets/logos/booz-allen.png
cp "$LMT" assets/logos/lockheed-martin.png
ffmpeg -loglevel error -y -i "$FLAG" -vf "scale=1000:-1" assets/logos/us-flag.png

for f in assets/footage/rheinmetall-hall.jpg assets/footage/booz-building.jpg assets/logos/*.png; do
  printf '%s ' "$f"; ffprobe -v error -show_entries stream=width,height -of csv=p=0 "$f"
done
