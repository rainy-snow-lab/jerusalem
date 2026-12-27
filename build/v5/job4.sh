cd /root/work/gsv; while pgrep -x gs >/dev/null; do sleep 2; done
bin/python pack0.py s_jaffa 170000 s_jaffa/inm.bin && tr/gs s_jaffa/inm.bin s_jaffa/outm.bin 11 100000 240000
bin/python fuse2.py s_mah2 60 1.5 1 && bin/python pack0.py s_mah2 330000 s_mah2/in.bin && tr/gs s_mah2/in.bin s_mah2/out.bin 16 100000 480000
bin/python pack0.py s_mah2 150000 s_mah2/inm.bin && tr/gs s_mah2/inm.bin s_mah2/outm.bin 9 100000 220000
