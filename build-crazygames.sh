#!/bin/sh
# Makes dist/pirates-crazygames.zip: the upload for the CrazyGames developer portal.
set -e
rm -rf dist/crazygames dist/pirates-crazygames.zip && mkdir -p dist/crazygames
cp -r index.html style.css js fonts licenses dist/crazygames/
sed -i 's/<html lang="en">/<html lang="en" data-build="cg">/; s/?v=[0-9]*//g' dist/crazygames/index.html
sed -i -E "s#(from ?'\./[a-z.]+\.js)\?v=[0-9]+'#\1'#g" dist/crazygames/js/[a-s]*.js
(cd dist/crazygames && zip -qr ../pirates-crazygames.zip .)
