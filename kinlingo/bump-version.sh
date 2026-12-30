#!/bin/sh
# Gives every file a new ?v= so phones load the newest version at once instead of a cached copy.
V=$(date +%Y%m%d%H%M)
cd "$(dirname "$0")"
sed -i -E "s#(styles\.css|js/app\.js|js/hl/kernel\.js)(\?v=[0-9]+)?\"#\1?v=$V\"#g" index.html tree-preview.html
sed -i -E "s#from '\./([a-z/]+)\.js(\?v=[0-9]+)?'#from './\1.js?v=$V'#g" js/*.js
sed -i -E "s#import\('\./kin3d\.js(\?v=[0-9]+)?'\)#import('./kin3d.js?v=$V')#g" js/app.js
echo "version $V"
