#!/bin/bash
# Mueve las descargas dq_<archivo>.png de la carpeta Descargas a iconos-nuevos/<archivo>.png
D="$USERPROFILE/Downloads"; R="$(dirname "$0")/../../iconos-nuevos"
for f in "$D"/dq_*.png; do [ -f "$f" ] || continue; n=$(basename "$f"); n=${n#dq_}; n=$(echo "$n" | sed -E 's/ \([0-9]+\)//'); mv -f "$f" "$R/$n"; echo "ok $n"; done
ls "$R" | grep -cE '\.(png|jpg)$'
