"""content/crawl.json (snapshot of robotmadeit.com) -> content/projects.json + assets/img/*.webp
   usage: python3 tools/extract.py <folder of downloaded snapshot images>"""
import json,re,sys,os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageSequence
Image.MAX_IMAGE_PIXELS=None
RAW=sys.argv[1]; os.makedirs('assets/img',exist_ok=True)
d=json.load(open('content/crawl.json')); m=json.load(open('content/map.json'))
def key(u):
    u=u.split('?')[0]; return m.get('https:'+u if u.startswith('//') else u)
FAB='robox yeasayer-crystalline-stage manufactured-materiality-01 erosion-table manifold-tectonics memorial-transit-shelter manufactured-materiality-02 immuring expressive-morphologies moca-pavilion manufactured-materiality-03 rose-window kaledoscope manufactured-materiality-04 asteriskos-light-diffusion-panel'.split()
PROD='faceted-console tetra duality-table voronoi-stool carrara-table tree-shelf vi-beam hughes fuse-table y-cabs pepper-table electric-crank-desk audio-console mira-table 90deg z-table digital-hure tube-table play-table formlabs sarajevo-table'.split()
RES='fin0 beetle fuzzy-robots workshop-01 workshop-02 whole-dichotomy swarmal-morphology mute-form fabric-form the-promiscuous-cube house-xi incongruous-figures design-documentation fashion-museum dynamic-spatial-configuration'.split()
TEA='asu-rhino-spring-2022 asu-421 taliesin'.split(); MED='asteriskos-branding vintage-branding vine-stool dadash-chair'.split()
cov={}
for i,s in enumerate(FAB): cov[s]=('/digital-fabrication',i+1)
for i,s in enumerate(PROD): cov[s]=('/product-development',i)
for s,i in zip(RES,[4,1,2,3,5,6,7,8,9,10,11,12,13,14,15]): cov[s]=('/research',i)
for i,s in enumerate(TEA): cov[s]=('/teaching',i)
cov['vine-stool']=('/media',6); cov['dadash-chair']=('/media',12)
cov['asteriskos-branding']=('/media',0); cov['vintage-branding']=('/media',1)
TITLE={'fin0':'FIN.0','asu-rhino-spring-2022':'ASU Rhino & Grasshopper, Spring 2022','asu-421':'ASU ADE 421 Studio','taliesin':'Taliesin School of Architecture','robox':'Robox Metal Fabrication','asteriskos-light-diffusion-panel':'Light Diffusion Panel','beetle':'Beetle for Rhino','y-cabs':'YCab'}
DROP={'memorial-transit-shelter':{6}}   # stock Squarespace placeholder landscape
# obvious typos on the old site, corrected here
FIX=[('completely illuminating human error mistakes','completely eliminating human error'),('to expect level programmers','to be expert-level programmers'),('Yeasyer','Yeasayer'),("Reas' vission of a crystalline","Reas’ vision of crystalline"),('state environment','stage environment'),('Tom Wiscome','Tom Wiscombe'),('collegues','colleagues'),('superimopsing','superimposing'),('“Voroni”','“Voronoi”'),('“Delanay”','“Delaunay”'),('Benjmain','Benjamin'),('proportional the the','proportional to the'),('new introduces new methods','introduces new methods'),('The Guest can','The guest can'),('modelling','modeling'),('focusses','focuses'),('­',''),('-­‐','-')]
SKIP=re.compile(r'^(View fullsize|Slide \d+.*|\[.*|Read The Article|See .*|Tags:.*|al\.|http.*|Watch 3D.*|KaLEDoscope / .*)$')
def copy(s,t,title):
    out=[];client=None;seen=set()
    for x in t:
        for a,b in FIX: x=x.replace(a,b)
        x=re.sub('[­‐]+','-',x).replace('--','-').strip(' /')
        c=re.match(r'^(?:Designed|Design) for (.+?)(?: by (.+))?$',x) or re.match(r'^Client: (.+)()$',x)
        if c:
            client=c.group(1)
            if c.group(2): out.append({'p':'Designed by '+c.group(2)+'.'})
            continue
        k=re.sub(r'\W','',x.lower())
        if not k or SKIP.match(x) or k in seen or k==re.sub(r'\W','',title.lower()) or k in re.sub(r'\W','',d['/'+s]['title'].lower()): continue
        seen.add(k)
        out.append({'h' if len(x)<64 and not x.endswith(('.',':')) else 'p':x.lstrip('| ')})
    if s=='kaledoscope': out=[{'p':'KaLEDoscope is a'+' '.join(o.get('p','') for o in out if o.get('p','')).split('is a',1)[-1]}]
    return out,client
