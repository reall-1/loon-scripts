// Hupu init only. Local counters and label summaries. No remote logging.
(function(){
 const key="hp34-init-", mode=typeof $argument==="string"?$argument:"";
 const read=k=>{try{return $persistentStore.read(key+k)||""}catch(_){return ""}};
 const save=(k,v)=>{try{$persistentStore.write(String(v),key+k)}catch(_){}};
 const stamp=()=>new Date().toLocaleTimeString();
 function show(msg){
   console.log("虎扑频道 3.4 "+msg);
   try{$notification.post("虎扑频道 3.4","本机自检",msg)}catch(_){console.log("通知发送失败")}
 }
 if(mode==="check"||typeof $request==="undefined"){
   const t=String(Date.now());save("test",t);
   show((read("test")===t?"":"存储不可用\n")+ "虎扑 API "+(read("api")||"未记录")+"\n初始化路径 "+(read("path")||"未命中")+"\n最近请求 "+(read("req")||"未记录")+"\n最近响应 "+(read("res")||"未记录")+"\n"+(read("summary")||"尚无处理结果"));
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
   save("req",stamp());console.log("虎扑频道 3.4 收到初始化请求");return $done({});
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
   const ban=new Set(["视频","短视频","推荐","综合"]);
   function label(x){
     if(typeof x==="string")return x.trim();
     if(!x||typeof x!=="object")return "";
     for(const k of ["name","title","tabName","channelName","displayName","label","text","tabTitle"]){
       if(typeof x[k]==="string" && x[k].trim())return x[k].trim();
     }
     return "";
   }
   function id(x){
     if(!x||typeof x!=="object")return;
     for(const k of ["channelId","channel_id","tabId","tab_id","id"]){
       if(typeof x[k]==="string"||typeof x[k]==="number")return x[k];
     }
   }
   const lists=[],objects=[],notes=[],removed=new Set();
   function scan(x,path,depth){
     if(!x||typeof x!=="object"||depth>22)return;
     if(Array.isArray(x)){
       lists.push([x,path]);
       for(const v of x)scan(v,path+"[]",depth+1);
     }else{
       objects.push(x);
       for(const k of Object.keys(x))scan(x[k],path+"."+(/^[a-zA-Z_]{1,36}$/.test(k)?k:"*"),depth+1);
     }
   }
   scan(root,"$",0);
   let related=0,changed=false;
   for(const [arr,path] of lists){
     const names=arr.map(label);
     if(!names.includes("热榜"))continue;
     const hot=arr[names.indexOf("热榜")], hid=id(hot), ids=new Set();
     const drop=arr.map((x,i)=>{
       let n=names[i];
       if(!n && x && ["channelKey","tabKey","channelType","tabType","key"].some(k=>/^(video|video_tab)$/i.test(x[k])))n="视频";
       if(!ban.has(n))return false;
       removed.add(n);
       if(id(x)!=null)ids.add(String(id(x)));
       return true;
     });
     notes.push(path.slice(-55)+"("+arr.length+")");
     if(!drop.some(Boolean))continue;
     if(hid!=null && !ids.has(String(hid)) && ids.size){
       for(const obj of objects.filter(o=>Object.values(o).includes(arr)))for(const key of Object.keys(obj)){
         const v=obj[key];
         if(/^(default|selected|current)_?(channel|tab)_?id$/i.test(key)&&
            ["string","number"].includes(typeof v)&&ids.has(String(v))&&typeof v===typeof hid){
           obj[key]=hid;related++;
         }
         if(/^(?:(?:home|fixed|selected|default|my)_?)?(channel|tab)_?(ids|order|id_list|idList)$/i.test(key)&&
            Array.isArray(v)&&v.every(a=>["string","number"].includes(typeof a))&&v.some(a=>String(a)===String(hid))){
           const keep=v.filter(a=>!ids.has(String(a)));
           if(keep.length<v.length){obj[key]=keep;related++;}
         }
       }
     }
     for(let i=drop.length-1;i>=0;i--)if(drop[i])arr.splice(i,1);
     changed=true;
   }
   const msg="内容含 "+(["热榜","推荐","视频","综合"].filter(n=>raw.includes('"'+n+'"')).join("/")||"无明文栏目")+"\n"+(notes.slice(0,2).join(" ")||"未发现热榜数组")+"\n响应内移除 "+([...removed].join("/")||"无")+"，关联调整 "+related;
   if(!changed){report(msg);return $done({});}
   const body=JSON.stringify(root).replace(/"__hp32Num_(\d+)"/g,(_,i)=>numbers[i]);
   JSON.parse(body);report(msg);return $done({body});
 }catch(_){report("解析失败，保留原响应");return $done({});}
})();