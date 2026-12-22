// Only filter a channel array containing the three known fixed titles.
(function(){
 let out={}
 try{
  const s=$response.body
  if(typeof s!=='string'||s.length>2000000)return $done({})
  const route=$request.url.split('?')[0].split('/').slice(3).filter(x=>/^[a-zA-Z_]{1,32}$/.test(x)).slice(-4).join('/')
  function note(id,msg){
   try{
    const k='hp23.'+id
    if($persistentStore.read(k))return
    $notification.post('虎扑频道 v2.3',msg,id==='start'?'请打开全部频道，再返回首页':route)
    $persistentStore.write('1',k)
   }catch(e){}
  }
  const key='hp23.begin', now=Date.now(), start=Number($persistentStore.read(key))||now
  if(start===now)$persistentStore.write(String(now),key)
  note('start','已收到虎扑响应')
  const standard=/channel|tab|nav|config/i.test(route)
  if(now-start>600000&&!standard&&!$persistentStore.read('hp23.ok.'+route))return $done({})
  if(!/热榜|视频|推荐|\\u(?:70ed|89c6|63a8)/i.test(s))return $done({})
  const data=JSON.parse(s)
  const decoded=JSON.stringify(data)
  if(!decoded.includes('视频')||!decoded.includes('推荐'))return $done({})
  const likely=decoded.includes('热榜')||decoded.includes('英雄联盟')&&decoded.includes('NBA')
  const stack=[], edits=[], token=/"(?:\\.|[^"\\])*"|[[\]{},]/g
  let m
  while((m=token.exec(s))){
   const c=m[0], pos=m.index, a=stack[stack.length-1]
   if(c==='['||c==='{')stack.push(c==='['?[pos+1]:null)
   else if(c===','&&a)a.push(pos+1)
   else if(c===']'||c==='}'){
    stack.pop()
    if(!a||a.length<3||a.length>150)continue
    const raw=a.map((b,i)=>s.slice(b,a[i+1]?a[i+1]-1:pos))
    const rows=raw.map(t=>JSON.parse(t))
    for(const key of ['name','title','channelName','tabName','channelTitle','tabTitle','displayName','channel_name','tab_name','label','text','display','showName','bizName','navName','columnName','tabText','channelTitleName','shortName','value','']){
     const names=rows.map(r=>key?r&&r[key]:r)
     if(!names.includes('视频')||!names.includes('推荐'))continue
     if(!names.includes('热榜')&&!(standard&&names.includes('NBA')&&names.includes('英雄联盟')))continue
     const keep=raw.filter((_,i)=>names[i]!=='视频'&&names[i]!=='推荐')
     if(!edits.some(e=>e.start>=a[0]))edits.push({start:a[0],end:pos,value:keep.join(',')})
     break
    }
   }
  }
  if(edits.length){
   let body=s
   for(const e of edits.reverse())body=body.slice(0,e.start)+e.value+body.slice(e.end)
   JSON.parse(body)
   $persistentStore.write('1','hp23.ok.'+route)
   out.body=body
   note('hit','已过滤视频和推荐')
  }
  if(!edits.length&&likely)note('candidate','疑似频道数据，未修改')
  console.log('[HP频道] 匹配列表数 '+edits.length)
 }catch(e){console.log('[HP频道] 跳过异常响应')}
 $done(out)
})();