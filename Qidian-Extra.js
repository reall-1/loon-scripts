// Qidian extra. Log field names only.
(function(){
 let result={}
 try {
  const path=$request.url.split('?')[0].split('/').pop(), mine=/getaccountpage/i.test(path)
  const obj=JSON.parse($response.body), hits=new Set(), seen=new Set()
  function walk(x,depth){
   if(!x||typeof x!=='object'||depth>8)return
   for(const k of Object.keys(x)){
    const v=x[k]
    if(!v||typeof v!=='object')continue
    if(/^[a-zA-Z_]{2,40}$/.test(k)&&(depth<2||/adv|banner|float|hover|icon|recommend|activity/i.test(k)))seen.add(k)
    const floating=/^(?:activityIcon|float(?:ing)?(?:Ad|Adv|Icon|Banner|Ball|Window)|hover(?:Ad|Adv|Icon)|suspendIcon)(?:List)?$/i.test(k)
    const cards=mine&&/^(?:bookRecommend|recommendBook|bookRec|adBanner|advBanner|bannerAd|bookBanner|recommendBanner|banner|adv)(?:List|Items|s)?$/i.test(k)
    const promo=item=>item&&typeof item==='object'&&Object.values(item).some(t=>typeof t==='string'&&/^(好礼上新|热门好书|猜你喜欢)$/.test(t))
    if((floating||cards)&&depth<3&&!/福利中心|签到|领章节卡|激励视频/.test(JSON.stringify(v))){
     x[k]=Array.isArray(v)?[]: /^activityIcon$/i.test(k)?{Type:0,StartTime:0,EndTime:0}:null
     hits.add(k)
    }else if(Array.isArray(v)){
     const kept=v.filter(i=>!(promo(i)&&(mine||Object.values(i).includes('好礼上新'))))
     if(kept.length!==v.length){x[k]=kept;hits.add('promo')}
     kept.forEach(i=>walk(i,depth+1))
    }else walk(v,depth+1)
   }
  }
  walk(obj.Data||obj.data,0)
  if(hits.size)result.body=JSON.stringify(obj)
  console.log('[QD+] '+path+' removed='+([...hits].join(',')||'-')+' keys='+[...seen].slice(0,50).join(','))
 }catch(e){console.log('[QD+] skipped')}
 $done(result)
})();