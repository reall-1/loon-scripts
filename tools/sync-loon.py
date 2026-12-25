import ast, hashlib, json, re, subprocess, sys
from pathlib import Path
from datetime import datetime, timezone, timedelta

def require(ok,msg):
    if not ok: raise ValueError(msg)

def sha(s):
    return hashlib.sha256(s.encode()).hexdigest()

def version(s):
    m=re.search(r'^#!name=(.+?)(?: v1\.0\.(\d+))?$',s,re.M)
    v='1.0.'+str(int(m[2] or 0)+1)
    s=re.sub(r'^#!version=.*\n','',s,flags=re.M)
    if m[1].startswith('虎扑'):
        day=datetime.now(timezone(timedelta(hours=8))).date().isoformat()
        s=re.sub(r'^#!date=.*','#!date='+day+' · v'+v,s,flags=re.M)
        s=re.sub(r'^#!desc=(?:【v[0-9.]+】)?','#!desc=【v'+v+'】',s,flags=re.M)
        return s.replace(m[0],'#!name=虎扑去广告 v'+v+'\n#!version='+v,1)
    return s.replace(m[0],'#!name='+m[1]+' v'+v+'\n#!version='+v,1)

def parse(files):
    paths={}
    api=files['api']
    # Parse upstream as data, never execute downloaded code.
    methods='get_interactive_task_list view_article_task favorite_article_task rating_article_task share_probation_task receive_activity_reward get_probation_list submit_probation_apply'.split()
    for method in methods:
        m=re.search(r'    def '+method+r'\([\s\S]*?\n        url = f"\{self\.[A-Z_]+\}(/[a-zA-Z0-9_/]+)"',api)
        require(m and '\n    def ' not in m[0],method)
        paths[method]=m[1]
        api=api[:m.start(1)]+'/ENDPOINT'+api[m.end(1):]
    return {'paths':paths,'hashes':{k:sha(ast.dump(ast.parse(api if k=='api' else v))) for k,v in files.items()}}

def smzdm(files,old):
    state=parse(files)
    require(state['hashes']==old['hashes'],'Python logic changed: review before porting')
    p=Path('apps/SMZDM/smzdm_loon.plugin')
    js=Path('apps/SMZDM/smzdm_loon.js')
    conf,src=p.read_text(),js.read_text()
    for method,new in state['paths'].items():
        prev=old['paths'][method]
        if prev==new: continue
        def stem(s): return re.sub(r'([/_]v)\d+',r'\1N',s)
        require(stem(prev)==stem(new) and src.count("'"+prev+"'")==1,'Changed operation: '+method)
        src=src.replace("'"+prev+"'","'"+new+"'")
        if method=='get_interactive_task_list':
            pattern=prev[1:].replace('/',r'\/')
            require(conf.count(pattern)==1,'Capture regex changed')
            conf=conf.replace(pattern,new[1:].replace('/',r'\/'))
    subprocess.run(['node','--check'],input=src,text=True,check=True)
    if state==old and '#!version=' in conf: return {},state
    conf,n=re.subn(r'/smzdm_loon\.js(?:\?v=[a-f0-9]+)?(?=,)', '/smzdm_loon.js?v='+sha(src)[:12],conf)
    require(n==2 and 'CAPTURE_ENABLE' in conf and 'CRONEXP' in conf,'Plugin format changed')
    return {p:version(conf),js:src},state

def rules(raw):
    return [x.strip() for x in raw.splitlines() if x.strip() and not x.strip().startswith('#')]

def hupu(raw,old):
    p=Path('apps/Hupu/Hupu-Pure.plugin')
    conf=p.read_text()
    lines=rules(raw)
    state=list(map(sha,lines))
    require(set(old)<=set(state),'Modified or deleted upstream rule: review required')
    extra=[x for x in lines if sha(x) not in old]
    if not extra: return {},old
    hosts=re.search(r'^hostname = (.+)$',conf,re.M)[1].split(', ')
    for line in extra:
        m=re.fullmatch(r"http-response-jq (\S+) '([^'\x60]+)'",line)
        require(m,'Only new array filters are supported')
        url,expr=m.groups()
        host,_,path=url.removeprefix('^https?://').partition('/')
        require(url.startswith('^https?://') and host in [h.replace('.',r'\.') for h in hosts],'Unknown host')
        require(re.fullmatch(r'(?:\.\*/)?[\w-]+(?:/[\w-]+)+',path),'Review broad regex')
        pattern=url.replace('/',r'\/')
        require(pattern not in conf and 'interfaceAd' not in path and 'user/v1/more' not in path,'Protected local rule')
        match=re.fullmatch(r'(\.(?:data|result)(?:\.\w+)+) \|= map\(select\((.+)\)\)',expr)
        require(match and len(expr)<1200,'Review new transformation')
        field,pred=match.groups()
        stripped=re.sub(r'"[^"\\]*"','',pred)
        require(re.fullmatch(r'[a-zA-Z0-9_. ()|/!=]+',stripped) and not re.search(r'(?<![!=])=(?!=)',stripped),'Invalid predicate')
        require(set(re.findall(r'(?<![.\w])\w+',stripped))<=set('not and or contains startswith endswith null false true'.split()),'Unknown jq operation')
        guarded='if ('+field+' | type) == "array" then ((try ('+expr+') catch null) // .) else . end'
        fixture={'type':'normal','id':17}
        obj={}
        cur=obj
        for key in field.split('.')[1:-1]: cur=cur.setdefault(key,{})
        sample=[fixture]
        if field=='.result.data' and 'aigameforge' in expr:
            sample += [{'type':'aigameforge'},{'data':{'type':'aigameforge'}},{'xid':'aigameforge123'}]
        cur[field.split('.')[-1]]=sample
        for source in [{},obj]:
            out=subprocess.run(['jq','-c',guarded],input=json.dumps(source),text=True,capture_output=True,timeout=3,check=True)
            if source: cur[field.split('.')[-1]]=[fixture]
            require(json.loads(out.stdout)==source,'Normal post filter failed')
        rule='response if $'+'{url} ~= /'+pattern+'/ then response.json.jq('+chr(96)+guarded+chr(96)+')'
        require(conf.count('[Rule]')==1,'Missing rule section')
        conf=conf.replace('[Rule]',rule+'\n\n[Rule]')
    return {p:version(conf)},state

if __name__=='__main__':
    kind=sys.argv[1]
    file=Path('apps') / {'hupu':'Hupu','smzdm':'SMZDM'}[kind] / ('sync-'+kind+'.json')
    old=json.loads(file.read_text())
    if kind=='hupu':
        outputs,state=hupu(Path('hu').read_text(),old)
    else:
        outputs,state=smzdm({k:Path(k+'.py').read_text() for k in old['hashes']},old)
    if outputs:
        for path,text in outputs.items(): path.write_text(text)
        file.write_text(json.dumps(state,indent=2)+'\n')
    print(kind,'updated' if outputs else 'unchanged')
