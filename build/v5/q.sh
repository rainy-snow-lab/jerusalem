cd /root/work/gsv; while pgrep -f "sfm.py s_" >/dev/null; do sleep 2; done
mkdir -p s_mah2; cp s_mahane/meta.json s_mahane/w*.npz s_mah2/; for f in s_mahane/*.jpg; do ln -sf ../$f s_mah2/; done
nice -n 12 bin/python sfm.py s_mah2 14 20-53 > sfm_mah2.log 2>&1
