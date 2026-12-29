import preview from './fallback.webp'
import {makeScene} from './scene'
import {icon} from './icons'
import {staff,boss,byId,logo,avatar,seed,floornames} from './data'
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const esc=s=>String(s??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]))
const btn=(a,t,c='',tip='')=>`<button type="button" data-a="${esc(a)}" class="${c}" ${tip?'aria-label="'+esc(tip)+'" title="'+esc(tip)+'"':''}>${t}</button>`
import * as cloud from './cloud.js'
import {displayName,alternatives} from './models.js'
import {askDevice} from './device.js'
import defaults from '../docs/company.json'
const key='kaikai:pages:personal:1',modelKey=key+':models'
let org=defaults,overrides={},configOK=false
try{
 const r=await fetch('./company.json?v=3',{cache:'no-cache',signal:AbortSignal.timeout(6500)})
 const obj=await r.json()
 if(staff.every(p=>cloud.validId(obj.roles[p.id].model))){org=obj;configOK=true}
}catch{}
try{
 const saved=JSON.parse(localStorage.getItem(modelKey))
 for(const {id} of staff)if(cloud.validId(saved?.[id])&&saved[id]!==org.roles[id].model)overrides[id]=saved[id]
}catch{}
const safeTitle=s=>typeof s==='string'&&/^[\w\s·\u4e00-\u9fff]{1,16}$/.test(s)
const name=safeTitle(org.name)?org.name:defaults.name
const subtitle=safeTitle(org.subtitle)?org.subtitle:defaults.subtitle
document.title=name+' · '+subtitle
for(const p of staff)if(safeTitle(org.roles[p.id].title))p.role=org.roles[p.id].title
const pickModel=id=>cloud.validId(overrides[id])?overrides[id]:org.roles[id].model
const modelSummary=id=>displayName(pickModel(id))+(id==='workbuddy'?' · 代岗':'')+(pickModel(id).startsWith('openrouter:')?' · OpenRouter':'')
let connecting=false,sessionReady=false
function connected(){return sessionReady&&cloud.signedIn()}

