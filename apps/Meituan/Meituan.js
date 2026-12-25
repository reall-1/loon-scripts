// Meituan 1.1.1 — local counts only
(function(){
 const nav=/\/aggroup\/indexTab/i.test($request.url.split('?')[0]);
 let n=0, other=0, result={};
 const labels=['tabName','tabTitle','tabText','title','name','displayName','text','pageName','moduleName','sectionTitle','tabId','tabCode'];
 function matches(o,re){return o&&typeof o==='object'&&labels.some(k=>typeof o[k]==='string'&&re.test(o[k].trim()))}
 function walk(o,depth){
  if(!o||typeof o!=='object'||depth>14)return;
  for(const k of Object.keys(o)){
   let v=o[k];
   if(nav && k==='duoSpecialTabArea' && Array.isArray(v)){
    o[k]=v.filter(t=>!t||t.tabName!=='xiaotuan');
    n+=v.length-o[k].length;
    continue
   }
   if(!nav && /history|result|suggest|query|keyword/i.test(k))continue;
   if(nav && Array.isArray(v)&&/^(tabArea|tabs|tabList|bottomTabs|bottomTabList|sideTabs|floatTabArea|floatingTabs)$/i.test(k)){
    let a=0,b=0;
    let kept=v.filter(t=>{
     if(matches(t,/^(首页|我的|购物车|消息|homepage|mine|cart|message)$/i))return true;
     if(matches(t,/^(小团|问小团|AI小团|小团AI|(?:ai[_-]?)?xiao[_-]?tuan(?:[_-]?(?:ai|tab|assistant))?)$/i)){a++;return false}
     if(matches(t,/^(video|视频)$/i)){b++;return false}
     return true
    });
    if(kept.length||/float/i.test(k)){o[k]=kept;n+=a;other+=b}
    continue
   }
   if(!nav){
    if(/^(guessYouSearch|guessSearch|guessYouWantToSearch|guessYouSearchList|guessSearchList|guessSearchFeed)$/i.test(k)&&v&&typeof v==='object'){
     if(Array.isArray(v))o[k]=[];else delete o[k];n++;continue
    }
    if(Array.isArray(v)){
     if(/^(defaultWordItems|HotWordInfos|bubbleTexts)$/i.test(k)){other+=v.length;o[k]=[];continue}
     o[k]=v.filter(t=>{
      if(t&&/history/i.test(t.pageName||t.type||''))return true;
      if(matches(t,/^(猜你想搜|guessYouSearch|guessSearch|EntranceHotwordsV2GuessSearch)$/i)){n++;return false}
      if(matches(t,/^EntranceHotwordsV2(Hotwords|ContentCard)$/)){other++;return false}
      const size=t&&Array.isArray(t.hotwordSegments)&&t.hotwordSegments.length;
      walk(t,depth+1);
      return !(size&&!t.hotwordSegments.length)
     });continue
    }
    if(!/^(data|response|searchIntroduceResponse)$/i.test(k)&&matches(v,/^猜你想搜$/)){delete o[k];n++;continue}
   }
   walk(v,depth+1)
  }
 }
 try{
  const obj=JSON.parse($response.body);
  walk(obj,0);
  if(n||other)result.body=JSON.stringify(obj);
  console.log('[MT111] '+(nav?'小团':'猜你想搜')+'='+n+' 其他='+other)
 }catch(e){console.log('[MT111] 无法处理，已放行')}
 $done(result)
})();