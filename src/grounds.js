import * as T from 'three'

// All dimensions are metres. +z faces the pedestrian entrance.
export function makeGrounds() {
  const site = new T.Group()
  site.name = '总部花园'
  let group = site
  const mats = new Map(), geometries = new Map()
  const grey = 0x526878, paper = 0xfffaf0, steel = 0x385466
  const white = 0xfffdf3, teal = 0x49b69d, oak = 0xd7955e
  const pi = Math.PI, tau = 2 * pi
  const vector = (x,y,z) => new T.Vector3(x,y,z)
  let seed = 73461
  function rand() { seed = (seed*16807) % 2147483647; return seed/2147483647 }
  const cache = (key, factory) => {
    if (!geometries.has(key)) geometries.set(key, factory())
    return geometries.get(key)
  }
  function mat(c) {
    if (c.isMaterial) return c
    if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({color:c}))
    return mats.get(c)
  }
  function place(x,y,z,shape,color) {
    const o = new T.Mesh(shape, mat(color))
    o.position.set(x,y,z)
    o.receiveShadow = o.castShadow = !o.material.transparent
    group.add(o)
    return o
  }
  function local(name,x,y,z,yaw,build) {
    const last = group
    group = new T.Group()
    group.name = name
    group.position.set(x,y,z)
    group.rotation.y = yaw
    last.add(group)
    build()
    group = last
  }
  const boxGeo = new T.BoxGeometry(1,1,1)
  const box = (x,y,z,w,h,d,c) => {
    const o = place(x,y,z,boxGeo,c)
    o.scale.set(w,h,d)
    return o
  }
  // Give the small objects a soft machined bevel without dense subdivisions.
  function round(x,y,z,w,h,d,r,c,n=3) {
    const geo = cache([w,h,d,r,n].join(':'), () => {
      const g = new T.BoxGeometry(1,1,1,n,n,n)
      const { position:p,normal:b } = g.attributes
      const half = vector(w/2,h/2,d/2)
      const be = Math.min(r,w*.4999,h*.4999,d*.4999)
      const v = new T.Vector3(), inner = new T.Vector3()
      for (let i=0; i<p.count; ++i) {
        v.fromBufferAttribute(p,i)
        for (const k of ['x','y','z']) {
          inner[k] = (half[k]-be)*Math.sign(v[k])
          v[k] = Math.sign(v[k]) * Math.max(0, 1-(.5-Math.abs(v[k]))*n*2/(n-1))
        }
        v.normalize()
        b.setXYZ(i,v.x,v.y,v.z)
        v.multiplyScalar(be).add(inner)
        p.setXYZ(i,v.x,v.y,v.z)
      }
      return g
    })
    return place(x,y,z,geo,c)
  }
  const globe = new T.SphereGeometry(1,12,9)
  const leaf = new T.IcosahedronGeometry(1,1)
  const dome = new T.IcosahedronGeometry(1,2)
  const ball = (x,y,z,a,b,d,c,shape=globe) => {
    const o = place(x,y,z,shape,c)
    o.scale.set(a,b,d)
    return o
  }
  function pole(x,y,z,h,r,c,ratio=1,segments=10) {
    const g = cache('pole'+ratio+'/'+segments, () => new T.CylinderGeometry(ratio,1,1,segments))
    const o = place(x,y,z,g,c)
    o.scale.set(r,h,r)
    return o
  }
  const up = vector(0,1,0)
  function rod(a,b,r,c,ratio=1,segments=8) {
    const delta = vector(...b).sub(vector(...a))
    const o = pole((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,delta.length(),r,c,ratio,segments)
    o.quaternion.setFromUnitVectors(up,delta.normalize())
    return o
  }
  // A shared analytical falloff creates contact shadows even without shadow maps.
  const data = new Uint8Array(64*64*4)
  for (let j=0; j<64; j++) for(let i=0; i<64; i++){
    const at = (j*64+i)*4
    data[at] = data[at+1] = data[at+2] = 255
    data[at+3] = Math.round(255*Math.pow(Math.max(0, 1-((i-31.5)**2+(j-31.5)**2)/1024),1.7))
  }
  const map = new T.DataTexture(data,64,64)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const shade = new T.MeshBasicMaterial({color:0x203d55,map,transparent:true,opacity:.37,depthWrite:false})
  const plane = new T.PlaneGeometry(1,1)
  function shadow(x,z,w,d,y=.008){
    const o = place(x,y,z,plane,shade)
    o.rotation.x = -pi*.5
    o.scale.set(w,d,1)
  }
  const glow = new T.MeshLambertMaterial({color:0xfff1b8,emissive:0xffcd65,emissiveIntensity:.6})

  // A continuous chamfered plinth, inset pinstripe, and radiused road ends.
  function slab(name,half,back,front,r,bottom,top,be,c,squareFront=false) {
    const l=-half+be, rt=half-be, a=-front+be, b=-back-be
    const rad=r-be, f=squareFront ? .035 : rad
    const s=new T.Shape()
    s.moveTo(l+f,a)
    s.lineTo(rt-f,a)
    s.absarc(rt-f,a+f,f,-pi/2,0,false)
    s.lineTo(rt,b-rad)
    s.absarc(rt-rad,b-rad,rad,0,pi/2,false)
    s.lineTo(l+rad,b)
    s.absarc(l+rad,b-rad,rad,pi/2,pi,false)
    s.lineTo(l,a+f)
    s.absarc(l+f,a+f,f,pi,pi*1.5,false)
    const g=new T.ExtrudeGeometry(s,{
      depth:top-bottom-2*be,bevelEnabled:true,bevelSize:be,bevelThickness:be,
      bevelSegments:3,curveSegments:8
    })
    const o = place(0,bottom+be,0,g,c)
    o.name = name
    o.rotation.x = -pi*.5
  }
  slab('底座',13.36,-8.56,8.56,1.58,-.68,-.412,.12,0xb6cbd3)
  slab('腰线',13.31,-8.51,8.51,1.53,-.46,-.31,.04,0x267e9a)
  slab('基石',13.4,-8.6,8.6,1.62,-.36,-.144,.075,0xe6f0eb)
  slab('车道',13.368,-8.568,8.568,1.59,-.188,-.093,.026,0x536778)
  slab('花园步道',13.365,-8.565,6.21,1.58,-.119,0,.024,0xe6e4d9,true)

  for (let s of [-1,1]){
    for (let i=0;i<3;i++) box(s*(9.56+1.47*i),.001,-.91,.021,.002,13.98,0xcfd1c8)
    for (let i=0;i<9;i++) box(s*11.23,.001,-6.1+i*1.33,4.2,.002,.024,0xcfd1c8)
  }
  for (let i=-7;i<=7;i++) {
    box(i*1.26,.001,5.46,.022,.002,1.28,0xcfd1c8)
    box(i*1.26,.001,-6.65,.022,.002,3.64,0xcfd1c8)
  }
  for (const z of [5.45,-5.72,-6.84,-7.96]) box(0,.001,z,19.11,.002,.022,0xcfd1c8)
  for (let s of [-1,1]) {
    for (let k=0;k<9;k++) round(s*(2.72+k*1.25),-.022,6.158,1.232,.127,.175,.018,0xfff7e8)
    box(s*6.82,-.088,8.29,11.32,.008,.068,0xf6f0de)
    for (let k=0;k<8;k++) box(s*(1.84+k*1.46),-.088,6.515,.81,.006,.072,0xfce8a1)
    box(s*1.42,-.088,7.37,.079,.006,1.74,paper)
  }
  for (let i=-3;i<=3;i++) box(i*.312,-.088,7.37,.188,.006,1.74,paper)
  for (let i=0;i<3;i++) {
    const h=(3-i)*.126
    round(0,h*.5,4.951+i*.36,4.14+i*.21,h,.38,.026,0xd3d5cf)
    round(0,h-.024,4.966+i*.36,4.16+i*.22,.056,.393,.022,white)
  }
  function lamp(x,z,tall=false){
    const h=tall?2.28:.54
    shadow(x,z,.74,.54)
    pole(x,.088,z,.176,.128,steel,.86)
    pole(x,h/2,z,h,.064,steel,.85)
    pole(x,h,z,.082,.115,steel)
    pole(x,h+.134,z,.21,.096,glow)
    pole(x,h+.267,z,.07,.133,steel,.8)
    if(tall){
      pole(x,h+.34,z,.1,.207,grey,.25)
      pole(x,h+.414,z,.072,.044,steel,.72)
    }
  }
  for (let s of [-1,1]) {
    lamp(s*2.516,5.41)
    lamp(s*9.16,5.55,true)
    lamp(s*9.82,-4.96,true)
    lamp(s*4.5,-5.51)
    shadow(s*4.7,4.86,12,1.02)
    shadow(s*9.09,0,1.3,14)
  }

  // Layered planting, with branch forks and slightly irregular cloud crowns.
  const greens = [
    [0x348568,0x51aa73,0x75c774,0xa5db70],
    [0x238978,0x2ca882,0x47bf90,0x82d4a2],
    [0x598f4d,0x85b84d,0xa8ce54,0xc9df72],
    [0x327b71,0x429f8c,0x66b992,0x9bd490]
  ]
  function bed(x,z,w,d) {
    shadow(x,z,Math.min(w+.88,2*(13.353-Math.abs(x))),Math.min(d+.86,2*(8.553-Math.abs(z))))
    round(x,.155,z,w,.314,d,.117,0xd2d5c6)
    round(x,.3,z,w+.028,.112,d+.034,.055,white)
    round(x,.36,z,w-.202,.109,d-.2,.052,0x82b572)
  }
  function bush(x,z,r,id,y=.39){
    const a=greens[id]
    const h=r*(.69+rand()*.33)
    ball(x,y+.05,z,r,h,r*.87,a[1],leaf).rotation.y=rand()*pi
    ball(x+r*.33,y+h*.29,z+r*.125,r*.68,h*.86,r*.66,a[2],leaf)
  }
  function flower(x,y,z,color){
    ball(x,y,z,.095,.09,.09,color,leaf)
    ball(x-.08,y-.023,z+.094,.057,.056,.058,0xffebb5,leaf)
  }
  function tree(x,z,scale,id) {
    const a=greens[id], bark=0x8b6046
    local('树',x,.391,z,rand()*pi,()=>{
      group.scale.setScalar(scale)
      shadow(0,0,1.8,1.8,.036)
      rod([0,-.035,0],[.047,1.47,-.035],.17,bark,.61)
      rod([.047,1.32,-.03],[-.09,2.41,.075],.108,bark,.64)
      for(let i=0;i<5;i++){
        const angle=i*tau/5
        const dx=Math.sin(angle),dz=Math.cos(angle), ly=1.8+rand()*.49
        rod([.027,1.09+rand()*.42,0],[dx*.645,ly,dz*.645],.078,bark,.61)
        ball(dx*.56,ly+.12,dz*.56,.737,.7+rand()*.21,.718,a[i%2],dome)
        ball(dx*.58,ly+.42,dz*.58,.656,.71,.661,a[1+i%2],leaf)
      }
      ball(-.038,2.8,0,1.024,1.084,.953,a[2],dome)
      ball(-.238,3.309,.07,.725,.637,.71,a[3],dome)
    })
  }
  function cypress(x,z,h,id){
    const a=greens[id]
    pole(x,.87,z,1,.085,0x906345,.82)
    ball(x,1+h*.49,z,h*.23,h*.54,h*.226,a[1],dome)
    ball(x-.04,1+h*.68,z,h*.18,h*.42,h*.18,a[2],dome)
  }
  for(const s of [-1,1]){
    bed(s*6.838,5.396,3.535,1.008)
    round(s*6.838,.553,5.298,3.246,.409,.65,.19,0x57ac72)
    for(let i=0;i<12;i++){
      const x=s*(5.365+i*.26),z=5.513+rand()*.128
      const h=.60+rand()*.1
      ball(x,h-.072,z,.203,.18,.17,greens[i%3][2],leaf)
      if(i%3!==2) flower(x,h+.04,z+.028,[0xffa18a,0xffcf53,0xff8b65,0xfff1b9][i%4])
    }
    bed(s*11.68,-3.66,2.592,7.106)
    tree(s*11.93,-5.95,s>0?1.14:1,1)
    tree(s*11.48,-1.578,s>0?1.044:1.17,s>0?0:1)
    cypress(s*12.28,-3.05,2.19,3)
    cypress(s*11.093,-3.634,1.976,2)
    for(let k=0;k<19;k++){
      bush(s*(11.04+.591*(k%3)),-6.696+.979*Math.floor(k/3)+rand()*.4,.39+rand()*.29,(k+1)%4)
    }
    bed(s*6.95,-7.354,6.71,1.921)
    tree(s*8.873,-7.31,.899,2)
    tree(s*5.318,-7.373,.78,3)
    for(let k=0;k<9;k++) bush(s*(4.031+.708*k),-7.55+rand()*.624,.442+rand()*.24,k%3)
  }
  bed(-11.64,3.066,2.76,5.76)
  tree(-11.83,1.279,.814,2)
  tree(-11.242,4.342,1.13,0)
  cypress(-12.416,3.222,1.98,1)
  for(let k=0;k<15;k++) bush(-12.43+.72*(k%3),.79+1.046*Math.floor(k/3)+rand()*.34,.39+rand()*.26,k%4)
  bed(11.76,5.033,2.72,1.821)
  tree(11.83,5.112,.827,1)
  for(let k=0;k<7;k++) bush(10.994+.246*k,5.31+rand()*.233,.355+rand()*.15,k%3)

  // A shallow reflecting pool with two small sculptural jets.
  shadow(11.767,2.026,3.135,5.09)
  round(11.74,.138,2.036,2.725,.289,3.766,.131,0xc6d2d0)
  round(11.74,.277,2.036,2.775,.154,3.793,.069,paper)
  round(11.74,.331,2.036,2.477,.068,3.489,.034,0x289fac)
  round(11.74,.365,2.036,2.352,.027,3.375,.012,0x57d3dd)
  const ring = new T.TorusGeometry(1,.029,5,24)
  for (let i=0;i<2;i++) {
    const z=1.29+i*1.51
    for(let k=0;k<2;k++){
      const o=place(11.74,.389,z,ring,0xb2f0ed)
      o.scale.setScalar(.34+k*.258)
      o.rotation.x=-pi/2
    }
    pole(11.74,.466,z,.187,.19,steel,.67)
    pole(11.74,.763,z,.537,.068,0xb9f4f0,.52)
    for(let k=0;k<6;k++){
      const dx=Math.sin(k*pi/3), dz=Math.cos(k*pi/3)
      const p=[11.74+.183*dx,.874,z+.183*dz]
      rod([11.74,.816,z],p,.032,0xd5faf6,.82)
      rod(p,[11.74+.322*dx,.58,z+.322*dz],.026,0xabf6f5,.64)
      ball(11.74+.331*dx,.525,z+.331*dz,.046,.061,.046,white,leaf)
    }
  }

  function bench(x,z,yaw) {
    local('长椅',x,0,z,yaw,()=>{
      shadow(0,0,2.467,1.046)
      for(const s of [-1,1]){
        box(s*.698,.214,0,.084,.409,.466,steel)
        box(s*.698,.612,-.234,.083,.597,.072,steel).rotation.x=-.08
      }
      for(let i=0;i<3;i++) round(0,.434,-.16+.165*i,1.877,.075,.143,.018,oak)
      for(let i=0;i<2;i++) round(0,.635+.173*i,-.209-.016*i,1.88,.145,.059,.02,0xda9e63)
    })
  }
  for(const s of [-1,1]) {
    bench(3.947*s,5.302,0)
    bench(2.436*s,-6.861,pi)
  }
  bench(0,-7.852,pi)

  // Compact street figures with alternating steps, bags and hair styles.
  function person(x,z,yaw,coat,kind) {
    local('访客',x,.01,z,yaw,()=>{
      const skin=kind===0?0xffc499:0xffd6b1,hair=kind===2?0x956045:0x39394a
      shadow(0,0,.942,.731)
      for(const s of [-1,1]){
        rod([s*.089,.624,0],[s*.092,.132,s*.139],.081,0x34465e,.83)
        round(s*.092,.081,s*.139+.048,.162,.134,.257,.057,paper)
        rod([s*.185,.998,0],[s*.245,.655,-s*.109],.075,coat,.829)
        ball(s*.245,.631,-s*.109,.063,.085,.067,skin,leaf)
      }
      round(0,.801,0,.389,.544,.298,.125,coat)
      pole(0,1.083,0,.159,.11,skin)
      ball(0,1.34,0,.268,.279,.258,skin)
      ball(0,1.455,-.052,.285,.232,.255,hair)
      ball(-.143,1.503,.161,.162,.1,.106,hair).rotation.z=.31
      for (const s of [-1,1]) ball(s*.101,1.341,.236,.022,.033,.017,0x312d36,leaf)
      if(kind===1) {
        ball(.011,1.629,-.194,.144,.14,.134,hair)
        round(.253,.47,-.079,.123,.234,.305,.035,0xce7d4b)
      } else if(kind===2) {
        ball(0,1.406,-.219,.209,.155,.137,hair)
        round(0,.875,-.189,.323,.389,.146,.052,0xcd703b)
      } else {
        round(.256,.469,-.061,.104,.27,.421,.039,grey)
      }
    })
  }
  person(-9.712,4.33,1.08,0xffad4d,2)
  person(9.742,3.635,-.341,0xf37060,1)
  person(-1.602,5.99,.817,0x3376b2,0)
  person(9.714,-2.08,2.641,paper,0)
  person(-2.482,-5.61,-1.62,teal,1)

  // Two pocket EVs. Their glazed canopy is recessed between coloured pillars.
  function auto(x,z,paint,compact) {
    local(compact?'城市小车':'通勤车',x,-.09,z,0,()=>{
      if (compact) group.scale.set(.916,.947,.956)
      shadow(0,0,4.975,2.34)
      shadow(0,0,4.227,1.813,.011)
      const blue=0x204358,tyre=0x24313b
      round(0,.321,0,3.481,.254,1.47,.123,tyre)
      round(0,.568,0,3.671,.58,1.532,.206,paint,5)
      round(-.138,.959,0,2.403,.701,1.402,.241,blue,5)
      round(-.158,1.276,0,1.848,.207,1.25,.103,compact?0xfff8e1:paint,5)
      for(const s of [-1,1]){
        round(0,.747,.754*s,3.076,.133,.043,.021,paint)
        round(-.185,1.028,s*.682,.084,.524,.062,.022,tyre)
        round(.897,1.034,s*.639,.075,.584,.076,.036,paint).rotation.z=.574
        round(-1.172,1.019,s*.636,.089,.551,.086,.039,paint).rotation.z=-.488
        round(.679,.944,s*.782,.182,.114,.151,.053,paint)
        round(.657,.941,s*.787,.047,.081,.122,.022,blue)
        round(.047,.65,s*.764,.211,.05,.04,.017,grey)
        round(-.849,.65,s*.764,.188,.05,.04,.017,grey)
        round(1.805,.648,s*.497,.097,.145,.329,.046,glow)
        round(-1.808,.646,s*.485,.094,.163,.358,.046,0xf4523a)
        for(const w of [-1,1]){
          const x=w*1.139
          pole(x,.313,s*.728,.209,.319,tyre,1,20).rotation.x=pi/2
          pole(x,.313,s*.841,.021,.204,0xbed1cf,1,18).rotation.x=pi/2
          pole(x,.313,s*.858,.022,.118,steel,1,10).rotation.x=pi/2
          pole(x,.313,s*.875,.022,.061,paper,1,10).rotation.x=pi/2
        }
      }
      round(1.823,.449,0,.05,.149,.89,.021,tyre)
      round(1.855,.471,0,.03,.131,.408,.014,0x8fcec2)
      round(-1.846,.484,0,.03,.139,.428,.013,white)
      if(!compact) round(-.158,1.377,0,1.33,.021,.918,.01,0x477288)
    })
  }
  auto(-6.99,7.368,0xffb124,true)
  auto(6.212,7.375,0xf9fbf8,false)
  return site
}
