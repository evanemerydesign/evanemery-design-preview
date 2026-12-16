import sys,re,json,html,subprocess,os
from html.parser import HTMLParser
out=sys.argv[1]; base='https://www.robotmadeit.com'
def get(u): return subprocess.run(['curl','-sL','-m','40',u],capture_output=True).stdout.decode('utf8','replace')
class P(HTMLParser):
    def __init__(s): super().__init__(); s.t=[];s.im=[];s.l=[];s.v=[];s.skip=0;s.m=0
    def handle_starttag(s,t,a):
        a=dict(a)
        if t in('script','style','noscript'): s.skip+=1
        if t=='main' or a.get('id')=='page': s.m=1
        if t=='a' and a.get('href'): s.l.append(a['href'])
        if t=='iframe' and a.get('src'): s.v.append(a['src'])
        if a.get('data-html'): s.v+=re.findall(r'src="([^"]+)"',a['data-html'])
        if t=='img':
            u=a.get('data-src') or a.get('data-image') or a.get('src')
            if u and s.m and u not in [i['u'] for i in s.im]: s.im.append({'u':u,'dim':a.get('data-image-dimensions'),'alt':a.get('alt')})
    def handle_endtag(s,t):
        if t in('script','style','noscript'): s.skip=max(0,s.skip-1)
        if t=='main': s.m=0
    def handle_data(s,d):
        if s.m and not s.skip and d.strip(): s.t.append(d.strip())
q=['/','/digital-fabrication','/product-development','/visualization','/research','/teaching','/media','/contact','/media-portfolio','/index','/asu-rhino-spring-2022']
seen={}
while q and len(seen)<120:
    p=q.pop(0)
    if p in seen: continue
    h=get(base+p); x=P(); x.feed(h)
    ti=re.search(r'<title>(.*?)</title>',h,re.S)
    L=[]
    for l in x.l:
        l=l.replace(base,'').split('#')[0].split('?')[0]
        if l.startswith('/') and not l.startswith(('//','/cart','/apparel','/universal')) : 
            L.append(l)
            if l not in seen and l not in q: q.append(l)
    seen[p]={'title':html.unescape(ti.group(1).strip()) if ti else '','text':x.t,'images':x.im,'links':sorted(set(L)),'video':x.v}
json.dump(seen,open(out,'w'),indent=1)
for p,d in seen.items(): print(p,'|',d['title'],'| img',len(d['images']),'| vid',len(d['video']),'| chars',sum(map(len,d['text'])))
