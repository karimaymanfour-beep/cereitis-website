#!/usr/bin/env bash
# Fit the two licensed photos to the 9:16 reel (light grade, upscaled with Lanczos).
#   tools/prepare-photos.sh <reuters-lng-tanker.jpg> <energyintel-egypt-terminal.jpg>
# The outputs are git-ignored: the photos are licensed and this repository is public.
set -euo pipefail
cd "$(dirname "$0")/.."
GRADE="eq=contrast=1.04:saturation=1.06"
# Shot 1: 1920x1256 tanker -> 1920 px tall, a 1300 px wide window on the "L N G" letters
# (the wrapper pans it slowly inside the 1080 px frame).
ffmpeg -loglevel error -y -i "$1" -vf "scale=-1:1920:flags=lanczos,crop=1300:1920:795:0,$GRADE,unsharp=5:5:0.35" -q:v 2 assets/footage/hook-lng-tanker.jpg
# Shot 7: the 800x519 terminal is too small to fill 9:16, so it is a wide block:
# x1.6 to 1280x830, centred 1080 px crop; it fades into navy above and below in the scene.
ffmpeg -loglevel error -y -i "$2" -vf "scale=1280:-1:flags=lanczos,crop=1080:ih:100:0,$GRADE,unsharp=5:5:0.45" -q:v 2 assets/footage/egypt-lng-terminal.jpg
ls -la assets/footage/hook-lng-tanker.jpg assets/footage/egypt-lng-terminal.jpg
