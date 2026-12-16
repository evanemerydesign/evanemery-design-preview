import json,hashlib,subprocess,os,sys
from concurrent.futures import ThreadPoolExecutor as T
d=json.load(open('rmi/crawl.json')); m={}
for p,x in d.items():
    for i in x['images']:
        u=i['u'].split('?')[0]; u='https:'+u if u.startswith('//') else u
        if u.startswith('http') and 'squarespace' in u: m[u]=hashlib.sha1(u.encode()).hexdigest()[:12]
def g(kv):
    u,h=kv; o='rmi/img/'+h
    if not os.path.exists(o) or os.path.getsize(o)<500: subprocess.run(['curl','-sL','-m','90','--retry','2','-H','Accept: image/jpeg,image/png,image/gif','-o',o,u+'?format=1500w'])
    return os.path.exists(o) and os.path.getsize(o)
with T(8) as t: r=list(t.map(g,m.items()))
json.dump(m,open('rmi/map.json','w'),indent=0)
print(len(m),'images',sum(map(int,r))//10**6,'MB, failed',sum(1 for x in r if not x))
