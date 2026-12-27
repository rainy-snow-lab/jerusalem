import json,re,html,time,urllib.request,urllib.parse,sys
P='/root/work/ph2/'; import os
P=os.path.expanduser('~/work/ph2/')
cat={str(e[0]):e[1] for l in json.load(open(P+'cat.json')).values() for e in l}; rec=json.load(open(P+'rec.json'))
ids=[int(i) for i in "739 791 1886 786 762 649 654 667 669 675 685 699 709 724 735 756 757 766 768 789 1994 1990 2023 1998 1771 5079 5046 5068 5061 1296 1766 1764 1760 1774 1775 1761 5026 5022 5078 5062 5056 5033 5004 5034 5003 5012 5042 5001 1473 5044 5041 1519 1516 5075".split()]
def fn(i):
    if i<5000: return cat[str(i)] if isinstance(cat,dict) else cat[i]
    r=rec[str(i)] if isinstance(rec,dict) else rec[i]; return r[0]
def cl(f):
    f=f if isinstance(f,str) else f[0]
    return 'File:'+re.sub('^File:','',urllib.parse.unquote(f)).replace('_',' ')
N={i:cl(fn(i)) for i in ids}; T=list(dict.fromkeys(N.values())); out={}
for k in range(0,len(T),20):
    q=urllib.parse.urlencode(dict(action='query',format='json',prop='imageinfo',iiprop='extmetadata|url',iiextmetadatafilter='Artist|LicenseShortName|LicenseUrl|Attribution',titles='|'.join(T[k:k+20]),redirects=1)).encode()
    for t in range(4):
        try: d=json.load(urllib.request.urlopen(urllib.request.Request('https://commons.wikimedia.org/w/api.php',q,{'User-Agent':'photo-credits/1.0'}),timeout=20)); break
        except Exception as e: print(e); time.sleep(5*(t+1))
    else: sys.exit('failed')
    ren={x['to']:x['from'] for x in d['query'].get('redirects',[])}
    for p in d['query']['pages'].values():
        if 'imageinfo' not in p: print('MISSING',p['title']); continue
        m=p['imageinfo'][0]['extmetadata']; g=lambda k:re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>','',m.get(k,{}).get('value','')))).strip()
        out[ren.get(p['title'],p['title'])]=dict(n=p['title'][5:],a=g('Artist'),l=g('LicenseShortName'),lu=g('LicenseUrl'),u=p['imageinfo'][0]['descriptionurl'])
    time.sleep(2)
print([x for x in T if x not in out]); json.dump([dict(id=i,**out[N[i]]) for i in ids if N[i] in out],open(os.path.expanduser('~/work/cred/c.json'),'w'),ensure_ascii=False,indent=0)
for v in out.values(): print(v['l'],'|',v['a'][:70],'|',v['n'][:50])
