// Loon: personal menu only. No identifiers or response data in logs.
(function(){
  const blocked = new Set("虎扑红单会员 虎扑会员 游戏中心 福利中心 足球决 篮球世界 足球经理 NBA梦之队 专家预测 变现任务 邀请好友".split(" "));
  const fields = /^(?:title|name|label|text|displayName|showName|mainTitle|appName|itemName|menuName|bizName|moduleName|buttonText|entryName|cardTitle|appTitle|menuTitle|moduleTitle)$/i;
  let count=0;
  function promo(x){
    if(!x || typeof x!=="object" || Array.isArray(x)) return false;
    if(x.isAd===true || x.isAd===1 || x.is_ad===1) return true;
    return Object.keys(x).some(k=>fields.test(k.replace(/_/g,"")) &&
      typeof x[k]==="string" && blocked.has(x[k].replace(/\s/g,"")));
  }
  function walk(x,d){
    if(!x || typeof x!=="object" || d>30) return x;
    if(Array.isArray(x)) return x.filter(v=>{
      if(!promo(v)) return true;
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
    const data=walk(JSON.parse(input),0);
    console.log("虎扑我的 v1.3 移除数 "+count);
    if(!count) return $done({});
    const body=JSON.stringify(data).replace(/"__hp13num_(\d+)"/g,(_,i)=>nums[i]);
    return $done({body});
  }catch(e){console.log("虎扑我的 v1.3 解析失败");return $done({});}
})();