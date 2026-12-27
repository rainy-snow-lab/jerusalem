cd /root/work/gsv; while pgrep -f "depth.py" >/dev/null; do sleep 3; done
bin/python fuse.py s_jaffa 0 0 110 1.5 && bin/python pack0.py s_jaffa 520000 s_jaffa/in.bin && tr/gs s_jaffa/in.bin s_jaffa/i0_ 0 && tr/gs s_jaffa/in.bin s_jaffa/out.bin 24
