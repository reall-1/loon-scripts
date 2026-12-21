// Loon: personal menu only. No identifiers or response data in logs.
(function(){
  const blocked = new Set("虎扑红单会员 虎扑会员 游戏中心 福利中心 足球决 篮球世界 足球经理 NBA梦之队 专家预测 变现任务 邀请好友".split(" "));
  const fields = /^(?:title|name|label|text|displayName|showName|mainTitle|appName|itemName|menuName|bizName|moduleName|buttonText|entryName|cardTitle|appTitle|menuTitle|moduleTitle)$/i;
  let count=0,hits=0;
  const path=$request.url.split("?")[0];
  const group=/\/user\/(?:v\d+\/)?more(?:\/|$)/i.test(path)?"more":/\/(?:mine|my|personal|profile|usercenter)\//i.test(path)?"个人页":"其他菜单";
  function report(msg){
    try{
      const key="hp14_"+(count?"clean":hits?"hit":msg==="已启动"?"start":"empty");
      const line=group+" · "+msg;
      console.log("虎扑我的 v1.4 "+line);
      if(!$persistentStore.read(key)){
        $persistentStore.write("1",key);
        $notification.post("虎扑我的 v1.4",group,msg);
      }
    }catch(_){}
  }
  report("已启动");
  function promo(x){
    if(!x || typeof x!=="object" || Array.isArray(x)) return false;
    return Object.keys(x).some(k=>typeof x[k]==="string" &&
      !/^(?:userName|nickName|author|content|comment|bio)$/i.test(k) &&
      blocked.has(x[k].replace(/\s/g,"")) &&
      (fields.test(k.replace(/_/g,"")) || /(?:name|title|label|text|caption)$/i.test(k)));
  }
  function walk(x,d){
    if(!x || typeof x!=="object" || d>30) return x;
    if(Array.isArray(x)) return x.filter(v=>{
      if(!promo(v) && !(group==="more" && v && (v.isAd===true || v.isAd===1 || v.is_ad===1))) return true;
      count++; return false;
    }).map(v=>walk(v,d+1));
    for(const k of Object.keys(x)){
      if(/^(?:ads|adList|ad_list|adBanners|promotionBanners)$/i.test(k) && Array.isArray(x[k])){
        count+=x[k].length; x[k]=[];
      } else if(/^(?:vip|member|membership|redVip|ad|promotion)(?:Card|Banner|Entry|Module)$/i.test(k.replace(/_/g,"")) && promo(x[k])){
        delete x[k]; count++;
      } else x[k]=walk(x[k],d+1);
    }
    return x;
  }
  try{
    const raw=$response.body;
    if(typeof raw!=="string" || raw.length>3000000) return $done({});
    // Preserve numeric lexemes including 64-bit IDs. Abort on placeholder collisions.
    const nums=[], tag="__hp13num_";
    if(raw.includes(tag)||/\\u005f/i.test(raw)) return $done({});
    const input=raw.replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,t=>{
      if(t[0]==='"'){ if(JSON.parse(t).includes(tag)) throw Error(); return t; }
      if(t.length<16) return t;
      nums.push(t); return '"'+tag+(nums.length-1)+'"';
    });
    const root=JSON.parse(input,(k,v)=>{
      if(typeof v==="string"&&blocked.has(v.replace(/\s/g,""))) hits++;
      return v;
    });
    if(!hits && group!=="more"){report("未找到目标名称");return $done({});}
    const data=walk(root,0);
    report("命中 "+hits+" 项，移除 "+count+" 项");
    if(!count) return $done({});
    const body=JSON.stringify(data).replace(/"__hp13num_(\d+)"/g,(_,i)=>nums[i]);
    return $done({body});
  }catch(e){report("解析失败");return $done({});}
})();