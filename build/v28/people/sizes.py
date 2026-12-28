"""Обновляет размеры в js/files.js для названных файлов, если сам список не менялся: python3 sizes.py people/dati5.webp ..."""
import re,sys,os
G='/root/work/game/';f=G+'js/files.js';s=open(f).read()
for n in sys.argv[1:]:s,k=re.subn(r'(\["%s",)\d+'%re.escape(n),lambda m:m[1]+str(os.path.getsize(G+n)),s);print(n,k)
open(f,'w').write(s)
