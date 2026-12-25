import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {createHash} from 'node:crypto';

const js='apps/CMCC/cmcc_sign.js', plugin='apps/CMCC/cmcc-sign-config.plugin';
const read=p=>fs.readFileSync(p,'utf8');
const raw=read(process.argv[2]).replace(/\r\n/g,'\n');
const prev=read(js), config=read(plugin);
const version=raw.match(/^@Version[：:]\s*(\d+\.\d+\.\d+)\s*$/m)?.[1];
assert(version && raw.length<250000,'Unexpected upstream format');
const old=prev.match(/cmcc_sign\.js\?v=([\d.]+)/)?.[1];
assert(old && version.localeCompare(old,'en',{numeric:true})>=0,'Version rollback');
const header=raw.slice(0,raw.indexOf('*/')+2);
const rules=header.split('\n').filter(l=>l.startsWith('^')).map(l=>{
  const [,pattern,type,phase]=l.match(/^(\S+) url script-(request|response)-(body|header) /);
  return [pattern,type,phase==='body'];
});
const active=[...config.matchAll(/^(request|response) if .*? ~= \/(.+)\/ then .*enable=\$\{capture\}.*requires_body=(true|false)/gm)].map(([,type,pattern,b])=>[pattern,type,b==='true']);
assert.equal(active.length,6);
assert.deepEqual(rules,active,'Rewrite rules changed');
assert(config.includes('cron '+ '$'+'{schedule} then script('));
let body=raw.slice(header.length).trim();
assert(body.startsWith('function cmHex(') && body.includes('const CMCC_STORE = "cmcc_sign_qx_v1"') && body.includes('cmccTask().catch('));
assert(!/\b(eval|Function|require|import|WebSocket|new\s+XMLHttpRequest)\b/.test(body),'Review new APIs');
for(const [,host] of body.matchAll(/https?:\/\/([\w.-]+)/gi)) assert(['wx.10086.cn','client.app.coc.10086.cn'].includes(host),'Unexpected host');
for(const [qx,loon] of Object.entries({'$task.fetch(':'cmFetch(','$prefs.valueForKey(':'$persistentStore.read(','$prefs.setValueForKey(':'$persistentStore.write(','$notify(':'$notification.post('})){
  assert(body.includes(qx),'Missing '+qx);
  body=body.replaceAll(qx,loon);
}
for(const api of body.match(/\$[a-zA-Z_]\w*/g)||[]) assert(['$request','$response','$done','$persistentStore','$notification'].includes(api),'Unknown API '+api);
const adapter=prev.slice(prev.indexOf('function cmFetch('),prev.indexOf('function cmHex('));
assert(adapter.startsWith('function cmFetch(') && adapter.includes('$httpClient'));
const candidate='// Loon port of https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v='+version+'\n// @Author TG@ZenMoFiShi\n'+adapter+body+'\n';
// Compile only. Never execute downloaded JavaScript in the runner.
new Script(candidate);
const id=createHash('sha256').update(candidate).digest('hex').slice(0,12);
let count=0;
let updated=config.replace(/\/cmcc_sign\.js(?:\?v=[\w.-]+)?"/g,()=>{count++;return '/cmcc_sign.js?v='+id+'"';})
.replace(/^#!desc = (?:\[QX [\d.]+\] )?/m,'#!desc = [QX '+version+'] ');
assert.equal(count,7);
const release=config.match(/^#!version = (\d+\.\d+)\.(\d+)$/m);
assert(release && config.includes('#!name = 中国移动签到 v'+release[1]+'.'+release[2]+'\n'),'Inconsistent plugin version');
if (candidate!==prev || updated!==config) {
  const next=release[1]+'.'+(Number(release[2])+1);
  updated=updated.replace(/^#!name = .*$/m,'#!name = 中国移动签到 v'+next)
                 .replace(/^#!version = .*$/m,'#!version = '+next);
}
fs.writeFileSync(js,candidate);
fs.writeFileSync(plugin,updated);
console.log('CMCC '+version+' '+id,prev===candidate && updated===config?'unchanged':'updated');
