import json,struct,sys
for k in sys.argv[1:]:
    b=open('g/'+k+'.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n])
    print('##',k,j['asset'].get('extras',{}).get('author'),j['asset'].get('extras',{}).get('license'),len(j['meshes']),'ext',j.get('extensionsUsed'),'imgs',len(j.get('images',[])))
    use={}
    for m in j['meshes']:
        for p in m['primitives']:
            use[p.get('material')]=use.get(p.get('material'),0)+j['accessors'][p['indices']]['count']//3
    for i,m in enumerate(j.get('materials',[])):
        q=m.get('pbrMetallicRoughness',{});sg=m.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness')
        print('  ',i,m['name'][:28],use.get(i),[round(x,2) for x in (q.get('baseColorFactor') or (sg or {}).get('diffuseFactor') or [1,1,1])],'m',q.get('metallicFactor',1),'r',q.get('roughnessFactor',1),'T' if 'baseColorTexture' in q or 'diffuseTexture' in (sg or {}) else '',m.get('alphaMode',''),'E' if m.get('emissiveFactor') else '')
