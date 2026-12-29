import sys,urllib.request
def ev(js,port=8200):return urllib.request.urlopen(urllib.request.Request(f'http://localhost:{port}/',js.encode()),timeout=170).read().decode()
