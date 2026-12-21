#!/bin/sh
i=0
while IFS= read -r line; do
say -v Xander -r 150 -o "/tmp/scs-film/$i.aiff" "$line" </dev/null
afinfo "/tmp/scs-film/$i.aiff" |grep duration
i=$((i+1))
done < design/film/vertelling.txt
