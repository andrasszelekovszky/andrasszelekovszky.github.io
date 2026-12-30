# fetch.py <saved status json>: downloads each finished painting under its city's name
import json,sys,subprocess,os,re,hashlib; sys.path.insert(0,'.'); import brief
d=json.load(open(sys.argv[1])); names={brief.prompt(k)[:75]:k for k in brief.B}; cost=0
for g in d['generations']:
    if g['model_id']=='iterator' or g['status']!='completed':
        if g['model_id']!='iterator': print(g['status'],g['prompt'][46:90])
        continue
    k=next((v for n,v in names.items() if g['prompt'].startswith(n[:60+0]) and brief.B[v][0] in g['prompt'][:140]),None); cost+=g['price']['credits']
    if not k: print('?',g['prompt'][:100]); continue
    if os.path.exists(f'raw/{k}.png'): i=1; 
    r=subprocess.run(['curl','-s','-o',f'raw/{k}.png','-m','90','-w','%{http_code} %{size_download}',g['content_url']],capture_output=True,text=True).stdout; print(k,r)
print(d['status_counts'],'credits',round(cost))
