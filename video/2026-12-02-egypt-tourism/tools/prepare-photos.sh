#!/usr/bin/env bash
# Fit the licensed photos to the reel (light grade, Lanczos scaling). Outputs are git-ignored.
#   tools/prepare-photos.sh <reuters-central-bank.jpg> <alahram-gem-ramses.webp>
set -euo pipefail
cd "$(dirname "$0")/.."
GRADE="eq=contrast=1.04:saturation=1.05"
# Revenue: the Central Bank of Egypt. A window on the left wing and the
# "CENTRAL BANK OF EGYPT" lettering that stops short of the national emblem (the brief:
# sources as text, not emblems). Source 2576x1617: 1276x1617 window -> 1080x1369, at the top.
ffmpeg -loglevel error -y -i "$1" -vf "crop=1276:1617:328:0,scale=1080:-1:flags=lanczos,$GRADE,unsharp=5:5:0.3" -q:v 2 assets/footage/revenue-central-bank.jpg
# What to watch: Ramses II in the Grand Egyptian Museum (2000x1500). 1920 px tall, a
# 1080 px window on the statue.
ffmpeg -loglevel error -y -i "$2" -vf "scale=-1:1920:flags=lanczos,crop=1080:1920:612:0,$GRADE,unsharp=5:5:0.3" -q:v 2 assets/footage/watch-gem-ramses.jpg
ls -la assets/footage/revenue-central-bank.jpg assets/footage/watch-gem-ramses.jpg
