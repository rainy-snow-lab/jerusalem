cd /root/work/gsv
cp s_jaffa/out.bin s_jaffa/out1.bin
bin/python fuse2.py s_jaffa 110 1.5 1 && bin/python pack0.py s_jaffa 600000 s_jaffa/in.bin s_jaffa/out1.bin && tr/gs s_jaffa/in.bin s_jaffa/out.bin 11 100000 640000
bin/python pack0.py s_jaffa 170000 s_jaffa/inm.bin && tr/gs s_jaffa/inm.bin s_jaffa/outm.bin 11 100000 250000
bin/python fuse2.py s_mah2 60 1.5 1 && bin/python pack0.py s_mah2 330000 s_mah2/in.bin && tr/gs s_mah2/in.bin s_mah2/out.bin 15 100000 480000
bin/python pack0.py s_mah2 150000 s_mah2/inm.bin && tr/gs s_mah2/inm.bin s_mah2/outm.bin 9 100000 220000