let tasks=seed(),demo=true,storeOK=true
try{const saved=JSON.parse(localStorage.getItem(key));if(saved){tasks=saved.tasks;demo=saved.demo}}catch{storeOK=false}
const settings={skin:false,night:false,names:true,auto:false,expand:false}
let ui='home',floor=0,scene,drawer=null,stack=[],toastTimer
const states={active:'进行中',review:'待审批',done:'已完成'}
const date=t=>new Date(t).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
const ago=t=>{const min=Math.floor((Date.now()-t)/60000);return min<1?'刚刚':min<60?min+' 分钟前':min<1440?Math.floor(min/60)+' 小时前':date(t)}
const toast=msg=>{const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3000)}
const list=()=>tasks.filter(t=>!t.demo||demo).sort((a,b)=>b.updated-a.updated)
const logs=()=>list().flatMap(t=>t.reports.map(r=>({...r,tid:t.id}))).sort((a,b)=>b.time-a.time)
const task=id=>tasks.find(t=>t.id===id)
const blocked=t=>!!t?.depends&&!t.dependencyMet&&task(t.depends)?.state!=='done'
const dependsOn=t=>tasks.filter(a=>a.depends===t.id)
const substate=t=>t.running?t.running:blocked(t)?'等待前置审批':t.error?'待重试':t.reports.length+' 份汇报'
const stampTask=t=>blocked(t)?'<span class="chip review">已阻塞</span>':t.error?'<span class="chip error">待重试</span>':stamp(t.state)
function dependencyPicker(){
 const options=tasks.filter(t=>!t.demo)
 return options.length?'<label for="dependency">前置任务（可选）</label><select id="dependency" class="wide"><option value="">无依赖，可独立执行</option>'+options.map(t=>'<option value="'+t.id+'">'+states[t.state]+' · '+esc(t.title)+'</option>').join('')+'</select>':''
}
function save(){try{localStorage.setItem(key,JSON.stringify({tasks,demo}));storeOK=true}catch{storeOK=false;toast('本地存储不可用，请及时导出任务记录。')}dashboard()}
const stamp=(state)=>'<span class="chip '+state+'">'+states[state]+'</span>'
const empty=(txt,n='FileText')=>'<div class="empty">'+icon(n,30)+'<p>'+esc(txt)+'</p></div>'
function city(){
 let s=24421
 const rnd=()=>((s=s*16807%2147483647)/2147483647)
 let out=''
 for(let k=0;k<2;k++){
  for(let i=-80;i<1700;){
   let w=24+Math.floor(rnd()*64),h=35+Math.floor(rnd()*180),y=441+k*37-h,x=i
   if(i>170&&i<760)h*=.64
   out+='<g fill="'+(k?'#d1e6fa':'#ebf6ff')+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/><rect x="'+(x+7)+'" y="'+(y-7)+'" width="'+(w-14)+'" height="10"/>'
   if(rnd()>.67)out+='<rect x="'+(x+10)+'" y="'+(y-32)+'" width="2" height="33"/>'
   out+='<rect x="'+(x+5)+'" y="'+(y+7)+'" width="'+(w-11)+'" height="'+(h-10)+'" fill="url(#wnd)" opacity=".6"/></g>';i+=w+Math.floor(rnd()*18)
  }
 }
 return `<svg class="city" viewBox="0 0 1440 800" preserveAspectRatio="none"><defs><pattern id="wnd" width="10" height="12" patternUnits="userSpaceOnUse"><rect width="5" height="7" rx="1" fill="#bcd9f0"/></pattern><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" offset=".6"/><stop stop-color="#000" offset="1"/></linearGradient><mask id="fader"><rect x="-100" y="0" width="1800" height="482" fill="url(#fade)"/></mask></defs><g mask="url(#fader)">${out}</g><g fill="white" opacity=".68"><path d="M37 143q3-18 26-16q24-41 58-4q27-6 35 20zM803 97q3-11 16-11q10-28 38-18q10 5 13 14q19-1 28 15zM967 196q5-19 28-18q13-41 51-27q9 3 16 20q32-5 45 25z"/></g></svg>`
}
$('#app').innerHTML=`<header>
${btn('home',logo+name,'brand')}<i class="line"></i><span class="console">${subtitle}</span>
<div class="grow"></div><button id="connect" data-a="settings" class="topstat"></button><span class="topdate row">${icon('CalendarDays',16)}<span id="today"></span></span>
${btn('share','<svg class="ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/></svg><span>分享</span>','shareBtn','分享总部')}${btn('review',icon('Bell',21),'square notify','待我审批')}<i class="line"></i>
${btn('owner',avatar('boss',40)+'<span><b>我的工作区</b><small>'+icon('Crown',13,2.2)+'仅本设备</small></span>'+icon('ChevronDown',15),'profile')}</header>
<nav aria-label="集团导航"></nav><main id="workspace">${city()}<div class="gridlines"></div>
<div id="viewer"><div id="stage"><div class="loading"><div class="spinner"></div>正在搭建凯凯集团总部…</div></div>
<div id="tools"></div><div id="extras"></div><div id="dock" class="float"></div>
<div class="tip">${icon('MousePointer2',14)} 拖动旋转 · 滚轮缩放</div></div>
<aside id="dash"></aside><section id="mini"></section>
<button id="quick" class="primary" data-a="new">${icon('Plus',17)}下达任务</button></main>
<div id="overlay" hidden><section id="panel" role="dialog" aria-modal="true"></section></div><div id="toast" hidden role="status"></div>`
function navigation(){
 const pending=list().filter(t=>t.state=='review').length
 const a=[['home','Building2','总部总览'],['team','UsersRound','智能团队'],['tasks','ClipboardList','任务中心'],['reports','FileText','工作汇报'],['review','ClipboardCheck','待我审批'],['org','Network','组织架构'],['query','Search','查进度'],null,['settings','Sparkles','模型连接'],['help','CircleHelp','使用帮助']]
 $('nav').innerHTML=a.map(n=>n?btn(n[0],icon(n[1],23)+(n[0]=='review'&&pending?'<span class="badge">'+pending+'</span>':'')+n[2],'navitem '+n[0]+(ui==n[0]?' active':'')):'<div class="grow"></div>').join('')
 $('.notify').classList.toggle('badgebtn',pending>0)
 $('#today').textContent=new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'short'})
 $('#connect').innerHTML=icon('Sparkles',16)+(connected()?'Puter 已连接':'连接 AI')
 $('#connect').classList.toggle('connected',connected())
}
function feedrow(l,full=false){
 const p=byId(l.id)
 return btn('task:'+l.tid,avatar(p.id,full?42:38)+`<div class="grow"><div class="spread"><b>${p.name}</b><small>${ago(l.time)}</small></div>${full?'<div class="meta">'+esc(task(l.tid).title)+' · '+esc(l.source)+'</div>':''}<div class="feedtext">${esc(l.title)}</div></div>`,'feedrow')
}
function dashboard(){
 navigation()
 const all=list(),n=all.length,source=all.filter(t=>t.demo).length,colors=['#3377ff','#ffb43d','#20c39b'],cnt=Object.keys(states).map(s=>all.filter(t=>t.state==s).length)
 let st=0,gradient=cnt.map((num,i)=>{let left=st;st+=num*360/(n||1);return num?colors[i]+' '+(left+1)+'deg '+(st-1)+'deg,white '+(st-1)+'deg '+(st+1)+'deg':''}).filter(Boolean).join(',')
 const d=$('#dash'),scroll=$('.feedbody')?.scrollTop||0
 d.innerHTML=`<div class="card summary"><div class="spread"><h2 class="row">${icon('ChartPie',20,2.2)}任务概览</h2>${source?btn('owner',(source==n?'演示数据':'含演示数据')+icon('ChevronRight',13),'chip'):btn('tasks','全部任务'+icon('ChevronRight',14),'all')}</div>
 <div class="stats">${btn('tasks','<span><b>'+n+'</b><small>任务总数</small></span>','ring','查看所有任务')}
 <div class="statsList">${Object.keys(states).map((s,i)=>btn('tasks:'+s,'<span class="row"><i class="keydot" style="background:'+colors[i]+'"></i>'+states[s]+'</span><b>'+cnt[i]+'</b>')).join('')}</div></div>
 ${btn('new',icon('Plus',20,2.2)+'下达任务','primary assign')}</div>
 <div class="card feed"><div class="spread"><h2 class="row">${icon('MessageSquareText',20,2.2)}最新汇报</h2>${btn('reports','查看全部'+icon('ChevronRight',14),'all')}</div><div class="feedbody scroll">${logs().map(l=>feedrow(l)).join('')||empty('尚未收到汇报')}</div></div>`
 $('.ring').style.background=n?'conic-gradient('+gradient+')':'#e8f0fa'
 $('.feedbody').scrollTop=scroll
 const last=logs()[0]
 $('#mini').innerHTML='<div class="float miniNum">'+btn('tasks','<b>'+n+'</b>'+(source?'任务 · 含演示':'全部任务'))+Object.keys(states).map((s,i)=>btn('tasks:'+s,'<b style="color:'+colors[i]+'">'+cnt[i]+'</b>'+states[s])).join('')+'</div>'+(last?'<div class="float miniFeed">'+feedrow(last)+'</div>':'')
}
function toolbar(){
 const {skin,auto,night,names,expand}=settings
 $('#tools').innerHTML=btn('menu',icon('Layers3',18)+floornames[floor]+icon('ChevronDown',15),'floorSelect float')+`<div id="floors" class="float" hidden>${floornames.map((n,i)=>btn('floor:'+i,'<b>'+(i?i+'F':icon('Building2',18))+'</b>'+n,i==floor?'on':'')).reverse().join('')}</div>`+(floor?btn('floor:0',icon('ArrowLeft',15)+'返回全楼','floorSelect float'):'')
 $('#extras').innerHTML=btn('night',icon(night?'Sun':'Moon',19),'square float',night?'切换日间':'切换夜景')+btn('expand',icon(expand?'Minimize':'Maximize',18),'square float',expand?'退出全景':'沉浸全景')
 $('#dock').innerHTML=[['skin',skin?'Building2':'Box',skin?'打开剖面':'查看玻璃外墙'],['names','Tags',names?'隐藏名牌':'显示名牌'],['auto',auto?'Pause':'Rotate3d',auto?'暂停旋转':'自动旋转'],null,['out','Minus','缩小'],['in','Plus','放大'],['reset','RotateCcw','重置视角']].map(o=>o?btn(o[0],icon(o[1],20),'square '+(settings[o[0]]?'on':''),o[2]):'<i class="divider"></i>').join('')
}
dashboard();toolbar()
setInterval(()=>dashboard(),60000)
function visual(a,x){
 if(a==='menu'){$('#floors').hidden=!$('#floors').hidden;return true}
 if(a==='floor'){floor=+x;$('#workspace').classList.toggle('single',!!floor);settings.auto=false;settings.skin=false;scene?.auto(false);scene?.skin(false);scene?.floor(floor);toolbar();return true}
 if(a in settings){
  let set=settings[a]=!settings[a]
  if(a=='night')$('#workspace').classList.toggle('night',set)
  if(a=='expand')document.body.classList.toggle('expand',set);else scene?.[a](set)
  toolbar();return true
 }
 if(['in','out','reset'].includes(a)){
  if(a=='reset'){settings.auto=false;scene?.auto(false);scene?.reset();toolbar()}else scene?.zoom(a=='in'?1.19:1/1.19)
  return true
 }
}
function boot(){
 function fallback(){
  scene=null
  $('#viewer').classList.add('fallback')
  $('#stage').innerHTML='<img alt="凯凯集团四层总部与九个智能岗位" src="'+preview+'"><div class="fallbackText">静态预览 · 开启浏览器图形加速后可使用 3D 视图</div>'
 }
 try{
  if(!document.createElement('canvas').getContext('webgl2'))return fallback()
  scene=makeScene($('#stage'),id=>openPage(id==='boss'?'owner':'person',id),n=>visual('floor',n))
  $('.loading').remove()
  $('#stage canvas').addEventListener('webglcontextlost',fallback,{once:true})
 }catch(e){console.warn('3D 视图已切换为静态预览',e.message);fallback()}
}
setTimeout(boot,20)

