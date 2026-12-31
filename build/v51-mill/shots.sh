L='(await import("./js/lite.js")).liteTick(1)'
V() { echo "const c=G.camera,f=c.fov;c.fov=$2;c.updateProjectionMatrix();c.position.set($3);c.lookAt($4);c.updateMatrixWorld();$L;const r=pic({at:c.position.toArray(),to:[$4]});c.fov=f;c.updateProjectionMatrix();return r" | ./ev 9400 run /tmp/w/o_$1.jpg >/dev/null; }
echo "const h=G.D.mill;h.head.rotation.y=Math.atan2(Math.sin(267*Math.PI/180),-Math.cos(267*Math.PI/180));h.wheel.rotation.z=.95" | ./ev 9400 run >/dev/null
V ref 8 "-343+279.4,46.5,573.4-83.8" "-343,79,573.4"
V far1 50 "-343+279.4,46.5,573.4-83.8" "-343,72,573.4"
V far2 12 "20,62,330" "-343,76,573.4"
V near 60 "-352,68,581" "-343,74,573.4"
echo "G.setHour(21.5);await at({go:'mill',t:4})" | ./ev 9400 run
V n1 60 "-334,68,600" "-343,74,573.4"
V n2 60 "-346.5,68,586" "-344.5,72,573.4"
