#!/bin/bash
# look.sh имя ex ey ez tx ty tz : камера относительно мельницы (y от подиума)
echo "const c=G.camera,T=[-343+($5),66.32+($6),573.4+($7)];c.position.set(-343+($2),66.32+($3),573.4+($4));c.lookAt(...T);c.updateMatrixWorld();(await import(\"./js/lite.js\")).liteTick(1);return pic({at:c.position.toArray(),to:T})" | ./ev 9400 run /tmp/w/o_$1.jpg
