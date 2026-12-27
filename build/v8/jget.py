import json,urllib.request,concurrent.futures as c,os,sys
K=json.load(open('jm.json'));H={'User-Agent':'street-research/1.0'}
def g(i):
  fn=f'jo/{i}.jpg'
  if not os.path.exists(fn):
    d=json.load(urllib.request.urlopen(urllib.request.Request(f"https://graph.mapillary.com/{K[i][3]}?fields=thumb_2048_url",headers=H),timeout=40));open(fn,'wb').write(urllib.request.urlopen(d['thumb_2048_url'],timeout=90).read())
list(c.ThreadPoolExecutor(12).map(g,map(int,sys.argv[1:])))
