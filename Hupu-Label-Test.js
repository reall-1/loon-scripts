// Hupu init only. Local counters and label summaries. No remote logging.
(function(){
 const key="hp35-init-", mode=typeof $argument==="string"?$argument:"";
 const read=k=>{try{return $persistentStore.read(key+k)||""}catch(_){return ""}};
 const save=(k,v)=>{try{$persistentStore.write(String(v),key+k)}catch(_){}};
 const stamp=()=>new Date().toLocaleTimeString();
 function show(msg){
   console.log("虎扑频道 3.5 "+msg);
   try{$notification.post("虎扑频道 3.5","本机自检",msg)}catch(_){console.log("通知发送失败")}
 }
 if(mode==="check"||typeof $request==="undefined"){
   const t=String(Date.now());save("test",t);
   show((read("test")===t?"":"存储不可用\n")+ "初始化路径 "+(read("path")||"未命中")+"\n最近响应 "+(read("res")||"未记录")+"\n"+(read("summary")||"尚无处理结果"));
   return $done({});
 }
 const path=String($request.url||"").split("?")[0];
 const parts=path.split("/").slice(3).filter(Boolean);
 const names=parts.filter(t=>/^[a-zA-Z_]{1,32}$/.test(t)).slice(-3).join("/");
 const init=names.toLowerCase()==="bplapi/device/init" || /\/bplapi\/(?:v?\d+\/)?device\/(?:v?\d+\/)?init(?:[./]|$)/i.test(path);
 if(mode==="req"){
   if(Date.now()-Number(read("last")||0)>30000){save("api",stamp());save("last",Date.now());}
 }
 if(!init) return $done({});
 const safe=parts.slice(-7).map(x=>/^(bplapi|device|init|v\d{1,2}|\d|[\d]{1,2}\.[\d]{1,2}\.[\d]{1,3})$/i.test(x)?x:"*").join("/");
 save("path",safe);
 if(mode==="req"||typeof $response==="undefined"||!$response){
   save("req",stamp());console.log("虎扑频道 3.5 收到初始化请求");return $done({});
 }
 const status=Number($response.status||$response.statusCode||0);
 save("res",stamp()+" HTTP "+status);
 save("summary","已进入响应脚本，未完成");
 function report(msg){
   save("summary",msg);
   show(msg);
 }
 if(status&&status!==200){report("HTTP "+status+"，跳过");return $done({});}
 try{
   const raw=$response.body;
   if(typeof raw!=="string"||!raw.length||raw.length>4000000){report("响应体不可读或过大");return $done({});}
   const numbers=[], prefix="__hp32Num_";
   const root=JSON.parse(raw.replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,t=>{
     if(t[0]==='"'){if(JSON.parse(t).includes(prefix))throw Error();return t;}
     return t.length<16?t:'"'+prefix+(numbers.push(t)-1)+'"';
   }));
   const fields=["name","title","tabName","channelName","displayName","label","text","tabTitle"];
   const known=new Set(["热榜","视频","短视频","推荐","综合","综合体育","NBA","关注","热门","社区","直播"]);
   const keyLabel=k=>/^[A-Za-z_][A-Za-z0-9_]{0,48}$/.test(k)&&!/\d{6}/.test(k)?k:"*";
   let count=0, notes=[], used=read("used")==="yes";
   function scan(v,p,depth){
     if(!v||typeof v!=="object"||depth>16)return;
     if(!Array.isArray(v)){
       for(const k of Object.keys(v))scan(v[k],p+"."+keyLabel(k),depth+1);
       return;
     }
     if(v.length===3){
       const names=v.map(x=>typeof x==="string"?x:fields.map(k=>x&&x[k]).find(n=>typeof n==="string"&&n.trim())||"");
       if(names.includes("热榜")&&names.includes("推荐")){
         const rows=names.map((n,i)=>{
           if(known.has(n))return n;
           const x=v[i]||{};
           if(typeof x!=="object")return "其他";
           const video=Object.values(x).some(a=>typeof a==="string"&&/video|视频/i.test(a));
           return (video?"含视频标识":"未知")+"["+Object.keys(x).map(keyLabel).slice(0,10).join(",")+"]";
         });
         notes.push(p.slice(-60)+" "+rows.join("/"));
         if(!used)names.forEach((n,i)=>{
           if(n!=="热榜"&&n!=="推荐")return;
           if(typeof v[i]==="string")v[i]=n+"测";
           else for(const k of fields)if(v[i][k]===n)v[i][k]=n+"测";
           count++;
         });
         return;
       }
     }
     for(const x of v)scan(x,p+"[]",depth+1);
   }
   scan(root,"$",0);
   const msg=(notes.slice(0,2).join("\n")||"未找到目标三项")+"\n"+(count?"本次标记 "+count+" 项":used?"已测试，本次原样放行":"未修改");
   if(!count){report(msg);return $done({});}
   const body=JSON.stringify(root).replace(/"__hp32Num_(\d+)"/g,(_,i)=>numbers[i]);
   JSON.parse(body);save("used","yes");report(msg);return $done({body});
 }catch(_){report("解析失败，原样放行");return $done({});}
})();