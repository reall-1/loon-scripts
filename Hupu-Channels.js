(function(){
 let init=false, paths=[], removed=new Set(), out={}, state, route='', namesFound=[], parsed=false
 const key='hp26.summary', now=Date.now()
 function fresh(old){return {start:now,n:0,json:0,hits:0,best:[],sent:0,hitsRoutes:old&&old.hitsRoutes||[]}}
 function read(){try{return JSON.parse($persistentStore.read(key)||'null')}catch(e){return null}}
 function report(x){
  return ['已检查 '+x.n+' 条，JSON '+x.json+' 条，已过滤 '+x.hits+' 条',x.initInfo||x.best.map(b=>b.route+' '+b.namesFound.join('/')).join('\n')||'未发现同一响应中有多个频道名']
 }
 if(typeof $argument==='string'&&/^hp25=(reset|show)$/.test($argument)){
  try{
   const old=read()
   if($argument==='hp25=reset'){
    if($persistentStore.write(JSON.stringify(fresh(old)),key)===false)throw Error()
    $notification.post('虎扑频道 v2.6','诊断已重启，持续10分钟','请打开虎扑，修改频道后运行「虎扑频道·查看结果」')
   }else{
    const info=old?report(old):['暂无记录','请先运行重启诊断']
    console.log(info.join(' '))
    $notification.post('虎扑频道 v2.6',info[0],info[1])
   }
  }catch(e){console.log('诊断操作失败')}
  return $done()
 }
 function scan(){
  const s=$response.body
  route=$request.url.split('?')[0].split('/').slice(3).filter(x=>/^[a-zA-Z_]{1,32}$/.test(x)).slice(-3).join('/')||'unknown'
  init=route==='bplapi/device/init'
  const standard=/channel|tab|nav|config/i.test(route)
  const prev=read()||fresh()
  if(now-prev.start<600000&&prev.last&&now-prev.last>=30000){prev.sent=0;prev.resume=now}
  prev.last=now
  if(now-prev.start<=600000)state=prev
  if(!init&&!state&&!standard&&!(prev.hitsRoutes||[]).includes(route))return
  if(typeof s!=='string'||s.length>2000000)return
  const data=JSON.parse(s)
  parsed=true
  const labels=['热榜','视频','推荐','NBA','英雄联盟','国际足球','AI工坊','播客']
  const found=new Set()
  JSON.stringify(data,(k,v)=>{if(typeof v==='string'&&labels.includes(v))found.add(v);return v})
  namesFound=Array.from(found)
  if(init){
   function visit(v,p){
    if(typeof v==='string'&&/^(热榜|推荐|视频|短视频|video|video_tab)$/i.test(v)&&paths.length<6)paths.push(v+'='+p.slice(-3).join('.'))
    if(v&&typeof v==='object')for(const k of Object.keys(v))visit(v[k],p.concat(/^[a-z_]{1,28}$/i.test(k)?k:'*'))
   }
   visit(data,[])
  }
  if(!init&&(!found.has('视频')||!found.has('推荐')))return
  const stack=[], edits=[], token=/"(?:\\.|[^"\\])*"|[[\]{},]/g
  let m
  while((m=token.exec(s))){
   const c=m[0], pos=m.index, a=stack[stack.length-1]
   if(c==='['||c==='{')stack.push(c==='['?[pos+1]:null)
   else if(c===','&&a)a.push(pos+1)
   else if(c===']'||c==='}'){
    stack.pop()
    if(!a||a.length<2||a.length>150)continue
    const raw=a.map((b,i)=>s.slice(b,a[i+1]?a[i+1]-1:pos))
    const rows=raw.map(t=>JSON.parse(t))
    for(const key of new Set(['',...rows.flatMap(r=>r&&typeof r==='object'?Object.keys(r).filter(k=>labels.includes(r[k])):[])])){
     const names=rows.map(r=>key?r&&r[key]:r)
     const hot=names.includes('热榜')
     if(!hot&&!(standard&&names.includes('NBA')&&names.includes('英雄联盟')))continue
     const targets=names.map((n,i)=>{
      if(n==='视频'||n==='推荐')return n
      if(init&&hot&&key&&rows[i]&&typeof rows[i]==='object'&&(!n||n==='短视频')&&Object.entries(rows[i]).some(([k,v])=>/^(tabType|channelType|tabKey|channelKey|type|key)$/i.test(k)&&/^(video|video_tab)$/i.test(v)))return '视频'
      return ''
     })
     const hits=targets.filter(Boolean)
     if(!hits.length||new Set(hits).size!==hits.length)continue
     if(hits.length<2&&!(init&&hot))continue
     const keep=raw.filter((_,i)=>!targets[i])
     hits.forEach(n=>removed.add(n))
     if(!edits.some(e=>e.start>=a[0]))edits.push({start:a[0],end:pos,value:keep.join(',')})
     break
    }
   }
  }
  if(edits.length){
   let body=s
   for(const e of edits.reverse())body=body.slice(0,e.start)+e.value+body.slice(e.end)
   JSON.parse(body)
   out.body=body
  }
 }
 try{scan()}catch(e){}
 try{
  if(state){
   const oldInfo=state.initInfo
   if(init)state.initInfo='init '+(out.body?'已移除'+Array.from(removed).join('/'):'未改动')+' '+(paths.join(' ')||'未见频道名')
   state.n++
   if(parsed)state.json++
   if(out.body){
    state.hits++
    state.hitsRoutes=Array.from(new Set([...(state.hitsRoutes||[]),route]))
   }
   if(namesFound.length>=2){
    const score=namesFound.length+(out.body?20:0)+(namesFound.includes('热榜')?4:0)
    if(!state.best.some(x=>x.route===route&&x.score>=score)){
     state.best=state.best.filter(x=>x.route!==route).concat({route,score,namesFound}).sort((a,b)=>b.score-a.score).slice(0,2)
    }
   }
   const [title,detail]=report(state)
   const level=state.hits?4:now-(state.resume||state.start)>=30000?3:state.n>=20?2:1
   const notify=level>state.sent||oldInfo!==state.initInfo
   state.sent=level
   $persistentStore.write(JSON.stringify(state),key)
   console.log('[虎扑频道汇总] '+title+' '+detail)
   if(notify)$notification.post('虎扑频道汇总 v2.6',title,detail)
  }
 }catch(e){console.log('[虎扑频道汇总] 统计失败')}
 $done(out)
})();