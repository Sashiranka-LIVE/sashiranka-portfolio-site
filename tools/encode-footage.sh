#!/usr/bin/env bash
# Encodes background loops from source clips (kept OUTSIDE the repo) into public/video/.
# Each loop: SEG seconds from START, with the last second cross-dissolved into the first (seamless),
# 1280×720, 25 fps, no audio, warm grade → <name>.webm (VP9) + <name>.mp4 (H.264) + <name>-poster.webp.
# usage: FFMPEG=/path/to/ffmpeg SRC=/path/to/footage-src bash tools/encode-footage.sh
set -euo pipefail
FFMPEG="${FFMPEG:-ffmpeg}"
SRC="${SRC:-../footage-src}"
OUT="public/video"
GRADE="eq=brightness=-0.03:saturation=0.86:gamma=0.96,colorbalance=rs=0.04:bs=-0.04:rm=0.03:bm=-0.03"

loop() { # name file start seconds
  local name=$1 file=$2 S=$3 L=$4
  local vf="[0:v]trim=start=${S}:duration=$((L + 1)),setpts=PTS-STARTPTS,fps=25,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,${GRADE},split[a][b];
            [a]trim=start=1,setpts=PTS-STARTPTS[main];[b]trim=duration=1,setpts=PTS-STARTPTS[head];
            [main][head]xfade=transition=fade:duration=1:offset=$((L - 1)),format=yuv420p[v]"
  "$FFMPEG" -v error -y -i "$SRC/$file" -filter_complex "$vf" -map "[v]" -an -c:v libvpx-vp9 -b:v 0 -crf 40 -row-mt 1 -deadline good -cpu-used 2 "$OUT/$name.webm"
  "$FFMPEG" -v error -y -i "$SRC/$file" -filter_complex "$vf" -map "[v]" -an -c:v libx264 -crf 27 -preset slow -profile:v high -movflags +faststart "$OUT/$name.mp4"
  "$FFMPEG" -v error -y -i "$OUT/$name.mp4" -frames:v 1 -c:v libwebp -quality 72 "$OUT/$name-poster.webp"
  echo "$name: $(du -k "$OUT/$name.webm" | cut -f1) KB webm, $(du -k "$OUT/$name.mp4" | cut -f1) KB mp4, $(du -k "$OUT/$name-poster.webp" | cut -f1) KB poster"
}

loop studio-loop 6008075-uhd_4096_2160_24fps.mp4 0 9
loop print-loop  5393028-hd_1280_720_30fps.mp4   1 12
loop shop-loop   12809924_4096_2160_25fps.mp4    2 12
loop web-loop    4069295-uhd_4096_2160_25fps.mp4 0 12
loop ai-loop     14684039_3840_2160_30fps.mp4    1 13
