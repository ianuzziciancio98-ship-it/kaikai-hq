import {makeLetters} from './letters'
import * as T from 'three'
import {makeShade} from './shade'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {makeInterior} from './interiors.js'
import {makeGrounds} from './grounds.js'
import {staff,boss,floornames} from './data.js'
const pi=Math.PI,step=3.96
const cube=new T.BoxGeometry(), mats=new Map()
const mat=(color,opt={})=>{
 if(typeof color!='string') return color
 const key=color+JSON.stringify(opt)
 if(!mats.has(key))mats.set(key,new T.MeshLambertMaterial({color,...opt}))
 return mats.get(key)
}
const unlit=color=>new T.MeshBasicMaterial({color})
const glass=new T.MeshPhongMaterial({color:0x87daff, specular:0xbfe9ff,shininess:110,transparent:true,opacity:.28,depthWrite:false})
const darkGlass=new T.MeshPhongMaterial({color:0x4a92cf,specular:0xe6f4ff,transparent:true,opacity:.55,depthWrite:false})
const light=unlit('#fff7db')
function geo(g,geometry,m,x,y,z){
 const o=new T.Mesh(geometry,mat(m))
 o.position.set(x,y,z);g.add(o);return o
}
function box(g,x,y,z,w,h,d,m,r=0){
 let o=geo(g,r?new RoundedBoxGeometry(w,h,d,2,r):cube,m,x,y,z)
 if(!r)o.scale.set(w,h,d)
 return o
}
function cyl(g,x,y,z,r,h,m,r2=r,n=20){return geo(g,new T.CylinderGeometry(r,r2,h,n),m,x,y,z)}
function group(g,x=0,y=0,z=0){let o=new T.Group();o.position.set(x,y,z);if(g)g.add(o);return o}
function paint(w,h,draw){
 const c=document.createElement('canvas'); c.width=w;c.height=h
 const ctx=c.getContext('2d')
 draw(ctx,w,h)
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
function plane(g,x,y,z,w,h,m,ry=0,rx=0){
 const o=geo(g,new T.PlaneGeometry(w,h),m,x,y,z)
 o.rotation.set(rx,ry,0);return o
}
function label(g,text,x,y,z,w,h,fg,bg,ry=0){
 const map=paint(Math.round(w*180),Math.round(h*180),(c,W,H)=>{
  if(bg){c.fillStyle=bg;c.fillRect(0,0,W,H)}
  c.textBaseline='middle';c.textAlign='center';c.fillStyle=fg
  c.font='bold '+H*.83+'px "Microsoft YaHei",sans-serif';c.fillText(text,W/2,H*.52,W*.98)
 })
 return plane(g,x,y,z,w,h,new T.MeshBasicMaterial({map,transparent:!bg,alphaTest:.2}),ry)
}
function batch(g){
 g.updateMatrixWorld(true)
 const inv=g.matrixWorld.clone().invert(),bins=new Map(),rm=[]
 g.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.material.map||o.material.vertexColors||!o.geometry.attributes.normal)return
  const m=o.material
  if(!bins.has(m))bins.set(m,[])
  let b=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  for(const a of Object.keys(b.attributes))if(!['position','normal'].includes(a))b.deleteAttribute(a)
  b.applyMatrix4(inv.clone().multiply(o.matrixWorld));bins.get(m).push(b);rm.push(o)
 })
 for(const o of rm)o.removeFromParent()
 for(const [m,a] of bins){let b=mergeGeometries(a);if(b)g.add(new T.Mesh(b,m));a.forEach(o=>o.dispose())}
 return g
}
const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(32,128,(c,w,h)=>{
 const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(28,42,77,.24)');gr.addColorStop(.45,'rgba(38,72,110,0)');gr.addColorStop(.78,'rgba(38,72,110,0)');gr.addColorStop(1,'rgba(28,42,77,.18)');c.fillStyle=gr;c.fillRect(0,0,w,h)
})})
const ivo='#fbfdff',steel='#6684a3',navy='#21436a',blue='#1563cf',wood='#d6a678',pearl='#e0ecf6',gold='#ffb43a'
function sign(g){

 for(let x of [-6.9,-4.6,-2.5,-.4,1.7]){
  box(g,x,.72,3.03,.085,1.4,.08,navy)
  box(g,x,.09,2.72,.48,.15,1,steel,.04)
  box(g,x,.51,2.61,.08,1.21,.08,steel).rotation.x=.74
 }
 box(g,-2.58,.14,3.18,11,.13,.42,navy,.045)
 box(g,-2.58,.17,3.41,10.94,.055,.025,light)
}
function terrace(g){
 const x=6.39
 box(g,x,.04,0,4.52,.08,8.86,wood,.035)
 for(let j=-12;j<=12;j++)box(g,x,.084,j*.348,4.46,.008,.018,'#ad7d57')
 for(let s of [-1,1]){
  box(g,x,.58,4.44*s,4.92,.92,.06,glass)
  box(g,x,1.05,4.44*s,4.99,.07,.08,ivo)
  for(let j=0;j<3;j++)box(g,4+j*2.4,.57,4.44*s,.06,1,.06,steel)
 }
 box(g,8.82,.58,0,.06,.96,8.88,glass)
 box(g,8.82,1.05,0,.08,.07,8.91,ivo)
 for(let k=-1;k<=1;k++)box(g,8.82,.54,k*2.18,.06,1,.06,steel)
 for(let [x,z] of [[5.12,-3.35],[7.55,-3.3],[8,3.68],[4.71,3.72]]){
  cyl(g,x,.44,z,.44,.73,ivo,.31);cyl(g,x,.8,z,.39,.04,navy)
  for(let j=0;j<9;j++){
   const a=j*2.398, o=geo(g,new T.IcosahedronGeometry(1,1),['#36aa75','#258666','#8fcd63'][j%3],x+.25*Math.cos(a),1.04+j%2*.2,z+.25*Math.sin(a))
   o.scale.set(.22,.6-j%3*.08,.14);o.rotation.set(.62*Math.sin(a),0,-.62*Math.cos(a))
  }
 }
 cyl(g,6.52,.91,.05,1.03,.13,ivo)
 cyl(g,6.52,.5,.05,.12,.8,steel)
 for(let a=0;a<3;a++){
  const o=group(g,6.52,.1,.05);o.rotation.y=a*2.094+.42
  cyl(o,0,.48,1.57,.44,.16,'#148eae');cyl(o,0,.26,1.57,.12,.39,steel)
  box(o,0,.82,1.9,.85,.64,.14,'#1ea6c1',.07)
 }
 cyl(g,6.52,1.88,.05,.04,2,ivo)
 for(let i=0;i<12;i++)geo(g,new T.CylinderGeometry(.055,1.78,.53,1,1,true,i*pi/6,pi/6),mat(i%2?gold:'#fff6d4',{side:T.DoubleSide}),6.52,2.81,.05)
 cyl(g,6.52,3.11,.05,.085,.21,wood)
}
function roof(){
 let g=group()
 box(g,-2.58,-.24,-.36,13.34,.49,8.98,ivo,.16)
 box(g,-2.58,-.21,-.36,13.38,.097,9.01,blue,.044)
 box(g,-2.58,.015,-.36,12.9,.09,8.56,pearl,.04)
 for(let a of [-1,1]){
  box(g,-2.58,.12,-.36+a*4.24,13.03,.23,.18,ivo,.06)
  box(g,-2.58+a*6.44,.12,-.36,.2,.23,8.44,ivo,.06)
 }
 for(let i=-1;i<=1;i++){
  let o=group(g,-3.6,0,.05+i*1.86);o.rotation.x=.16;o.position.y=.42
  box(o,0,-.052,0,6.17,.16,1.77,steel)
  for(let j=0;j<6;j++){
   box(o,(j-2.5)*1.02,.04,0,.96,.04,1.69,'#36639e')
   for(let k=-2;k<=2;k++)box(o,(j-2.5)*1.02,.063,k*.31,.95,.014,.015,'#8ab7e1')
  }
 }
 for(let z of [-2.38,-.1]){
  box(g,1.86,.52,z,2.09,.87,1.85,ivo,.09);box(g,1.86,.12,z,2.22,.16,1.95,steel,.04)
  cyl(g,1.86,.99,z,.77,.09,steel)
  cyl(g,1.86,1.04,z,.64,.04,navy)
  for(let i=0;i<5;i++)box(g,1.86,1.07,z,1.23,.025,.045,steel).rotation.y=i*pi/5
  cyl(g,1.86,1.1,z,.2,.08,pearl)
  for(let i=0;i<5;i++)box(g,2.91,.32+.11*i,z,.03,.043,1.58,steel)
 }
 for(let x of [-8.25,-7.85]){
  cyl(g,x,.99,-3.54,.055,x<-8?2.96:1.87,steel)
  cyl(g,x,.45,-3.54,.145,.8,ivo)
  cyl(g,x,x<-8?2.47:1.97,-3.54,.08,.16,unlit('#ff7456'))
 }
 sign(g);batch(g);g.add(makeLetters());return g
}
function level(f){
 const trim=group()
 trim.name='前梁与立柱'
 const g=group(),isBoss=f==4, cx=isBoss?-2.58:0,cz=isBoss?-.36:0, w=isBoss?12.9:18, d=isBoss?8.3:9.1
 const acc=[0,'#f6b94e','#367dea','#20bbac','#da923a'][f]
 box(g,0,-.21,0,18.6,.42,9.77,ivo,.14)
 box(g,0,-.335,0,18.61,.068,9.78,'#9cbcd8',.03)
 box(g,0,-.435,0,18.13,.066,9.38,navy,.03)
 box(g,0,-.01,0,17.94,.045,9.12,isBoss?'#dec19b':['','#ece3d5','#dae7ee','#ede7dd'][f],.02)
 for(let a of [-1,1]){
  let x=cx+a*w/2
  box(g,x,1.77,cz,.06,3.49,d,darkGlass)
  for(let j=-2;j<=2;j++)box(g,x,1.76,cz+j*d/6,.12,3.53,.09,navy)
  for(let j of [.22,2.87,3.42])box(g,x,j,cz,.1,.095,d,navy)
  for(let b of [-1,1]){
   box(g,x,1.77,cz+b*d/2,.36,3.56,.42,ivo,.063)
   box(g,x+a*.18,1.78,cz+b*d/2,.035,3.55,.16,steel)
  }
  box(g,x+a*.05,1.78,cz-1.85,.22,3.58,2.65,navy,.06)
  for(let j=0;j<8;j++)box(g,x+a*.19,1.76,cz-2.98+j*.32,.22,3.51,.106,wood,.025)
  box(g,x+a*.11,1.78,cz+2.74,.24,3.6,1.32,blue,.04)
  if(a==1)label(g,f+'F',x+.25,1.86,cz+2.74,1.11,.92,'white',null,pi/2)
  if(!isBoss){
   box(trim,a*2.964,1.77,4.53,.195,3.54,.25,ivo,.045)
   box(trim,a*2.964,1.77,4.67,.065,3.52,.02,steel)
  }
 }
 box(g,cx,1.76,-4.62,w,3.55,.165,['','#fff2dc','#e2f2ff','#e2f7f1','#fae8cf'][f])
 plane(g,cx,1.76,-4.53,w,3.51,shade)
 for(let j=-1;j<=1;j++){
  const x=cx+j*w/3
  box(g,x,1.95,-4.73,w/3-.18,2.65,.095,navy)
  for(let i=-1;i<=1;i++)box(g,x+i*w/9,1.95,-4.8,w/9-.12,2.38,.105,'#679fca')

 }
 box(trim,cx,3.39,cz+d/2,w,.2,.27,navy,.028)
 box(trim,cx,3.33,cz+d/2+.145,w-.29,.045,.026,light)
 box(trim,cx,3.46,cz+d/2+.14,w,.139,.07,acc)
 if(isBoss)terrace(g)
 batch(g);g.add(batch(trim))
 const people=isBoss?[boss]:staff.slice((f-1)*3,f*3)
 const inside=makeInterior(f,{},people)
 inside.name=people.map(p=>p.name).join(' · ')
 g.add(inside)
 const face=group(g)
 for(let k=0;k<9;k++){
  box(face,cx-w/2+(k+.5)*w/9,1.7,cz+d/2,w/9-.075,3.35,.055,darkGlass)
  box(face,cx-w/2+k*w/9,1.7,cz+d/2,.084,3.51,.18,navy)
 }
 box(face,cx,.2,cz+d/2,w,.4,.21,steel)
 box(face,cx,2.64,cz+d/2,w,.077,.18,navy)
 if(f==1){
  for(let a of [-1,1])box(face,a*1.79,1.44,4.74,.18,2.86,.27,ivo)
  box(face,0,2.89,5.08,5.66,.25,1.53,navy,.07)
  label(face,'凯 凯 集 团',0,2.91,5.86,2.45,.33,'white',navy)
 }
 batch(face);face.visible=false
 return {g,face,trim}
}
export function makeScene(el,onSelect,onFloor){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
 el.prepend(renderer.domElement)
 const world=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,260),target=new T.Vector3()
 const hemi=new T.HemisphereLight(0xf4f9ff,0xdedff5,1.93),sun=new T.DirectionalLight(0xfff0d5,1.89),fill=new T.DirectionalLight(0xcfe5ff,.52)
 sun.position.set(-13,22,12);fill.position.set(5,6,-9);world.add(hemi,sun,fill)
 const floors=[],base=batch(makeGrounds()),top=roof(), lamps=[]
 world.name='凯凯集团'
 top.name='屋顶 · 设备与招牌'
 base.name='总部园区'
 world.add(base,top)
 for(let f=1;f<=4;f++){
  let {g,face,trim}=level(f);
  for(let x of (f===4?[-3]:[-5.9,0,5.9])){
    const lamp=new T.PointLight(0xffc674,0,5,1.9)
    lamp.visible=false;lamp.position.set(x,3.15,1.57);g.add(lamp);lamps.push(lamp)
  }
  g.name=f+'F · '+floornames[f]
  face.name='玻璃幕墙'
  g.position.y=.42+(f-1)*step;world.add(g);floors.push({g,face,trim})
 }
 top.position.y=.42+step*4
 const shadowM=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(512,320,(c,w,h)=>{
  c.shadowColor='#15467999';c.shadowBlur=24;c.fillStyle='#28599199';c.beginPath();c.roundRect(47,33,420,258,26);c.fill()
 })})
 const shadow=plane(world,.2,-1,-.35,33,21,shadowM,0,-pi/2)
 const tags=staff.concat(boss).map((p,i)=>{
  const b=document.createElement('button');b.className='nameplate';b.textContent=p.name;b.title=p.name+' · '+p.role
  b.style.setProperty('--c',p.color);b.onclick=()=>onSelect(p.id);el.append(b)
  return {b,f:p.floor,pos:new T.Vector3(i==9?-2.6:(i%3-1)*5.926,.21+(p.floor-1)*step,i==9?4.27:4.99)}
 })
 const floorBtns=floors.map((o,i)=>{
  const b=document.createElement('button');b.className='floorTag';b.innerHTML='<b>'+(i+1)+'F</b><span>'+floornames[i+1]+'</span>'
  b.onclick=()=>onFloor(i+1);el.append(b)
  return {b,f:i+1,pos:new T.Vector3(-9.14,2.02+i*step,4.78)}
 })
 let w,h,az=.39,alt=.306,zoom=1,fl=0,names=true,closed=false,auto=false,panx=0,pany=0,tick=0,scale=1
 const shadeDraw=makeShade(renderer,world,cam)
 function render(){
  if(!w||!h)return
  const focus=fl?floors[fl-1].g.position.y+1.48:8.1
  target.set(panx*Math.cos(az),focus+pany,-panx*Math.sin(az))
  cam.position.set(Math.sin(az)*Math.cos(alt),Math.sin(alt),Math.cos(az)*Math.cos(alt)).multiplyScalar(70).add(target)
  cam.lookAt(target)
  const width=fl?Math.max(23.7,14*w/h):Math.max(32.65,26.95*w/h)
  scale=width/zoom/w
  const shift=fl?0:-.21/zoom,oy=fl?0:-.57/zoom
  cam.left=-w*scale/2+shift;cam.right=w*scale/2+shift;cam.top=h*scale/2+oy;cam.bottom=-h*scale/2+oy
  cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
  if(!auto&&!pointers.size)shadeDraw();else renderer.render(world,cam)
  function tag(item,show,isF){
    const {b,pos,f}=item, v=pos.clone().project(cam),x=(1+v.x)*w/2,y=(1-v.y)*h/2
    const sz=fl?Math.min(1,w/495):T.MathUtils.clamp(1/scale/32,.68,1.12)
    b.hidden=!show||x<0||x>w||y<0||y>h
    if(b.hidden)return
    const offset=isF?Math.max(6,x-128*sz):x
    b.style.transform='translate('+Math.round(offset)+'px,'+Math.round(y)+'px) translate('+(isF?'0':'-50%')+',-50%) scale('+sz+')'
  }
  let a=Math.cos(az)
  for(let item of tags)tag(item,names&&!closed&&(!fl||item.f==fl)&&a>.53&&alt<.83,false)
  for(let item of floorBtns)tag(item,!fl&&a>.79&&Math.sin(az)>-.18&&alt<.67&&names,true)
 }
 function resize(){
   w=el.clientWidth;h=el.clientHeight
   if(w>0&&h>0){renderer.setPixelRatio(Math.min(devicePixelRatio*1.3,2,1960/w));renderer.setSize(w,h);render()}
 }
 let pointers=new Map(),dist=0
 const ro=new ResizeObserver(resize);ro.observe(el);resize()
 const can=renderer.domElement
 can.tabIndex=0
 can.setAttribute('aria-label','凯凯集团三维总部。方向键旋转，加减缩放，Home 复位。')
 can.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault()
    az+=e.key=='ArrowLeft'?-.13:e.key=='ArrowRight'?.13:0
    alt=clamp(alt+(e.key=='ArrowUp'?.08:e.key=='ArrowDown'?-.08:0),.055,1.25)
    render()
   }else if(['+','=','-'].includes(e.key))magnify(e.key=='-'?.9:1.11)
   else if(e.key=='Home')api.reset()
 }
 let start=null
 can.addEventListener('pointerdown',e=>{start=e.button===0&&!pointers.size?[e.clientX,e.clientY]:null})
 can.addEventListener('pointerup',e=>{
  if(!start||closed||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5||Math.cos(az)<.42)return
  const r=can.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top
  const chars=staff.concat(boss)
  for(let i=0;i<chars.length;i++){
   const p=chars[i]
   if(fl&&p.floor!==fl)continue
   const v=new T.Vector3(i==9?-3.475:(i%3-1)*5.9-.357,1.58+(p.floor-1)*step,i==9?2.48:2.858).project(cam)
   if(Math.abs(x-w/2*(1+v.x))<Math.max(12,.95/scale)&&Math.abs(y-h/2*(1-v.y))<Math.max(14,1.14/scale)){onSelect(p.id);break}
  }
 })
 can.onpointerdown=e=>{can.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);dist=0;can.classList.add('grab')}
 can.onlostpointercapture=can.onpointercancel=can.onpointerup=e=>{pointers.delete(e.pointerId);can.classList.remove('grab');render()}
 can.oncontextmenu=e=>e.preventDefault()
 const clamp=T.MathUtils.clamp
 function magnify(factor){zoom=clamp(zoom*factor,.63,2.95);render()}
 can.onpointermove=e=>{
  const p=pointers.get(e.pointerId);if(!p)return
  let dx=e.clientX-p[0],dy=e.clientY-p[1]
  pointers.set(e.pointerId,[e.clientX,e.clientY])
  if(pointers.size>=2){let [[x,y],[a,b]]=[...pointers.values()],d=Math.hypot(x-a,y-b);if(dist)magnify(d/dist);dist=d;return}
  if(e.buttons===2||e.shiftKey){panx-=dx*scale;pany+=dy*scale}
  else {az-=dx*.007;alt=clamp(alt+dy*.005,.055,1.25)}
  render()
 }
 can.onwheel=e=>{e.preventDefault();magnify(Math.exp(clamp(-e.deltaY*.0011,-.23,.23)))}
 function spin(t){if(!auto)return;if(tick&&!pointers.size){az+=Math.min(t-tick,85)*.00025;render()}tick=t;requestAnimationFrame(spin)}
 const api={
  reset(){az=fl?.22:.39;alt=fl?.43:.306;zoom=1;panx=0;pany=0;render()},
  zoom:magnify,
  auto(set){auto=set;tick=0;if(auto)requestAnimationFrame(spin);else render()},
  names(set){names=set;render()},
  skin(set){closed=set;floors.forEach(({face,trim})=>{face.visible=set;trim.visible=!fl||set});render()},
  floor(n){fl=n;floors.forEach(({g,trim},i)=>{g.visible=!n||i==n-1;trim.visible=!n||closed});top.visible=base.visible=shadow.visible=!n;api.reset()},
  night(set){
   hemi.intensity=set?1.02:1.93;hemi.color.set(set?0x9dbdff:0xf4f9ff);sun.intensity=set?1.38:1.89;sun.color.set(set?0xffce90:0xfff0d5)
   light.color.set(set?0xffd064:0xfff7db);darkGlass.opacity=set?.34:.48;lamps.forEach(o=>{o.visible=set;o.intensity=set?4.6:0});render()
  },
  resize, render,view:()=>({world,cam,renderer})
 }
 return api
}