const headings={share:'分享总部',query:'本地进度查询',team:'智能团队',tasks:'任务中心',reports:'工作汇报',review:'待我审批',org:'组织架构',owner:'我的工作区',settings:'模型连接',help:'使用帮助',new:'下达任务',person:'岗位档案',task:'任务详情',revise:'退回修改',submit:'提交汇报',answer:'协同解答',follow:'继续追问',remove:'删除任务'}
const heading=(t,action='')=>'<div class="spread subhead"><h3>'+t+'</h3>'+action+'</div>'
const note=(t,c='')=>'<div class="note '+c+'">'+t+'</div>'
const notice=(t)=>'<div class="notice row">'+icon('Info',17)+'<div>'+t+'</div></div>'
const sub=(t)=>'<div class="meta">'+t+'</div>'
const row=(s,c='')=>'<div class="row '+c+'">'+s+'</div>'
const action=(a,t,i,c='secondary')=>btn(a,(i?icon(i,17):'')+t,c)
const shortcut=(a,t,i,h='')=>btn(a,icon(i,19)+'<div class="grow"><b>'+t+'</b>'+(h?sub(h):'')+'</div>'+icon('ChevronRight',17),'shortcut')
const group=(t,c='')=>'<div class="block '+c+'">'+t+'</div>'
let launch,abort=new Map(),opener=null
function queryRecords(){
 const q=$('#query').value.toLowerCase().trim()
 const p=staff.find(p=>q.includes(p.name.toLowerCase())||q.includes(p.role.toLowerCase())||q.includes(p.id))
 const type=/待审|等我|审批|拍板/.test(q)?'review':/未完成|进行|还在|在忙|执行中/.test(q)?'active':/已完成|完成了|归档/.test(q)?'done':''
 const trouble=/阻塞|卡住|卡在|失败|重试|异常|依赖/.test(q)
 const all=list()
 const result=all.filter(t=>(!p||t.ids.includes(p.id))&&(!type||t.state==type)&&(!trouble||blocked(t)||t.error)&&
  (p||type||trouble||!q||/总体|整体|公司|概览|全部|总进度/.test(q)||[t.title,t.q,...t.reports.map(r=>r.body)].some(v=>v.toLowerCase().includes(q))))
 const count=s=>result.filter(t=>t.state===s).length
 const title=(p?p.name+' 参与的任务':'查询结果')+' · '+result.length+' 项'
 $('#matches').innerHTML=heading(title)+notice('进行中 '+count('active')+' 项，待审批 '+count('review')+' 项，已完成 '+count('done')+' 项。'+(result.some(t=>t.demo)?'含演示案例。':''))+
 (result.length?result.map(t=>group('<div class="spread"><b>'+esc(t.title)+'</b>'+stampTask(t)+'</div>'+sub('牵头人　'+byId(t.ids[0]).name+' · '+esc(substate(t)))+note(esc(blocked(t)?'等待「'+task(t.depends)?.title+'」通过审批。':t.error||t.reports.at(-1)?.body.slice(0,170)||'等待汇报。'))+btn('task:'+t.id,'查看任务'+icon('ArrowRight',15),'link small'))).join(''):empty('没有匹配的任务，请换个关键词。','Search'))
}
function closePage(){
 drawer=null;stack=[];ui='home';$('#overlay').hidden=true;$('#panel').innerHTML='';navigation()
 $('#workspace').inert=false
 const origin=opener?.isConnected?opener:opener?.dataset?.a?$$('[data-a]').find(el=>el.dataset.a===opener.dataset.a&&!el.closest('#overlay')):null
 ;(origin||$('.navitem.home'))?.focus({preventScroll:true});opener=null
}
function openPage(page,x='',replace=false){
 if(!headings[page])return
 if(!drawer){opener=document.activeElement;$('#workspace').inert=true}
 if(drawer&&!replace)stack.push({...drawer,y:$('.pagebody')?.scrollTop||0})
 drawer={page,x}
 renderPage()
}
function back(){
 if(!stack.length)return closePage()
 drawer=stack.pop();renderPage(drawer.y)
}
function renderPage(y=0){
 if(!drawer)return
 const {page,x}=drawer
 ui=({person:'team',new:'tasks',task:'tasks',revise:'tasks',answer:'tasks',submit:'tasks',follow:'tasks',remove:'tasks'})[page]||page
 const t=task(x)
 navigation()
 $('#overlay').hidden=false
 const panel=$('#panel')
 let html=''
 if(page==='share'){
  html=group('<div class="shareCard"><h2>扫码参观'+esc(name)+'</h2><img width="238" height="238" src="./visit.png" alt="总部公开访问二维码"><input id="visitLink" aria-label="参观地址" readonly value="https://ianuzziciancio98-ship-it.github.io/kaikai-hq/">'+action('copylink','复制公开链接','Copy','primary wide')+'</div>')+notice('只分享办公楼和示例。其他人看不到你在本设备上的任务、汇报和模型授权。')
 }else if(page==='query'){
  html='<label for="query">查成员、任务或状态</label><input id="query" type="search" placeholder="例如，Codex 在忙什么？"><div class="participants">'+['整体进度','哪些待审批','哪些卡住了','已完成'].map((v,i)=>btn('quickquery:'+i,v,'chip blue')).join('')+'</div>'+sub('按岗位、状态和关键词检索本机记录，不调用模型。')+'<div id="matches" aria-live="polite"></div>'
 }else if(page==='team'||page==='org'){
  html=page=='org'?group(btn('owner',avatar('boss',49)+'<span><b>董事长 · 体验角色</b>'+sub('最高权限 · 直接接收九个岗位的汇报')+'</span>'+icon('Crown',23),'chief')+note('你负责定目标、批结果和要求重做。各中心共享任务，每项任务由第一位入选的成员牵头，其余成员独立提出意见。')):`<div class="row overview">${icon('UsersRound',22)}<span><b>9 个 AI 岗位</b>${sub('分属 3 个中心 · 点击头像查看职责与模型')}</span></div>`
  for(let f of [3,2,1]){
   html+=heading('<span class="floorNo">'+f+'F</span>'+floornames[f],btn('locate:'+f,'查看楼层'+icon('ArrowUpRight',15),'all'))+group(staff.filter(p=>p.floor===f).map(p=>btn('person:'+p.id,avatar(p.id,44)+'<div class="grow"><div class="row"><b>'+p.name+'</b><span class="small">'+p.role+'</span></div>'+sub(p.skills)+'</div>'+icon('ChevronRight',16),'employee')).join(''))
  }
  html+=notice('岗位按能力侧重设计。进入模型连接可核对实际接入的引擎。')
 }else if(page==='person'){
  const p=byId(x),a=list().filter(t=>t.ids.includes(x))
  html=group(row(avatar(x,74)+'<div><h2>'+p.name+'</h2><div class="meta">'+p.role+' · '+floornames[p.floor]+'</div></div>','bio')+note(p.character+'。')+row(action('new:'+p.id,'交办任务','Plus','primary grow')+action('locate:'+p.floor,'查看工位','MapPin','secondary grow')))
   +heading('职责与汇报')+group('<b>'+p.skills+'</b>'+note(p.prompt)+sub('直属上级　董事长')+sub('云端模型　'+esc(modelSummary(p.id)))+sub(esc(pickModel(p.id)))+(p.id==='workbuddy'?note('运营岗位由上方模型代岗，未连接 WorkBuddy 客户端。'):p.id==='muse'?note('Muse 在这里按 Meta Muse 创意岗位预设，可在模型连接中更换。'):'')+shortcut('settings','模型连接','Sparkles'))
   +heading('参与任务 · '+a.length)+taskrows(a)
   +heading('近期汇报')+group(logs().filter(l=>l.id===x).slice(0,5).map(l=>feedrow(l,true)).join('')||empty('暂无个人汇报'))
 }else if(page=='tasks'||page=='review'){
  const filter=page=='review'?'review':x, a=list().filter(t=>!filter||t.state==filter)
  html=(page==='review'?notice('核对每项任务的原始汇报和交付成果，再决定通过或退回。'):'<div class="tabs">'+['','active','review','done'].map(s=>btn('filter:'+s,(!s?'全部':states[s])+' '+list().filter(t=>!s||t.state==s).length,filter==s?'selected':'')).join('')+'</div>')
  html+=heading((page=='review'?'待你审批':'任务列表')+' · '+a.length,action('new','下达任务','Plus','primary compact'))
  const issues=a.filter(z=>blocked(z)||z.error)
  if(issues.length)html+=notice('进行中含 '+issues.filter(blocked).length+' 项等待前置审批、'+issues.filter(z=>z.error).length+' 项待重试。')
  html+=taskrows(a)+action('export','导出当前工作区记录','Download','secondary wide')
 }else if(page=='reports'){
  const a=logs().filter(l=>!x||l.id===x)
  html='<div class="spread"><strong>全部汇报 · '+a.length+'</strong><select id="reporter" aria-label="筛选汇报人"><option value="">所有成员</option>'+staff.map(p=>'<option value="'+p.id+'" '+(p.id==x?'selected':'')+'>'+p.name+'</option>').join('')+'</select></div>'+group(a.map(l=>feedrow(l,true)).join('')||empty('暂无汇报'))
 }else if(page=='owner'){
  html=group(row(avatar('boss',62)+'<div><h2>董事长</h2>'+sub('本设备的个人体验区 · 4F')+'</div>','bio')+note('你可以直接向九个岗位提问，分配任务，查看每次答复的来源，以及审批、退回或删除任务。'))+
  group(shortcut('query','本地进度查询','Search')+shortcut('review','待我审批','ClipboardCheck',list().filter(t=>t.state=='review').length+' 项需要你的决定')+shortcut('org','组织架构','Network')+shortcut('locate:4','前往董事长办公室','Crown')+shortcut('settings','模型连接','Settings')+shortcut('help','使用帮助','CircleHelp'))+
  heading('工作区数据')+group(shortcut('demo',demo?'隐藏演示数据':'显示演示数据','Eye',demo?'仅隐藏内置案例，保留你的全部真实记录。':'展示五个示例项目和九份示例汇报。')+shortcut('export','导出记录','Download','保存当前可见任务与汇报为 Markdown 文件。'))+notice(storeOK?'个人任务保存在当前浏览器，不会写入 GitHub。其他设备可以访问同一座楼，无法看到这里的记录。请避免录入敏感信息。':'本地存储不可用，离开页面前请先导出记录。')
 }else if(page==='settings'){
  html=modelPage()
 }else if(page==='help'){
  html=heading('探索办公楼')+group(note('拖动旋转，滚轮或双指缩放，按住右键拖动平移。点楼层可单独查看内部，点员工名牌可直接交办。底部工具从左至右控制玻璃外墙、名牌、旋转、缩放和复位。'))
  +heading('从问题到审批')+group(note('1. 点「下达任务」，说明问题、限制和期望的成果。可以自己选人，或让系统按关键词建议岗位。')+note('2. 选择「仅建任务」可离线派单并手动录入真实汇报。联网解答会把任务文字和必要的讨论内容发给所选引擎，请勿提交敏感信息。')+note('3. 多岗协作时，先保留每人独立答复，再由第二位成员交叉复核，牵头人对分歧进行汇总。单人提问只调用一次。')+note('4. 查看原始答复与来源后，批准归档或提出修改意见。模型可能出错，重要决策请核实事实。'))
  +heading('关于数据')+group(note('演示案例可从右上角董事长菜单隐藏。新建真实任务时会自动隐藏演示案例。浏览器仅保存文字记录，清理浏览器数据可能造成丢失。')+note('公开网站提供独立的体验工作区。每个浏览器只操作自己的记录，不能修改其他设备的数据或集团真实业务。请避免输入敏感信息。')+shortcut('owner','我的工作区','Crown')+shortcut('settings','模型连接','Settings'))
 }else if(page==='new'||page==='answer'||page==='follow'){
  html=composer(page,x)
 }else if(page==='task'&&t){
  html=taskPage(t)
 }else if(page==='submit'&&t){
  html=group('<h3>'+esc(t.title)+'</h3><label>汇报人</label><select id="writer" class="wide">'+t.ids.map(id=>'<option value="'+id+'">'+byId(id).name+' · '+byId(id).role+'</option>').join('')+'</select><label>进度或交付成果</label><textarea id="comment" maxlength="15000" rows="7" placeholder="录入收到的实际进展或交付成果"></textarea>'+note('此内容将标记为「手动录入」。')+row(action('record:'+x,'记录进展','SquarePen','secondary grow')+action('finish:'+x,'提交审批','Check','primary grow')))
 }else if(page==='revise'&&t){
  html=group('<h3>'+esc(t.title)+'</h3><label>修改要求</label><textarea id="comment" maxlength="2000" rows="5" placeholder="指出需要修改的内容及验收标准"></textarea>'+note('任务将回到进行中。原始汇报会保留，重新解答时会带上你的修改要求。')+action('sendback:'+x,'确认退回','CornerDownRight','primary wide'))
 }else if(page=='remove'&&t){
  html=group('<h3>确认删除「'+esc(t.title)+'」？</h3>'+note('任务及相关汇报将从本机永久删除。')+row(btn('back','取消','secondary grow')+btn('erase:'+x,'确认删除','danger grow')))
 }else html=empty('该任务已不存在')
 panel.innerHTML=`<div class="bar spread"><div class="row">${stack.length?btn('back',icon('ArrowLeft',21),'square','返回'):''}<h2 id="ptitle" tabindex="-1">${headings[page]}</h2></div>${btn('close',icon('X',21),'square','关闭')}</div><div class="pagebody scroll">${html}</div>`
 panel.setAttribute('aria-labelledby','ptitle')
 $('.pagebody').scrollTop=y
 if(page==='settings')bindModels()
 if($('#reporter'))$('#reporter').onchange=e=>openPage('reports',e.target.value,true)
 $('#ptitle').focus({preventScroll:true})
 if($('#query')){$('#query').oninput=queryRecords;queryRecords();$('#query').focus()}
 if($('#prompt'))bindComposer()
}
function taskrows(a){
 return a.map(t=>btn('task:'+t.id,`<div class="grow"><div class="spread"><h3>${t.demo?'<small class="demo">演示</small>':''}${esc(t.title)}</h3>${stampTask(t)}</div>
 <div class="meta preview">${esc(t.q)}</div>
 <div class="spread bottomMeta"><div class="stack">${t.ids.map(id=>avatar(id,27)).join('')}</div><small>${esc(substate(t))} · ${ago(t.updated)}</small></div></div>`,'taskrow')).join('')||empty('该分类下暂无任务','ClipboardList')
}
function taskPage(t){
 const id=t.id,run=t.running
 let s=group('<div class="spread">'+stampTask(t)+'<small>'+(t.demo?'演示数据 · ':'')+date(t.created)+'</small></div><h2 class="tasktitle">'+esc(t.title)+'</h2>'+(t.q==t.title?'':'<div class="text">'+esc(t.q)+'</div>')+
 '<div class="participants">'+t.ids.map((id,i)=>btn('person:'+id,avatar(id,25)+byId(id).name+(i?'':' · 牵头'),'chip')).join('')+'</div>')
 if(t.depends)s+=group(shortcut('task:'+t.depends,'前置任务 · '+esc(task(t.depends)?.title||'未找到'),'Network',blocked(t)?'前置任务通过审批后才能开始。':'前置任务已通过，当前任务可以继续。'))
 const successors=dependsOn(t)
 if(successors.length)s+=group(successors.map(a=>shortcut('task:'+a.id,'后续任务 · '+esc(a.title),'ArrowRight',blocked(a)?'已阻塞':states[a.state])).join(''))
 if(t.error)s+=notice(esc(t.error)+' 重新解答将保留全部记录并重新调用已选岗位。')
 if(blocked(t))s+=action('unlink:'+id,'解除前置依赖','Network','secondary wide')
 if(run)s+=group(row('<div class="spinner"></div><div class="grow"><b id="liveStep" aria-live="polite">'+esc(t.running)+'</b>'+sub('关闭面板可继续处理，请保持页面打开。')+'</div>'+btn('stop:'+id,'停止','secondary compact')))
 else if(t.state=='review')s+=row(action('revise:'+id,'退回修改','CornerDownRight','secondary grow')+action('approve:'+id,'审批通过','Check','primary grow'))
 else if(t.state=='active'&&!blocked(t))s+=row(action('submit:'+id,'手动汇报','FileText','secondary grow')+action('answer:'+id,t.error?'重新解答':'选择解答方式','Send','primary grow'))
 if(t.changes?.length)s+=group('<b>董事长修改要求</b>'+t.changes.map(a=>note(esc(a))).join(''))
 if(t.followups?.length)s+=group('<b>董事长追问</b>'+t.followups.map(a=>note(esc(a))).join(''))
 if(!run&&t.reports.length&&!blocked(t))s+=action('follow:'+id,'基于汇报继续追问','MessagesSquare','secondary wide')
 s+=heading('工作汇报 · '+t.reports.length,btn('copy:'+id,'复制全部'+icon('Copy',14),'all'))
 s+=t.reports.slice().reverse().map(r=>group('<div class="spread">'+row(avatar(r.id,40)+'<div><strong>'+byId(r.id).name+'</strong>'+sub(esc(r.source))+'</div>')+'<small>'+date(r.time)+'</small></div><h3 class="reporttitle">'+esc(r.title)+'</h3><div class="text report">'+esc(r.body)+'</div>')).join('')||empty('等待首份汇报')
 if(!run)s+=row(action('export:'+id,'导出记录','FileDown','secondary grow')+(successors.length?'':action('remove:'+id,'删除任务','Trash2','minor')))
 return s
}

