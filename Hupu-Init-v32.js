// Only bplapi/device/init. No external requests, no storage of response data.
(function(){
 const report=(msg)=>{
   try {
     console.log("虎扑频道 3.2 "+msg);
     const k="hp-init-32-summary";
     if($persistentStore.read(k)!==msg){
       $notification.post("虎扑频道 3.2","初始化配置（仅本机）",msg);
       $persistentStore.write(msg,k);
     }
   }catch(_){}
 };
 try{
   const raw=$response.body;
   if(typeof raw!=="string"||raw.length>4000000) return $done({});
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
       for(const obj of objects)for(const key of Object.keys(obj)){
         if(!Object.values(obj).includes(arr))continue;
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
   const msg=(notes.slice(0,2).join(" ")||"未发现热榜数组")+"\n响应内移除 "+([...removed].join("/")||"无")+"，关联调整 "+related;
   if(!changed){report(msg);return $done({});}
   const body=JSON.stringify(root).replace(/"__hp32Num_(\d+)"/g,(_,i)=>numbers[i]);
   JSON.parse(body);report(msg);return $done({body});
 }catch(_){report("解析失败，保留原响应");return $done({});}
})();