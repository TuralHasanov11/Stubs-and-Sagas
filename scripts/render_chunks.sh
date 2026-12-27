#!/usr/bin/env bash
# Final render on this PC: graphics card, one frame at a time, 500-frame chunks, then join without re-encoding and add the
# sound. Finished chunks are kept, so after a crash run the same command again. Use a new out folder for a new version.
#   bash scripts/render_chunks.sh <entry.ts> <composition> <out folder> <total frames> <mix.wav>
#   bash scripts/render_chunks.sh src/index.ts MyShort2K out/my/render/v1 3600 out/my/audio/mix.wav
# Prints CHUNK_DONE / CHUNK_FAILED per chunk and FINAL_DONE at the end. Result: <out folder>/final.mp4 (still without outro).
set -u
[[ $# -eq 5 ]] || { sed -n 2,6p "$0"; exit 1; }
cd "$(dirname "$0")/.." || exit 1
ROOT=$(pwd -W 2>/dev/null || pwd)
export REMOTION_TMP="$ROOT/.remotion-tmp"
export TEMP="$REMOTION_TMP" TMP="$REMOTION_TMP"
ENTRY=$1; COMP=$2; O=$3; TOTAL=$4; MIX=$5; SIZE=500
[[ -s $MIX ]] || { echo "No sound file: $MIX"; exit 1; }
mkdir -p "$O"
: > "$O/list.txt"
i=0
for ((s = 0; s < TOTAL; s += SIZE)); do
  e=$((s + SIZE - 1))
  (( e > TOTAL - 1 )) && e=$((TOTAL - 1))
  n=$(printf "chunk_%02d_%d-%d.mp4" $i $s $e)
  t0=$(date +%s)
  if [[ ! -s $O/$n ]]; then
    # rendered under another name first, so a broken chunk can never count as finished
    if npx remotion render "$ENTRY" "$COMP" "$O/part.mp4" --frames=$s-$e --concurrency=1 --gl=angle --muted --codec=h264 --crf=16 > "$O/chunk.log" 2>&1; then
      mv "$O/part.mp4" "$O/$n"
    else
      echo "CHUNK_FAILED $i ($s-$e)"
      grep -aiE "error|could not" "$O/chunk.log" | head -5
      exit 1
    fi
  fi
  t1=$(date +%s)
  echo "CHUNK_DONE $i ($s-$e) $((t1 - t0)) s"
  echo "file '$n'" >> "$O/list.txt"
  i=$((i + 1))
done
ffmpeg -v error -y -f concat -safe 0 -i "$O/list.txt" -c copy "$O/video.mp4" || { echo "JOIN_FAILED"; exit 1; }
ffmpeg -v error -y -i "$O/video.mp4" -i "$MIX" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -movflags +faststart "$O/final.mp4" || { echo "SOUND_FAILED"; exit 1; }
echo "FINAL_DONE $O/final.mp4"
