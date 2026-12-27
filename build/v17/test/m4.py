import json,sys;sys.path.insert(0,'/tmp');from m1 import sh
json.dump([sh('a','zion',1.6,5.4,1.8,-.1,.6,1.1),sh('b','mahane',1.6,4.6,1.8,-.2,.6,1.0)],open('/tmp/va.json','w'))
json.dump([sh('c','safra',1.2,4.8,1.7,0,.2,.9),sh('d','center',.5,3.4,1.6,0,0,1.0)],open('/tmp/vb.json','w'))
