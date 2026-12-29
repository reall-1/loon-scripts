import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

async function build(src) {
  const base = 'https://raw.githubusercontent.com/reall-1/loon-scripts/main/apps/Checkin/'
  const [mobile,wps,sm,qd,cookies,check] = src.slice(0,6).map(x=>x.replace(/\r/g,'').split('\n'))
  const names = {qd:'起点读书',tuhu:'途虎养车',qqmusic:'QQ 音乐',mobile:'中国移动',mishop:'小米商城',smzdm:'什么值得买',heybox:'小黑盒',newmixc:'一点万象',pinduoduo:'拼多多',agentrouter:'AgentRouter',wanda:'万达电影',wps:'WPS'}
  const ids = Object.keys(names)
  const paper = ids.filter(x=>!['mobile','smzdm','qd'].includes(x))
  const assert = (x,msg)=>{if(!x)throw Error(msg)}
  const one = (lines,pattern)=>{const hits=lines.filter(l=>pattern.test(l));assert(hits.length===1,String(pattern));return hits[0]}
  const toggle = (id,on=true)=>id+' = switch,'+on+',tag=【'+names[id]+'】签到'
  const header = (title,desc)=>['#!name='+title,'#!author=reall-1','#!desc='+desc,
    '# MaYIHEI https://github.com/MaYIHEI/paperclip',
    '# Yuheng0101 https://github.com/Yuheng0101/X/tree/main/Tasks/QDReader',
    '# ZenMoFiShi https://github.com/ZenMoFiShi/Qx · Cat-zaizai https://github.com/Cat-zaizai/ZaiZaiCat-Checkin',
    '# reall-1 https://github.com/reall-1/loon-scripts','', '[Argument]']
  const args=header('每日签到合集','v2.0 强制静默签到，每天一条汇总通知，保留原签到明细。启用前停用同名独立任务。')
  args.splice(1,0,one(check,/^#!icon=https:\/\//))
  args.push(one(check,/^summary_cron\s*=/))
  for(const id of paper) args.push(one(check,new RegExp('^'+id+'\\s*=')))
  const option=(l,id)=>l.replace('tag=','tag=【'+names[id]+'】')
  args.push(toggle('mobile'),option(one(mobile,/^schedule\s*=/),'mobile'),toggle('qd'))
  for(const l of qd.filter(l=>/^(CRONEXP|TIMEOUT|QDREADER_\w+)=/.test(l))) args.push(option(l,'qd'))
  args.push(toggle('smzdm',false),option(one(sm,/^CRONEXP=/),'smzdm').replace(/^CRONEXP/,'SM_CRONEXP'))
  const selected=(l,id)=>l.includes('/main/app/'+id+'/')||l.includes('/main/miniprogram/'+id+'/')
  const cron=[]
  for(const id of paper.filter(x=>x!=='wps')){
    const rules=check.filter(l=>l.startsWith('cron ')&&selected(l,id))
    assert(rules.length===(id==='qqmusic'?3:1)&&rules.every(l=>l.includes('$'+'{merge}')&&l.includes('enable=$'+'{'+id+'}')),id)
    cron.push(...rules)
  }
  const addMerge=l=>l.replace('") with','", {$'+'{merge}}) with')
  cron.push(addMerge(one(wps,/^cron /))+', enable=$'+'{wps}')
  cron.push(addMerge(one(mobile,/^cron /).replace(/https:[^"]+/,base+'mobile.js'))+', enable=$'+'{mobile}')
  cron.push(one(qd,/^cron /).replace(/script-path=[^,]+/,'script-path='+base+'qd.js').replace('argument=[','enable={qd}, argument=[').replace(/\]$/,',{merge}]'))
  cron.push(one(sm,/^cron /).replace('{CRONEXP}','{SM_CRONEXP}').replace(/script-path=[^,]+/,'script-path='+base+'smzdm.js')+', enable={smzdm}, argument=[{merge}]')
  cron.push('cron $'+'{summary_cron} then script("'+base+'summary.js", {'+ids.map(id=>'$'+'{'+id+'}').join(', ')+'}) with tag="每日签到合集", timeout=15')
  const ca=header('每日 Cookie 合集','按需开启登录信息获取，完成后可停用本插件。无定时任务。').filter(l=>l!=='[Argument]')
  ca.splice(1,0,one(cookies,/^#!icon=https:\/\//))
  const rules=[],hosts=new Set()
  for(const id of paper.filter(x=>x!=='agentrouter')){
    const lines=cookies.filter(l=>/^(request|response) /.test(l)&&selected(l,id))
    assert(lines.length>0,id+' cookie')
    for(const line of lines){
      const host=line.split('://').length && line.replaceAll('\\','').match(/https?\??:\/\/([\w.-]+)\//)
      assert(host&&host[1].includes('.')&&!line.includes('enable='),id+' host')
      hosts.add(host[1])
      rules.push(line)
    }
  }
  rules.push(...mobile.filter(l=>/^(request|response) /.test(l)).map(l=>l.replace('with enable=${capture}, ', 'with ')),
    one(qd,/^http-response /).split(', enable=')[0],
    one(sm,/^http-request /).split(', enable=')[0])
  for(const lines of [mobile,sm,qd])for(const h of one(lines,/^hostname\s*=/).split('=')[1].split(','))hosts.add(h.trim())
  const format=(a,b)=>[...a,'','[Script]',...b,''].join('\n').replace(/\?v=[0-9a-f]+(?=[",])/g,'')
  const tasks={}
  const quiet=cron.map(line=>{
    const id=paper.find(k=>line.includes('enable=$'+'{'+k+'}'))
    if(id){
      const url=line.match(/script\("([^"]+)"/)[1]
      if(tasks[id] && tasks[id]!==url)throw Error('unexpected script '+id)
      tasks[id]=url
      line=line.replace(url,base+id+'.js')
    }
    return line.replace(', {$'+'{merge}}','').replace(',{merge}]',']').replace(', argument=[{merge}]','')
      .replace(base,base.replace('/main/', '/refs/heads/main/'))
  })
  const plugin=format(args,quiet),cookie=format(ca,rules)+'\n[MITM]\nhostname = '+[...hosts].join(', ')+'\n'
  assert(!/report|1\.1\.1\.1|\[MITM\]|^http-|^request |^response /m.test(plugin)&&!/^cron /m.test(cookie),'mixed rules')
  assert(!/\[Argument\]|enable=|argument=|DEBUG|switch,|^cron /im.test(cookie),'unexpected Cookie options')
  for(const x of [plugin,cookie]){
    const declared=x.split('[Script]')[0].split('\n').map(l=>l.match(/^(\w+)\s*=/)?.[1]).filter(Boolean)
    assert(declared.length===new Set(declared).size,'duplicate option')
    for(const k of declared)assert(x.split('[Script]')[1].includes('{'+k+'}'),'unused '+k)
  }
  function capture(key) {
    const notices=[]
    function post(title,subtitle,body){
      const text=[title,subtitle,body].filter(Boolean).join('\n')
      if(!text)return
      notices.push(text)
      try{
        if($persistentStore.write(JSON.stringify({t:Date.now(),text:notices.join('\n\n')}),'daily_'+key+'_notice')!==false)return
      }catch(_){}
      console.log('签到汇总保存失败 '+key)
    }
    try{$notification.post=post}catch(_){}
    try{if(typeof $notify==='function')$notify=post}catch(_){}
    return post
  }
  function summary(names) {
    const get=k=>{try{return JSON.parse($persistentStore.read(k)||'null')}catch(_){return null}}
    const lines=[],now=new Date()
    const day=t=>new Date(t).toDateString()
    for(const [key,label] of Object.entries(names)){
      if(!/^(true|1)$/i.test(String($argument[key])))continue
      const local=['qd','mobile','smzdm'].includes(key)
      const notice=local?get('daily_'+key+'_notice'):null
      const state=get(key+'_status')
      let detail=get(key+'_detail')
      const fresh=notice?.text?.trim()&&notice.t>=Math.max(state?.t||0,detail?.t||0)?notice:null
      if(state&&detail&&detail.prev&&detail.r>state.t)detail=detail.prev
      if(state&&detail&&Math.abs(state.t-detail.t)>600000)detail=null
      if(fresh)detail=fresh
      const time=detail?.t||state?.t
      const stamp=time&&day(time)!==day(now)?'（'+new Date(time).toLocaleDateString()+'）':''
      const body=detail?.text||[state?.msg,state?.asset].filter(Boolean).join('\n')||(state?.s==='none'?'未配置账号':'暂无记录')
      lines.push((body.startsWith(label)&&!stamp?'':label+stamp+'\n')+body)
    }
    const text=lines.join('\n\n')||'没有已开启的签到任务'
    console.log('每日签到合集\n'+text)
    $notification.post('每日签到合集',lines.length+' 项签到结果',text)
    $done()
  }
  const wrap=(id,author,source)=>'// '+author+' · reall-1 静默定时任务\n;(function($notification,$notify,$argument){\n'+source+'\n}).call(this, ...((post)=>[{post},post,'+(paper.includes(id)?'{merge:true}':'typeof $argument==="undefined"?undefined:$argument')+'])(('+capture.toString()+')("'+id+'")));\n'
  const bundled={}
  for(const id of paper){
    const url=tasks[id]
    assert(url && (id==='wps'||url.startsWith('https://raw.githubusercontent.com/MaYIHEI/paperclip/')),id)
    const js=id==='wps'?read('apps/WPS/wps.js'):await upstream(url.slice('https://raw.githubusercontent.com/'.length))
    bundled[id+'.js']=wrap(id,url,js)
  }
  assert(src[7].includes('cmccNotify')&&src[6].includes('$notification.post')&&src[8].length>10000&&src[8].toLowerCase().includes('qdreader'),'source')
  return {...bundled,'Checkin.plugin':plugin,'Cookie.plugin':cookie,'summary.js':'('+summary.toString()+')('+JSON.stringify(names)+');\n','mobile.js':wrap('mobile','ZenMoFiShi / reall-1',src[7]),'smzdm.js':wrap('smzdm','Cat-zaizai / reall-1',src[6]),'qd.js':wrap('qd','Yuheng0101',src[8])}
}

function test(files) {
  const store={}, posted=[]
  const db={write(v,k){store[k]=v;return true},read(k){return store[k]}}
  if(Object.keys(files).length!==15||files['Checkin.plugin'].includes('{merge}'))throw Error('merge switch remains')
  for(const file of Object.keys(files).filter(f=>f.endsWith('.js')&&f!=='summary.js')){
    const key=file.slice(0,-3)
    const js=files[file]
    const probe=js.slice(0,js.indexOf('\n',js.indexOf(';(function'))+1)+'$notification.post("'+key+'","签到成功","奖励 10");$notify("额外奖励","积分 5");'+js.slice(js.lastIndexOf('\n}).call(this'))
    const api=Object.freeze({post(){throw Error('unexpected popup')}})
    for(const target of [db,{write(){return false}}])Function('$notification','$persistentStore',probe)(api,target)
  }
  delete store.daily_wps_notice
  store.wps_detail=JSON.stringify({t:Date.now(),text:'WPS 福利明细'})
  Function('$argument','$notification','$persistentStore','$done',files['summary.js'])({qd:true,mobile:true,wps:true,smzdm:false},{post(...args){posted.push(args)}},db,()=>{})
  if(posted.length!==1||posted[0].length!==3||!['qd','mobile','WPS 福利明细','奖励 10','积分 5'].every(x=>posted[0][2].includes(x))||posted[0][2].includes('smzdm'))throw Error('summary test failed')
}

async function upstream(path) {
  const url='https://raw.githubusercontent.com/'+path
  for(let i=0;i<3;i++){
    try {
      const res=await fetch(url,{signal:AbortSignal.timeout(35000)})
      if(!res.ok)throw Error(String(res.status))
      const data=await res.text()
      if(!data||data.length>2500000||/^\s*</.test(data))throw Error('invalid source')
      return data
    }catch(e){if(i===2)throw e}
  }
}
if (process.argv.includes('--wps-only')) {
  const wpsScript = adaptWps(await upstream('MaYIHEI/paperclip/main/app/wps/wps.js'))
  execFileSync(process.execPath,['--check','-'],{input:wpsScript})
  writeFileSync('apps/WPS/wps.js',wpsScript)
  process.exit(0)
}
const read=p=>readFileSync(p,'utf8')
const paper='MaYIHEI/paperclip/main/loon/'
const qd='Yuheng0101/X/main/Tasks/QDReader/'
const src=await Promise.all([
  read('apps/CMCC/cmcc-sign-config.plugin'),read('apps/WPS/WPS-Sign.plugin'),
  read('apps/SMZDM/smzdm_loon.plugin'),upstream(qd+'profiles/qdreader.loon.plugin'),
  upstream(paper+'paperclip-cookie/paperclip-cookie.lpx'),
  upstream(paper+'paperclip-checkin/paperclip-checkin.lpx'),
  read('apps/SMZDM/smzdm_loon.js'),read('apps/CMCC/cmcc_sign.js'),upstream(qd+'qdreader.js')
])
const files=await build(src)
test(files)
for(const [name,body] of Object.entries(files)){
  if(name.endsWith('.js'))execFileSync(process.execPath,['--check','-'],{input:body})
  writeFileSync('apps/Checkin/'+name,body)
}

// MaYIHEI/paperclip WPS: preserve the decimal user ID without rounding.
function adaptWps(source) {
  const start = '// ============ 任务:每日签到'
  const end = '// ============ 任务:福利中心通用'
  const i = source.indexOf(start), j = source.indexOf(end)
  if (i < 0 || j <= i) throw Error('WPS daily task changed')
  let daily = source.slice(i,j)
  const original = "        const plain = JSON.stringify({ user_id: Number(uid), platform: 32 }); // user_id 必须是数字(列表里存的是字符串);32 = iPhone(平台位码,公开常量)"
  const patch = "        // Keep account keys as strings. Emit the exact decimal ID as a JSON number only here.\n        if (!/^[1-9][0-9]*$/.test(String(uid))) throw new Error(\"签到用户 ID 格式异常\");\n        const plain = `{\"user_id\":${uid},\"platform\":32}`; // 32 = iPhone(平台位码,公开常量)"
  const anchor = "            if (st.e !== \"✅\") debug(`${tag} 响应: ${r.body.slice(0, 300)}`);"
  const log = "            if (st.e !== \"✅\" && j && /cannot unmarshal/.test(j.ext_msg || j.msg)) $.log(`[WPS] 每日签到: ${String(j.ext_msg || j.msg).slice(0, 240)}`);"
  if (daily.split(original).length !== 2 || daily.split(anchor).length !== 2)
    throw Error('WPS daily ID patch needs review')
  daily = daily.replace(original,()=>patch).replace(anchor,()=>log+'\n'+anchor)
  const result = source.slice(0,i)+daily+source.slice(j)
  for (const mark of [patch, 'await claimBig(fc)', 'big_prize_status === 1', 'act("receive"', 'todayRec.has_big_prize', 'sign_series_id', 'wps_status', 'wps_detail', '$.merge']) {
    if (!result.includes(mark)) throw Error('WPS compatibility check failed: '+mark)
  }
  return result
}

