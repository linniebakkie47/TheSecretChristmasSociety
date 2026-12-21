#!/bin/sh
set -eu
ff=$(echo /tmp/scs-film-tools/imageio_ffmpeg/binaries/ffmpeg-*)
for i in 0 1 2 3 4 5; do echo "file 'part$i.mp4'"; done > /tmp/scs-film/delen.txt
"$ff" -loglevel error -y -f concat -safe 0 -i /tmp/scs-film/delen.txt -i /tmp/scs-film/mix.m4a -map 0:v -map 1:a -c copy -movflags +faststart -t 60 app/media/operatie-noordpool.mp4
