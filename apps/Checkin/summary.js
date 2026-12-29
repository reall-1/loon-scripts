(function summary(names) {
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
  })({"qd":"起点读书","tuhu":"途虎养车","qqmusic":"QQ 音乐","mobile":"中国移动","mishop":"小米商城","smzdm":"什么值得买","heybox":"小黑盒","newmixc":"一点万象","pinduoduo":"拼多多","agentrouter":"AgentRouter","wanda":"万达电影","wps":"WPS"});
