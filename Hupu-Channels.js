// Only filter a channel array containing the three known fixed titles.
(function(){
 let out={}
 try{
  const s=$response.body
  if(typeof s!=='string'||s.length>2000000)return $done({})
  JSON.parse(s)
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
    for(const key of ['name','title','channelName','tabName','channelTitle','tabTitle','displayName','channel_name','tab_name','label','text','']){
     const names=rows.map(r=>key?r&&r[key]:r)
     if(!['热榜','视频','推荐'].every(n=>names.includes(n)))continue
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
   out.body=body
  }
  console.log('[HP频道] 匹配列表数 '+edits.length)
 }catch(e){console.log('[HP频道] 跳过异常响应')}
 $done(out)
})();