function composer(page,x){
 const fresh=page=='new',follow=page=='follow',t=fresh?null:task(x)
 launch={ids:fresh?[x||'claude']:t.ids.slice(),mode:['manual','cloud','device'].includes(t?.mode)?t.mode:'cloud',page,x,t}
 const q=follow?'':t?.q||''
 return (t?note('关联任务 · '+esc(t.title)):'')+
 '<label for="prompt">'+(follow?'继续提问':'你的问题或任务')+'</label><textarea maxlength="12000" id="prompt" rows="4" '+(t&&!follow?'readonly':'')+' placeholder="例如，设计一款面向小团队的会议助手，给出功能、成本和两周交付计划。">'+esc(q)+'</textarea>'+
 (fresh?'<input id="subject" placeholder="任务标题（可选，默认从问题提取）" maxlength="60">':'')+
 (fresh?dependencyPicker():'')+
 heading('参与岗位',row(btn('suggest','按问题推荐','link small')+btn('everyone','全选','link small')))+
 '<div id="choose"></div><div id="rolesInfo" class="meta"></div>'+
 '<label for="engine">处理方式</label><select id="engine" class="wide"><option value="cloud">云端多模型 · 个人 Puter 账号</option><option value="device">本机千问 · 轻量单岗，无需登录</option><option value="manual">仅建任务 · 手动汇报</option></select><div id="cost"></div>'+action('send','确认下达','Send','primary wide')
}
function bindComposer(){
 if($('#dependency'))$('#dependency').onchange=()=>{
  const waiting=blocked({depends:$('#dependency').value})
  if(waiting){launch.mode='manual';$('#engine').value='manual'}
  $('#engine').disabled=waiting
  updatePicker()
 }
 $('#engine').value=launch.mode
 $('#engine').onchange=e=>{launch.mode=e.target.value;updatePicker()}
 updatePicker()
 if(launch.page!='answer')$('#prompt').focus({preventScroll:true})
}
function updatePicker(){
 const {ids,mode,page}=launch,real=mode!='manual',n=ids.length,lead=ids[0],second=ids[1]
 $('#choose').innerHTML=staff.map(p=>{
  const index=ids.indexOf(p.id)
  return btn('pick:'+p.id,avatar(p.id,33)+'<div class="grow"><b>'+p.name+'</b>'+sub(p.role)+'</div>'+(index>=0?'<span class="order">'+(index+1)+'</span>':''),'pick '+(index>=0?'picked':''))
 }).join('')
 $('[data-a="everyone"]').textContent=n==9?'清空':'全选'
 $('#rolesInfo').textContent=n?(byId(lead).name+' 牵头'+(n>1?' · '+byId(second).name+' 复核':'')+' · 点击成员调整分工顺序'):'请至少选择一位成员，首位牵头。'
 const b=$('[data-a="send"]')
 b.disabled=!n||connecting
 b.hidden=false
 if(mode==='cloud'){
  const count=n+(n>1?2:0)
  const models=ids.map(id=>'<div class="modelpair"><b>'+byId(id).name+'</b><span>'+esc(modelSummary(id))+'</span></div>').join('')
  const missing=ids.filter(id=>cloud.available.size&&!cloud.available.has(pickModel(id)))
  const info=note('将把问题、相关汇报和修改意见发给 Puter 及所选模型。预计 '+count+' 次调用，费用或额度由当前登录者承担。请勿发送敏感信息。')
  $('#cost').innerHTML=models+info+(missing.length?notice(missing.map(id=>byId(id).name).join('、')+' 的预设已不在目录中。请在「模型连接」更换。'):'')+(connected()?'':action('linkai',connecting?'正在连接…':'先连接个人 Puter 账号','Cloud','primary wide'))
  b.hidden=!connected();b.disabled||=!!missing.length
  b.textContent='确认调用 '+count+' 次并解答'
 }else if(mode==='device'){
  $('#cost').innerHTML=notice('本机运行 Qwen2.5-0.5B-Instruct，适合简单问题。首次从 Hugging Face 与 jsDelivr 下载约 550 MB，建议电脑连 Wi-Fi。仅支持一个岗位。问题与答复留在本机。')+(n>1?note('请取消多余岗位，保留一位。'):'')
  b.disabled=n!==1
  b.textContent='加载本机模型并解答'
 }else{
  $('#cost').innerHTML=note($('#engine').disabled?'等待前置审批，之后由你手动开始。':'仅保存到当前浏览器，不发送请求。')
  b.textContent=page==='new'?'创建任务':'保存任务'
 }
}
function suggested(q){
 const rules=[
 [/代码|系统|开发|编程|网站|软件|脚本|应用|接口|架构|程序|api|网页|app/i,['codex','minimax','deepseek']],
 [/设计|品牌|配色|图标|标志|海报|美术|logo|视觉/i,['muse','gemini','doubao']],
 [/调研|文档|资料|报告|研报|知识|研究|总结|论文/,['kimi','claude','deepseek']],
 [/销售|投放|广告|社媒|文案|营销|推广|小红书|抖音|文章|写作/,['doubao','muse','claude']],
 [/分析|数字|成本|计算|数据|测算|预算|收入|利润|算法/,['deepseek','kimi','claude']],
 [/视频|图像|音频|分镜|拍摄|多模态/,['gemini','muse','doubao']],
 [/项目|计划|流程|排期|任务|周会|运营|落地|安排/,['workbuddy','claude','kimi']],
 [/测试|质量|排查|复现|调试|bug/i,['minimax','codex','deepseek']],
 [/方案|风险|战略|决策|市场|企业|业务|商业|规划/,['claude','kimi','workbuddy']]
 ]
 const hits=rules.filter(([r])=>r.test(q)).map(x=>x[1])
 return hits.length?[...new Set([...hits.map(h=>h[0]),...hits.flat()])].slice(0,4):['claude','kimi','workbuddy']
}
function sendTask(){
 const {ids,mode,page}=launch, q=$('#prompt').value.trim()
 if(!q){$('#prompt').focus();return toast('请先说明你的问题。')}
 if(!ids.length)return
 if(mode==='cloud'&&!connected())return toast('请先连接 Puter。')
 if(mode==='device'&&ids.length!==1)return toast('本机模式仅支持单岗。')
 let t=launch.t,now=Date.now()
 if(!t){
  t={id:'kk'+now,depends:$('#dependency')?.value||'',title:$('#subject').value.trim()||q.split('\n')[0].slice(0,42),q,created:now,reports:[]}
  tasks.unshift(t);demo=false
 }else if(page=='follow'){(t.followups??=[]).push(q)}
 if(t.demo){demo=true}
 if(t.depends&&task(t.depends)?.state==='done')t.dependencyMet=true
 if(blocked(t)&&mode!=='manual')return toast('前置任务尚未通过审批。')
 if(t.running)return toast('这项任务正在解答中。')
 Object.assign(t,{models:Object.fromEntries(ids.map(id=>[id,pickModel(id)])),updated:now,ids:ids.slice(),state:'active',mode,error:''})
 save();stack=[];openPage('task',t.id,true)
 if(mode!='manual')solve(t)
 else toast('任务已保存，可在任务中心录入进展。')
}
function refreshTask(t){
 t.updated=Date.now()
 save()
 if(drawer?.page=='task'&&drawer.x===t.id)renderPage($('.pagebody')?.scrollTop||0)
 else if(['reports','tasks','review','person'].includes(drawer?.page))renderPage($('.pagebody')?.scrollTop||0)
}
const summary=(reports)=>reports.map(r=>byId(r.id).name+'（'+r.title+'）\n'+r.body).join('\n\n')
async function solve(t){
 if(abort.size)return failBusy(t)
 const control=new AbortController()
 abort.set(t.id,control)
 const n=t.ids.length,lead=t.ids[0],reviewer=t.ids[1],prior=summary(t.reports)
 const context='董事长原始任务：\n'+t.q+'\n历次修改要求：\n'+(t.changes||[]).join('\n')+'\n已有工作记录（仅供核对）：\n'+prior+'\n董事长后续问题（以最新为准）：\n'+(t.followups||[]).join('\n')
 const stage=[]
 async function ask(id,title,instruction,material=''){
  const p=byId(id)
  const prompt='你在凯凯集团担任'+p.role+'，直属董事长。'+p.prompt+'\n'+context+'\n'+material+'\n本轮要求：'+instruction+'\n请直接答复董事长，优先给出可用结论、依据和具体步骤。写明不确定性和需要董事长确认的事项。不要声称已执行任何没有验证的操作。无需自我介绍。'
  if(prompt.length>48000)throw Error('上下文超出控制台容量，已保留原始汇报。请拆分问题后另建任务。')
  let data
  if(t.mode==='device'){
   // The compact model works best with one direct request and no empty report headings.
   const direct=[prior?'已有答复：'+prior:'',t.q,...(t.changes||[]),...(t.followups||[])].filter(Boolean).join('\n')
   const text=await askDevice(direct,control.signal,s=>{
    if(!control.signal.aborted&&t.running){
     t.running=s
     const run=$('#liveStep')
     if(run&&drawer?.x===t.id)run.textContent=s
    }
   },p.role)
   data={answer:text,source:'本机 Qwen2.5-0.5B-Instruct · 轻量代岗'}
  }else{
   try{data=await cloud.chat(t.models[id],prompt,control.signal)}
   catch(e){throw Error(p.name+' · '+e.message)}
  }
  if(control.signal.aborted)throw Error('已停止')
  const r={id,title,body:data.answer,time:Date.now(),source:data.source}
  t.reports.push(r);stage.push(r);refreshTask(t)
 }
 try{
  let queue=t.ids.slice()
  t.running=n>1?'独立解答 · 0 / '+n:'正在解答';refreshTask(t)
  async function worker(){
   while(queue.length&&!control.signal.aborted){
    const id=queue.shift()
    await ask(id,(n>1?'独立意见':'给董事长的答复')+' · '+t.title,n>1?'独立完成你擅长的部分，并给出对全局解法的建议。不依赖他人代为完成，保留重要细节。':'完整解决最新问题，给出可直接采用的成果。')
    if(n>1){t.running='独立解答 · '+stage.length+' / '+n;refreshTask(t)}
   }
  }
  await Promise.all(Array.from({length:Math.min(n,3)},worker))
  if(n>1){
   t.running=byId(reviewer).name+' 正在交叉复核';refreshTask(t)
   await ask(reviewer,'交叉复核 · '+t.title,'逐一检查以下意见的假设、计算、遗漏和分歧。优先指出需要纠正的问题并给出改法。','本轮各岗位独立意见：\n'+summary(stage))
   t.running=byId(lead).name+' 正在汇总';refreshTask(t)
   await ask(lead,'最终方案 · '+t.title,'基于下方原始意见与复核结论给出完整的最终答案，核实分歧，说明取舍，保留关键细节和未解决的风险，给出验收方式。','本轮完整讨论：\n'+summary(stage))
  }
  t.state='review';toast('解答已收到，等待董事长审批。')
 }catch(e){
  t.error=control.signal.aborted?'本轮已停止，已保留收到的答复。':e.message==='Failed to fetch'?'连接中断，请检查网络。':e.message
  control.abort();toast('本轮未完成，请在任务详情查看。')
 }finally{
  abort.delete(t.id);t.running='';refreshTask(t)
 }
}
function failBusy(t){t.error='已有任务在解答中。请待其结束后，点击「开始解答」处理本任务。';refreshTask(t)}
function taskText(t){
 return ['# '+t.title,(t.demo?'演示数据 · ':'')+states[t.state]+' · '+date(t.created),t.depends?'前置任务　'+task(t.depends)?.title:'',t.error?'本轮未完成　'+t.error:'','## 董事长交办',t.q,'参与岗位　'+t.ids.map(id=>byId(id).name).join('、'),...(t.changes||[]).map(a=>'修改要求　'+a),...(t.followups||[]).map(a=>'追问　'+a),...t.reports.map(r=>'## '+byId(r.id).name+' · '+r.title+'\n\n'+date(r.time)+' · '+r.source+'\n\n'+r.body)].join('\n\n')
}
function exportDocs(a){
 const url=URL.createObjectURL(new Blob(['\ufeff# 凯凯集团 · 工作记录\n\n'+a.map(taskText).join('\n\n---\n\n')],{type:'text/markdown;charset=utf-8'})),link=document.createElement('a')
 link.href=url;link.download='凯凯集团-工作记录-'+new Date().toLocaleDateString('sv-SE')+'.md';link.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
document.addEventListener('click',async e=>{
 const trigger=e.target.closest('[data-a]')
 if(!e.target.closest('#tools'))$('#floors').hidden=true
 if(e.target===$('#overlay'))return closePage()
 if(!trigger)return
 const [a,x='']=trigger.dataset.a.split(':'), t=task(x)
 if(visual(a,x))return
 if(headings[a])return openPage(a,x)
 if(a=='quickquery'){$('#query').value=trigger.textContent;queryRecords();return}
 if(a=='filter')return openPage('tasks',x,true)
 if(a=='back')return back()
 if(a=='close')return closePage()
 if(a=='home'||a=='locate'){closePage();if(!scene&&a=='locate')return toast('当前为静态预览，开启图形加速后可进入楼层。');return visual('floor',a=='home'?0:x)}
 if(a==='linkai'||a==='unlinkai'||a==='reloadcatalog'||a==='resetmodels')return modelAction(a,trigger)
 if(a=='demo'){demo=!demo;save();renderPage();return toast(demo?'已显示演示任务':'已隐藏演示任务')}
 if(a=='export')return exportDocs(t?[t]:list())
 if(a=='copylink'){
  const field=$('#visitLink')
  try{await navigator.clipboard.writeText(field.value);toast('已复制公开链接')}catch{field.focus();field.select();toast('已选中链接，请手动复制。')}
  return
 }
 if(a=='copy'){
  try{await navigator.clipboard.writeText(taskText(t));toast('已复制任务和全部汇报')}catch{toast('浏览器未允许复制，可导出记录。')}return
 }
 if(a=='pick'||a=='everyone'||a=='suggest'){
  let ids=launch.ids
  if(a=='pick')launch.ids=ids.includes(x)?ids.filter(i=>i!=x):[...ids,x]
  else if(a=='everyone')launch.ids=ids.length==9?[]:[...new Set([...ids,...staff.map(p=>p.id)])]
  else launch.ids=suggested($('#prompt').value.trim())
  return updatePicker()
 }
 if(a=='send')return sendTask()
 if(a=='stop')return abort.get(x)?.abort()
 if(a=='unlink'){
  if(!window.confirm('解除前置依赖后，这项任务将可以立即执行。确认解除？'))return
  t.depends='';refreshTask(t);return
 }
 if(a=='erase'){if(dependsOn(t).length)return toast('请先解除后续任务的依赖。')
 tasks=tasks.filter(v=>v.id!=x);save();stack=[];openPage('tasks','',true);return toast('任务已删除')}
 if(!t)return
 if(blocked(t))return toast('请等待前置任务通过审批。')
 if(a=='approve'){t.state='done';for(const a of dependsOn(t))a.dependencyMet=true;refreshTask(t);return toast('已审批通过并归档')}
 const value=$('#comment')?.value.trim()
 if(!value)return toast('请填写内容。')
 if(a=='sendback'){
  (t.changes??=[]).push(value);t.state='active';toast('已退回修改')
 }else if(a=='record'||a=='finish'){
  t.reports.push({id:$('#writer').value,title:value.split('\n')[0].slice(0,42),body:value,time:Date.now(),source:'手动录入'})
  if(a=='finish'){t.state='review';t.error=''}
  toast('已记录汇报')
 }else return
 refreshTask(t);back()
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(drawer)closePage();else if(!$('#floors').hidden)$('#floors').hidden=true;else if(settings.expand)visual('expand')}
 if(drawer&&e.key==='Tab'){
  const buttons=$$('#panel button:not(:disabled),#panel textarea,#panel input,#panel select:not(:disabled)')
  const cur=document.activeElement
  if(e.shiftKey&&(cur===buttons[0]||cur===$('#ptitle'))){e.preventDefault();buttons.at(-1)?.focus()}
  else if(!e.shiftKey&&cur===buttons.at(-1)){e.preventDefault();buttons[0]?.focus()}
 }
})
window.addEventListener('beforeunload',e=>{if(abort.size){e.preventDefault();e.returnValue=''}})
for(const t of tasks)if(t.running){t.running='';t.error='上次会话意外中断，已保留收到的汇报。'}


