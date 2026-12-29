#!/bin/sh
# Run before every push: ./release.sh 4
# Stamps a version on each file link so browsers never mix old and new files.
[ -n "$1" ] || { echo "usage: ./release.sh VERSION"; exit 1; }
sed -i -E "s#(\"style\.css|\"js/main\.js)(\?v=[0-9]+)?\"#\1?v=$1\"#g" index.html
sed -i -E "s#(from ?'\./[a-z.]+\.js)(\?v=[0-9]+)?'#\1?v=$1'#g" js/audio.js js/core.js js/data.js js/drive.js js/fly.js js/main.js js/shoot.js