P=[];jobs={}
def im(k,name): jobs[name]=k; return name
def vids(v):
    r=[]
    for u in v:
        u=u.replace('&amp;','&'); a=re.search(r'vimeo\.com/video/(\d+)(?:.*?[?&]h=(\w+))?',u); b=re.search(r'youtube\.com/embed/([\w-]+)',u)
        x={'type':'vimeo','id':a.group(1),'h':a.group(2)} if a else {'type':'youtube','id':b.group(1)} if b else None
        if x and x['id'] not in [y['id'] for y in r]: r.append(x)
    return r
for cat,L in (('fabrication',FAB),('product',PROD),('research',RES),('teaching',TEA),('media',MED)):
    for s in L:
        x=d['/'+s]; t=TITLE.get(s,x['title'].replace(' — Design Bits',''))
        ks=[(i,key(q['u'])) for i,q in enumerate(x['images'])]
        if s=='beetle': ks=[q for q in ks if q[0]>4]
        imgs=[im(k,f'{s}-{i:02d}') for i,k in ks if k and i not in DROP.get(s,())]
        pg,ix=cov[s]; c=im(key(d[pg]['images'][ix]['u']),f'{s}-cover')
        body,cl=copy(s,x['text'],t)
        P.append({'id':s,'title':t,'cat':cat,'client':cl,'cover':c,'body':body,'images':imgs,'videos':vids(x['video'])})
V=d['/visualization'];M=d['/media']
def gal(pid,title,cat,src,idx,cover,body,vv=[]):
    P.append({'id':pid,'title':title,'cat':cat,'client':None,'cover':im(key(src['images'][cover]['u']),pid+'-cover'),'body':[{'p':body}],
      'images':[im(key(src['images'][i]['u']),f'{pid}-{n:02d}') for n,i in enumerate(idx)],'videos':vids(vv)})
gal('interactive-vr','Interactive and virtual reality','visualization',V,range(0,5),0,'Real-time interactive tools developed for desktop and VR distribution.',V['video'])
gal('architectural-visualization','Architectural visualization','visualization',V,range(5,17),7,'Photorealistic images and animations created for web and print distribution.')
gal('product-visualization','Product visualization','visualization',V,range(17,32),26,'Photorealistic and concept images created for marketing and sales material.')
gal('graphic-design','Graphic design','media',M,range(15,21),16,'Print advertising, portfolios and booklets.')
for i,n in enumerate(['best-western','intel','vice','creators-project','moca','tempe','aeg','architekton','asy','thfp','180','red-bull']): im(key(d['/']['images'][5+i]['u']),'client-'+n)
im(key(d['/']['images'][2]['u']),'cap-fabrication'); im(key(d['/']['images'][1]['u']),'cap-product'); im(key(d['/']['images'][3]['u']),'cap-visualization'); im(key(d['/']['images'][4]['u']),'cap-architecture')
def conv(nk):
    n,k=nk; a=Image.open(f'{RAW}/{k}')
    if getattr(a,'n_frames',1)>1:
        W=min(a.width,900);H=round(a.height*W/a.width);fr=[];du=[]
        for f in ImageSequence.Iterator(a): fr.append(f.convert('RGB').resize((W,H)));du.append(f.info.get('duration',80) or 80)
        fr[0].save(f'assets/img/{n}.webp',save_all=True,append_images=fr[1:],duration=du,loop=0,quality=62,method=3)
        b=fr[0].copy();b.thumbnail((750,1400));b.save(f'assets/img/{n}-sm.webp',quality=76);return n,[W,H,1]
    a=a.convert('RGBA');bg=Image.new('RGB',a.size,'white');bg.paste(a,mask=a.getchannel('A'));a=bg
    a.thumbnail((1500,2000));a.save(f'assets/img/{n}.webp',quality=80,method=4);s=a.size
    a.thumbnail((750,1400));a.save(f'assets/img/{n}-sm.webp',quality=76,method=4);return n,[*s,0]
if __name__=='__main__':
    with ProcessPoolExecutor() as ex: dims=dict(ex.map(conv,jobs.items()))
    json.dump({'projects':P,'dims':dims},open('content/projects.json','w'),indent=1,ensure_ascii=False)
    print(len(P),'projects',len(dims),'images')
    for p in P: print(p['id'],'|',p['client'],'|',[list(b)[0]+':'+list(b.values())[0][:46] for b in p['body']][:9])