function modelOptions(){
 return new Set([...Object.values(org.roles).map(r=>r.model),...Object.values(alternatives).flat(),...cloud.available])
}
function modelPage(){
 const good=connected()
 const opts=[...modelOptions()]
 return group('<div class="spread">'+row(icon('Cloud',21)+'<h3>个人 Puter 账号</h3>')+'<span class="chip '+(good?'done':'')+'">'+(good?'已连接':'未连接')+'</span></div>'+
 note('云端模式使用你的个人账号，只有确认下达后才会发送任务。费用或额度由登录者承担。请勿提交敏感信息。')+
 action(good?'unlinkai':'linkai',connecting?'正在连接…':good?'断开此设备上的连接':'连接 Puter','Power',good?'secondary wide':'primary wide'))+
 heading('岗位与云端模型',action('reloadcatalog','核对目录','RefreshCw','secondary compact'))+
 sub('核对 Puter 目录后可搜索型号。本机自选仅影响这台设备的新请求，恢复预设后跟随站点升级。实际权限与费用以个人账号为准。')+
 action('resetmodels','恢复站点预设','RotateCcw','secondary wide')+
 '<datalist id="knownModels">'+opts.map(m=>'<option value="'+esc(m)+'"></option>').join('')+'</datalist>'+
 group(staff.map(p=>{
  const choices=(alternatives[p.id]||[]).map(m=>'<button type="button" data-choice="'+esc(m)+'">'+esc(displayName(m))+'</button>').join('')
  return '<div class="modelslot"><label class="row" for="slot-'+p.id+'">'+avatar(p.id,28)+p.name+'<small>'+p.role+'</small><span class="chip"></span></label>'+
   '<div class="modelname" aria-live="polite"><strong></strong><small></small></div>'+
   '<input type="text" autocomplete="off" spellcheck="false" id="slot-'+p.id+'" data-slot="'+p.id+'" list="knownModels" value="'+esc(pickModel(p.id))+'">'+
   (choices?'<div class="modelchoices" role="group" aria-label="'+esc(p.name)+' 快捷选择">'+choices+'</div>':'')+'</div>'
 }).join('')+note('WorkBuddy 是运营岗位，预设由 Qwen 代岗。Muse 暂按 Meta Muse 配置。这里只填模型标识，不填 API 密钥。'))+
 heading('不登录也能用')+group(note('「下达任务」中可选本机千问。首次下载约 550 MB 模型与组件，使用当前设备推理，建议在电脑上使用。也可以只建任务、手动汇报。')+action('new','下达任务','Plus','primary wide'))
}
function bindModels(){
 const opts=modelOptions()
 for(const field of $$('[data-slot]')){
  const id=field.dataset.slot,slot=field.closest('.modelslot'),choices=slot.querySelectorAll('[data-choice]')
  function showChoice(){
   const v=pickModel(id),known=cloud.available.has(v),badge=slot.querySelector('.chip')
   field.value=v
   badge.textContent=known?'在目录中':cloud.available.size?'目录未找到':'待核对'
   badge.className='chip '+(known?'done':cloud.available.size?'error':'')
   slot.querySelector('.modelname strong').textContent=displayName(v)
   slot.querySelector('.modelname small').textContent=overrides[id]?'本机自选':'站点预设'
   for(const b of choices){
    b.setAttribute('aria-pressed',String(b.dataset.choice===v))
    b.disabled=!!cloud.available.size&&!cloud.available.has(b.dataset.choice)
   }
  }
  function select(v){
   if(abort.size||connecting){showChoice();return toast('请在当前操作完成后调整型号。')}
   if(!cloud.validId(v)||!opts.has(v)||(cloud.available.size&&!cloud.available.has(v))){
    showChoice()
    return toast('请先核对目录，选择有效的模型标识。')
   }
   if(v===org.roles[id].model)delete overrides[id]
   else overrides[id]=v
   try{localStorage.setItem(modelKey,JSON.stringify(overrides));toast('已更新本机模型选择')}catch{toast('已更新本页，浏览器未允许永久保存。')}
   showChoice()
  }
  field.onchange=()=>select(field.value.trim())
  for(const b of choices)b.onclick=()=>select(b.dataset.choice)
  showChoice()
 }
}
async function modelAction(a,trigger){
 if(connecting)return
 if(abort.size)return toast('请等待当前解答完成后再调整连接。')
 const scroll=$('.pagebody')?.scrollTop||0
 try{
  connecting=true;trigger.disabled=true
  if(a==='resetmodels'){overrides={};try{localStorage.removeItem(modelKey)}catch{};toast('已恢复模型预设。')}
  if(a==='unlinkai'){cloud.signOut();sessionReady=false;toast('已断开此设备连接')}
  if(a==='linkai'||a==='reloadcatalog'){
   if(!configOK)throw Error('站点配置未通过验证，请刷新或检查 company.json。云端请求已暂停。')
   if(a==='linkai'){trigger.textContent='请完成 Puter 授权…';await cloud.login()}
   trigger.textContent='正在核对目录…'
   try{await cloud.catalog()}catch{throw Error('无法读取 Puter 模型目录，请检查网络后重试。')}
   if(a==='linkai')sessionReady=true
   toast(a==='linkai'?'已连接，确认下达后才会发出请求。':'目录已更新，可更换模型。')
  }
 }catch(e){toast(e.message||'连接失败，请稍后重试。')}
 finally{
  connecting=false
  navigation()
  if(drawer?.page==='settings')renderPage(scroll)
  else if($('#prompt'))updatePicker()
 }
}

