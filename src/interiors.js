import * as T from 'three'

// Meter-scale miniatures. Geometry is baked in floor space, in just three passes.
const PI=Math.PI, H=PI/2, {sin,cos}=Math
const matte=new T.MeshLambertMaterial({vertexColors:true})
const glow=new T.MeshBasicMaterial({vertexColors:true})
const penumbra=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,12,8), bead=new T.SphereGeometry(1,8,6)
const colors=new Map(), forms=new Map()
const ivory=0xfff8e9, white=0xfaffff, wood=0xeeb37e, oak=0xbb734a, walnut=0x713e33, brass=0xefaf49,
  graphite=0x283451, ink=0x111a35, metal=0x8b9cb7, ice=0xd7eff9, mint=0x66e3ca, blue=0x3372ed,
  coral=0xff6858, lemon=0xffcd53, lilac=0x9878fd, green=0x45b184, jade=0x20746d, lime=0x92d55d
function color(c){
  if(c?.isColor)return c
  if(!colors.has(c))colors.set(c,new T.Color(c))
  return colors.get(c)
}
const tint=(c,n)=>color(c).clone().lerp(color(white),n)
const deep=(c,n=.56)=>color(c).clone().multiplyScalar(n)
function bevel(w,h,d,r){
  const key=[w,h,d,r].join(',')
  if(forms.has(key))return forms.get(key)
  const s=[w/2,h/2,d/2],p=[],n=[],ix=[]
  r=Math.min(r,...s.map(v=>.998*v))
  const a=r>.12?[0,.58,1]:[0,1]
  const grid=s.map(v=>a.map(t=>-v+r*t).concat(a.map(t=>v-r*t).reverse()))
  const k=grid[0].length
  for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
    const u=(axis+1)%3,v=(axis+2)%3
    for(let j=0;j<k;j++)for(let i=0;i<k;i++){
      const b=[]
      b[axis]=s[axis]*side;b[u]=grid[u][i]*side;b[v]=grid[v][j]
      const f=b.map((q,m)=>Math.min(s[m]-r,Math.max(-s[m]+r,q)))
      const norm=b.map((q,m)=>q-f[m]), l=Math.hypot(...norm)
      const o=p.length/3
      if(i<k-1&&j<k-1)ix.push(o,o+1,o+k,o+k,o+1,o+k+1)
      for(let m=0;m<3;m++){p.push(f[m]+r*norm[m]/l);n.push(norm[m]/l)}
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  geo.setIndex(ix);forms.set(key,geo)
  return geo
}
function shape(key,fn){if(!forms.has(key))forms.set(key,fn());return forms.get(key)}
function studio(){
  let basis=new T.Matrix4(),layer=0
  const batches=[matte,glow,penumbra].map(mat=>({mat,p:[],n:[],c:[],ix:[]}))
  const vector=new T.Vector3(),normal=new T.Matrix3(),matrix=new T.Matrix4(),euler=new T.Euler(),rot=new T.Quaternion(),scale=new T.Vector3()
  function transform(x,y,z,yaw=0,pitch=0,roll=0,sx=1,sy=1,sz=1){
    if(yaw?.isQuaternion)rot.copy(yaw)
    else rot.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'))
    return matrix.compose(vector.set(x,y,z),rot,scale.set(sx,sy,sz)).premultiply(basis)
  }
  function place(x,y,z,yaw,build,pitch=0,roll=0){
    const saved=basis;basis=transform(x,y,z,yaw,pitch,roll).clone()
    build();basis=saved
  }
  function lit(build){layer=1;build();layer=0}
  function paint(geo,c,world){
    const {p,n,c:b,ix}=batches[layer],offset=p.length/3
    const a=geo.attributes.position,f=geo.attributes.normal,index=geo.index.array,rgb=color(c)
    normal.getNormalMatrix(world)
    for(let i=0;i<a.count;i++){
      vector.fromBufferAttribute(a,i).applyMatrix4(world)
      p.push(vector.x,vector.y,vector.z)
      vector.fromBufferAttribute(f,i).applyNormalMatrix(normal)
      n.push(vector.x,vector.y,vector.z)
      const shade=layer?1:.94+.06*vector.y
      b.push(rgb.r*shade,rgb.g*shade,rgb.b*shade)
    }
    for(let i=0;i<index.length;i++)ix.push(offset+index[i])
  }
  function box(x,y,z,w,h,d,c,r=0,yaw=0,pitch=0,roll=0){
    if(r)paint(bevel(w,h,d,r),c,transform(x,y,z,yaw,pitch,roll))
    else paint(cube,c,transform(x,y,z,yaw,pitch,roll,w,h,d))
  }
  function oval(x,y,z,w,h,d,c,roll=0,pitch=0,yaw=0){
    paint(Math.max(w,h,d)<.18?bead:ball,c,transform(x,y,z,yaw,pitch,roll,w,h,d))
  }
  function tube(x,y,z,r,h,c,ratio=1,pitch=0,roll=0,sides=12){
    const geo=shape('c'+ratio+':'+sides,()=>new T.CylinderGeometry(ratio,1,1,sides))
    paint(geo,c,transform(x,y,z,0,pitch,roll,r,h,r))
  }
  function rod(a,b,r,c){
    const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),h=v.length()
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
    paint(shape('rod',()=>new T.CylinderGeometry(1,1,1,9)),c,transform((b[0]+a[0])*.5,(b[1]+a[1])*.5,(b[2]+a[2])*.5,q,0,0,r,h,r))
  }
  function ring(x,y,z,r,t,c,yaw=0,pitch=0,roll=0,arc=2*PI){
    const geo=shape('ring'+[r,t,arc],()=>new T.TorusGeometry(r,t,6,24,arc))
    paint(geo,c,transform(x,y,z,yaw,pitch,roll))
  }
  function shadow(x,z,w,d,alpha=.22,y=.016){
    const {p,n,c,ix}=batches[2],base=p.length/3
    const sides=18
    for(let j=0;j<3;j++)for(let i=0;i<sides;i++){
      const r=[.025,.55,1][j],a=2*PI*i/sides
      vector.set(x+r*w*cos(a),y,z+r*d*sin(a)).applyMatrix4(basis)
      p.push(vector.x,vector.y,vector.z);n.push(0,1,0);c.push(.03,.025,.066,alpha*[1,.72,0][j])
      if(j===2)continue
      const o=base+sides*j+i,u=base+sides*j+(i+1)%sides
      ix.push(o,o+sides,u,u,o+sides,u+sides)
    }
  }
  function build(){
    const result=new T.Group()
    for(const {mat,p,n,c,ix} of batches){
      if(!ix.length)continue
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
      g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.length/3*2),2))
      g.setAttribute('color',new T.Float32BufferAttribute(c,mat===penumbra?4:3))
      g.setIndex(ix);g.computeBoundingSphere()
      const mesh=new T.Mesh(g,mat)
      mesh.name=mat===matte?'室内与人物':mat===glow?'显示屏':'接触阴影'
      mesh.receiveShadow=mat===matte;mesh.castShadow=false
      result.add(mesh)
    }
    return result
  }
  return {place,lit,box,oval,tube,rod,ring,shadow,build}
}

export function makeInterior(floor,mats,people){
  const {place,lit,box,oval,tube,rod,ring,shadow,build}=studio()
  const swatches=[0xff8741,0xf876b1,0x4996ff,0x3255d6,0x10bdcf,0xa568f1,0xf07c69,0x4857b9,0x30b991,0xf4bc56]
  const hairs=[0x512e34,0xed6c9f,0x234297,0x202b42,0x1b8cb6,0x834530,0xab4f33,0x192751,0x24bc93,0x252036]
  const skins=[0xffc397,0xffd1b1,0xffc39a,0xffc8a0,0xffc8a1,0xffbb89,0xffceac,0xffcca7,ivory,0xffc493]

  function head(i,a){
    const hair=hairs[i],skin=skins[i]
    if(i===8){
      box(0,0,0,1.53,1.19,1.13,white,.36)
      box(0,-.025,.38,1.38,.97,.52,graphite,.25)
      box(0,-.025,.434,1.32,.9,.47,ink,.22)
      rod([0,.5,0],[0,.776,0],.044,graphite)
      oval(0,.787,0,.117,.117,.117,a)
      for(let s of [-1,1]){
        tube(s*.758,0,0,.255,.183,a,1,0,H)
        lit(()=>box(.269*s,.027,.679,.125,.254,.044,mint,.024))
      }
      lit(()=>ring(0,-.075,.686,.12,.025,mint,0,0,PI,PI))
      return
    }
    if(i===1||i===2||i===6){
      box(0,i===1?-.025:-.24,-.16,1.55,i===1?1.25:1.58,1.12,hair,.37)
      for(const s of [-1,1])oval(.647*s,-.1,.068,.16,i===1?.49:.75,.43,hair,s*.09)
    }
    box(0,-.016,0,1.348,1.134,1.144,skin,.39)
    box(0,.15,-.135,1.474,1.082,1.15,hair,.37)
    box(0,.389,-.017,1.486,.602,1.231,i===5?a:hair,.292)
    for(const s of [-1,1]){
      oval(.66*s,-.086,.05,.135,.183,.117,skin)
      oval(.646*s,.141,.206,.11,.328,.262,hair,s*.152)
      oval(.256*s,-.076,.561,.077,.11,.044,ink)
      lit(()=>oval(.256*s+.017,-.04,.603,.024,.029,.011,white))
      oval(.398*s,-.207,.524,.087,.044,.022,0xff9079,0,0,s*.31)
      oval(.255*s,.108,.557,.086,.026,.023,deep(hair),-.075*s)
    }
    ring(0,-.204,.579,.098,.019,0x7d373d,0,0,PI+.19,PI-.38)
    if(i===0||i===1){
      for(let k=-2;k<=2;k++)oval(.226*k,.345+.009*(k%2),.424,.19,.211,.219,hair,.083*k)
      if(i===0)for(let s of [-1,1]){
        oval(s*.537,.509,-.093,.239,.215,.242,a)
        oval(s*.653,.632,-.117,.305,.292,.286,hair)
        oval(s*.694,.749,.011,.153,.046,.081,tint(hair,.085),s*.35)
        box(s*.548,.24,.508,.171,.059,.069,lemon,.022,0,0,.36*s)
      }
      else place(-.062,.59,-.025,0,()=>{
        tube(0,.009,0,.685,.098,deep(a),1.052,0,0,20)
        oval(.073,.091,-.013,.851,.249,.703,a)
        oval(.13,.325,0,.08,.062,.074,ivory)
        oval(.477,-.002,.528,.079,.082,.038,brass)
      },0,.107)
    }else{
      const direction=i===6||i===9?-1:1
      const fringe=(x,y,z,w,h,d,r)=>oval(direction*x,y,z,w,h,d,hair,r*direction)
      if(i!==5){
        fringe(-.221,.374,.439,.491,.21,.238,.41)
        fringe(.287,.399,.406,.384,.215,.228,-.574)
      }
      if(i===3||i===4||i===7){
        fringe(.097,.317,.511,.161,.227,.14,.34)
        fringe(-.346,.504,.429,.314,.177,.178,.823)
        fringe(.249,.576,.149,.493,.18,.353,-.107)
      }
      if(i===2||i===6){
        fringe(-.575,-.034,.305,.126,.425,.139,.15)
        fringe(.598,-.041,.225,.124,.476,.155,-.12)
        if(i===2){
          oval(.374,.418,-.482,.252,.246,.241,mint)
          oval(.696,.052,-.56,.303,.628,.343,hair,.377)
        }else for(let s of [-1,1])oval(.626*s,-.246,.259,.052,.075,.052,brass)
      }
    }
    if(i===2||i===3){
      const shell=i===2?white:a
      ring(0,.008,-.038,.759,.07,shell,0,0,0,PI)
      for(let s of [-1,1]){
        tube(.745*s,-.035,.015,.285,.173,ink,1,0,H)
        tube(.837*s,-.035,.015,.266,.166,shell,1,0,H)
        tube(.924*s,-.035,.015,.149,.025,i===2?a:mint,1,0,H)
      }
    }
    if(i===5){
      oval(0,.418,-.026,.882,.417,.783,a)
      tube(0,.397,-.023,.843,.185,a,.99,0,0,20)
      oval(0,.302,.563,.745,.078,.454,deep(a,.72))
      oval(0,.34,.559,.748,.068,.451,a)
      tube(0,.558,.741,.127,.114,lemon,1,H)
      oval(0,.835,-.055,.066,.039,.066,deep(a))
    }
    if(i===7){
      for(let s of [-1,1]){
        ring(.264*s,-.067,.627,.21,.029,ink)
        rod([s*.463,-.021,.625],[s*.657,.023,.222],.018,ink)
      }
      rod([-.07,-.04,.629],[.07,-.04,.629],.021,ink)
    }
  }

  function mini(i,a){
    const skin=skins[i],robot=i===8,formal=[4,6,9].includes(i)
    const jacket=i===9?ink:i===6||robot?ivory:a
    const pants=i===6?walnut:i===1?deep(a,.43):robot?a:graphite
    shadow(0,0,.92,.65,.31,.038)
    for(const s of [-1,1]){
      place(.217*s,0,.059*s,s*.167,()=>{
        box(0,.156,.073,.368,.229,.559,robot?a:formal?deep(ink):white,.09)
        box(0,.058,.081,.37,.09,.579,formal?ink:ice,.036)
        box(0,.42,-.02,.347,.546,.362,pants,.09)
        if(!formal)box(0,.265,.104,.282,.071,.114,jacket,.017)
      })
    }
    box(0,.901,0,.841,.812,.609,jacket,.17)
    if(formal){
      box(0,1.136,.276,.323,.405,.083,white,.034)
      for(const s of [-1,1])box(.226*s,1.045,.316,.18,.565,.078,deep(jacket,.81),.028,0,0,-s*.341)
      box(0,1.051,.347,.095,.34,.061,i===6?a:i===9?brass:blue,.021)
      box(0,1.191,.352,.132,.134,.07,i===6?a:i===9?brass:blue,.024,0,0,PI/4)
      box(.286,.931,.34,.147,.061,.047,ivory,.009)
    }else if(robot){
      box(0,.953,.284,.497,.312,.135,graphite,.059)
      for(let j=-1;j<2;j++)lit(()=>box(j*.131,.96,.356,.087,.142,.031,mint,.011))
    }else{
      tube(0,1.192,0,.456,.169,deep(a,.76))
      box(0,.699,.298,.568,.227,.081,deep(a,.82),.038)
      for(let s of [-1,1])rod([s*.11,1.16,.313],[s*.141,.969,.317],.017,white)
    }
    const hands=[
      [[-.547,.944,.382],[.866,1.395,.358]],
      [[-.434,.906,.399],[.563,.956,.401]],
      [[-.873,1.569,.208],[.415,.873,.46]],
      [[-.531,.82,.425],[.532,.831,.404]],
      [[-.445,.924,.439],[.447,.924,.444]],
      [[-.49,.686,.219],[.57,1.008,.392]],
      [[-.421,.947,.435],[.408,.88,.44]],
      [[-.464,.975,.497],[.456,.968,.491]],
      [[-.59,.848,.322],[1.007,1.572,.335]],
      [[-.566,.93,.365],[.614,.698,.093]]
    ][i]
    hands.forEach((hand,n)=>{
      const s=n?1:-1,start=[s*.364,1.072,.017],elbow=[s*(Math.abs(hand[0])>.71?.671:.519),hand[1]>1.29?1.074:.806,.181]
      const end=hand.map((v,m)=>elbow[m]*.21+v*.79)
      rod(start,elbow,.16,jacket);oval(...start,.161,.161,.156,jacket)
      oval(...elbow,.163,.163,.164,robot?graphite:jacket);rod(elbow,end,.148,jacket)
      oval(...hand,.15,.167,.144,robot?mint:skin)
    })
    if(i===0||i===9){
      place(-.543,.987,.499,-.13,()=>{
        tube(0,0,0,.126,.328,i===0?white:ink,1.21)
        tube(0,.165,0,.169,.044,i===0?walnut:brass)
        tube(0,.011,0,.145,.112,i===0?a:walnut,1.061)
      },-.093)
    }else if(i===1){
      oval(-.317,.893,.543,.383,.253,.055,wood,.29)
      for(let n=0;n<4;n++)oval(-.347+.231*cos(n*1.26),.91+.117*sin(n*1.26),.593,.067,.06,.022,[coral,lemon,blue,mint][n])
      rod([.453,.689,.466],[.693,1.35,.468],.041,oak)
      oval(.693,1.367,.468,.064,.115,.064,lilac,-.35)
    }else if(i===2||i===4||i===6){
      place(0,.917,.507,0,()=>{
        box(0,0,0,.815,.538,.107,i===6?a:graphite,.051)
        if(i===6)box(0,.262,-.016,.753,.069,.067,ivory,.012)
        else oval(0,0,.062,.081,.081,.021,i===2?blue:mint)
      },-.171, i===2?.13:-.081)
    }else if(i===3){
      box(0,.809,.565,.967,.298,.281,ink,.129)
      for(const s of [-1,1])tube(s*.316,.824,.695,.087,.036,s<0?mint:lemon,1,H)
    }else if(i===5){
      rod([.461,.65,.451],[.7,1.365,.449],.068,metal)
      ring(.714,1.407,.448,.133,.062,ice,0,0,2.45,4.989)
    }else if(i===7)for(const s of [-1,1]){
      box(.233*s,.958,.591,.504,.454,.057,brass,.022,-s*.333)
      box(.229*s,1.003,.539,.471,.431,.078,ivory,.021,-s*.333)
    }
    place(0,1.796,.032,[.1,.02,-.147,.113,.03,-.109,.104,-.086,.105,.06][i],()=>head(i,a),-.043,[.08,-.132,.099,-.047,.023,-.08,.036,-.098,.087,-.019][i])
  }

  function plant(x,y,z,r,c=ivory){
    place(x,y,z,0,()=>{
      shadow(0,0,r*1.6,r*1.55,.3)
      tube(0,.703*r,0,.82*r,r*1.399,c,1.22)
      tube(0,1.306*r,0,1.012*r,.23*r,c)
      tube(0,1.431*r,0,.876*r,.025*r,walnut)
      for(let j=0;j<9;j++){
        const radius=(j%3+1)*.364*r,angle=j*2.41,h=(3.89-j%3*.804)*r
        place(0,0,0,angle,()=>{
          rod([0,r,0],[radius,h,0],.043*r,jade)
          oval(radius,h,0,r*.377,r*1.162,r*.239,[green,jade,lime][(j+Math.floor(j/3))%3],-.25-.321*(j%3))
        })
      }
    })
  }
  function books(x,y,z,count,a){
    const palette=[a,ivory,lemon,blue,coral,graphite,mint]
    for(let j=0;j<count;j++){
      const xx=x+.155*j,h=.41+.05*(j*7%5),c=palette[j%7]
      box(xx,y+h/2,z,.142,h,.331,c,.012)
      box(xx,y+h*.748,z+.169,.114,.044,.014,j%7===1?oak:ivory)
    }
  }
  function folios(x,y,z,a){
    for(let j=0;j<3;j++){
      place(x,y+.104*j,z,j*.16,()=>{
        box(0,.05,0,.561,.095,.403,[a,lemon,white][j],.015)
        box(0,.05,.053,.533,.059,.319,ivory)
      })
    }
  }
  function monitor(x,y,z,i,a,scale=1){
    const s=scale
    place(x,y,z,.024,()=>{
      box(0,.03*s,0,.709*s,.061*s,.372*s,metal,.029)
      box(0,.307*s,-.016*s,.167*s,.559*s,.151*s,graphite,.021)
      box(0,.853*s,0,1.761*s,1.082*s,.153*s,ink,.063)
      box(0,.852*s,.076*s,1.674*s,.98*s,.02*s,graphite)
      // Per-department screen diagrams are emissive, including the tiny status lights.
      const rect=(u,v,w,h,c)=>box(u*s,(v+.85)*s,.102*s,w*s,h*s,.014*s,c)
      const disk=(u,v,r,c)=>tube(u*s,(v+.85)*s,.103*s,r*s,.016*s,c,1,H,0,20)
      lit(()=>{
        rect(-.01,.402,1.49,.054,deep(a,.84))
        for(let j=0;j<3;j++)disk(.532+.088*j,.41,.023,[mint,lemon,coral][j])
        if(i===0||i===1||i===2){
          rect(-.429,-.034,.535,.638,deep(a,.43))
          for(let j=0;j<4;j++)rect(.261-.038*(j%3),.186-.102*j,.769-.087*(j%3),.048,[white,ice,ice,a][j])
          rect(.086,-.277,.403,.089,mint)
          if(i===0){
            disk(-.416,.034,.19,lemon)
            for(let s of [-1,1])disk(-.406+.069*s,.073,.022,ink)
            ring(-.412*s,.851*s,.122*s,.085*s,.014*s,ink,0,0,PI+.098,PI-.196)
          }else if(i===1){
            disk(-.478,.024,.16,0xff85b6);disk(-.349,-.127,.128,lemon)
            for(let j=0;j<3;j++)rect(.422+.096*j,-.27,.071,.075,[lilac,coral,lemon][j])
          }else place(-.426*s,.826*s,.123*s,0,()=>tube(0,0,0,.175*s,.026*s,white,1,H,0,3),0,H)
        }else if(i===3||i===5){
          rect(-.64,-.022,.167,.659,deep(blue,.3))
          for(let j=0;j<8;j++){
            rect(-.413,.259-.083*j,.081,.034,[coral,ice,mint][j%3])
            const w=.28+.117*(j*7%5)
            rect(w/2-.299+(j%3)*.068,.258-.083*j,w,.043,[mint,lemon,a,ice][j%4])
          }
        }else{
          if(i===7){
            rect(-.485,-.037,.409,.629,0xcddafe)
            rect(-.485,.123,.297,.16,a)
            for(let n=0;n<3;n++)rect(-.486,-.052-n*.084,.29,.031,graphite)
            for(let j=0;j<6;j++)rect(.187-.036*(j%3),.195-.097*j,.775-.08*(j%3),.038,[ice,metal,white,mint,metal,ice][j])
          }else if(i===8){
            for(let j=0;j<4;j++){
              rect(-.581,.21-.164*j,.161,.081,ice)
              rect(-.185+.124*j,.21-.164*j,.396,.092,[mint,blue,lemon,coral][j])
              disk(.617,.21-.164*j,.044,j===3?lemon:a)
            }
          }else{
            rect(-.593,.214,.261,.111,mint);rect(-.592,.076,.248,.041,white)
            for(let j=0;j<7;j++){
              const h=[.177,.258,.231,.406,.354,.503,.631][j]
              rect(-.324+.16*j,h*.5-.345,.107,h,j%3===1?mint:a)
            }
            rect(.123,-.378,1.245,.023,metal)
          }
        }
        disk(0,-.499,.016,mint)
      })
    })
  }
  function keyboard(x,y,z){
    box(x,y+.019,z,.976,.038,.313,graphite,.018)
    for(let j=-1;j<=1;j++)for(let k=-4;k<=4;k++)box(x+.096*k,y+.047,z+.087*j,.079,.019,.067,k===4&&j===1?mint:ice)
    oval(x+.699,y+.043,z,.093,.064,.127,white)
  }
  function chair(x,z,a){
    place(x,0,z,-.34,()=>{
      shadow(0,0,.786,.675)
      tube(0,.128,0,.468,.089,graphite)
      tube(0,.333,0,.11,.366,metal)
      box(0,.617,0,.985,.233,.851,a,.113)
      box(0,1.109,-.391,1.039,1.191,.285,tint(a,.174),.138,0,-.093)
      for(const s of [-1,1])box(.49*s,.839,.026,.114,.223,.496,graphite,.045)
    })
  }
  function table(i,a){
    chair(1.045,.101,a)
    place(1.438,0,2.221,.147,()=>{
      shadow(0,0,1.728,1.143,.269,.029)
      box(0,.979,0,2.591,.169,1.397,i===6?oak:wood,.073)
      box(0,.901,0,2.411,.085,1.281,ivory,.038)
      box(.792,.484,0,.788,.847,1.173,ivory,.052)
      for(let j=0;j<3;j++){
        box(.786,.223+j*.256,.599,.716,.228,.071,j===2?tint(a,.376):white,.024)
        box(.788,.272+j*.256,.636,.214,.037,.017,metal,.008)
      }
      box(.024,.566,-.447,2.052,.611,.147,tint(a,.57),.045)
      for(let s of [-1,1]){
        box(-1.086,.488,.473*s,.129,.891,.131,graphite,.032)
        shadow(-1.086,.47*s,.279,.208,.34,.034)
      }
      box(-1.084,.073,0,.141,.09,1.161,graphite,.029)
      monitor(-.187,1.065,-.199,i,a,.942)
      keyboard(-.276,1.069,.317)
      if(i%3===0||i===4)plant(.984,1.065,-.234,.143,tint(a,.283))
      else if(i%3===1||i===2)folios(.901,1.068,-.169,a)
      else{
        box(.907,1.369,-.166,.51,.607,.772,graphite,.056)
        for(let k=0;k<3;k++)lit(()=>box(.902,1.231+k*.121,.227,.364,.027,.027,k===0?mint:a))
      }
      tube(.781,1.197,.433,.116,.263,a)
      tube(.781,1.329,.433,.091,.009,walnut)
      ring(.895,1.192,.433,.067,.021,a)
    })
  }

  function easel(a){
    for(let s of [-1,1])rod([s*.521,.044,.158],[s*.181,2.287,-.137],.049,oak)
    rod([0,.02,-.528],[0,2.267,-.12],.05,oak)
    box(0,.845,.141,1.37,.112,.24,wood,.02)
    place(0,1.56,.069,0,()=>{
      box(0,0,0,1.165,1.341,.135,ivory,.046)
      box(0,.027,.073,1.016,1.109,.016,tint(a,.668))
      tube(-.132,.131,.091,.296,.026,a,1,H,0,20)
      box(.119,-.291,.107,.704,.449,.036,lilac,.014)
      tube(.119,-.077,.105,.352,.045,lilac,1,H,0,20)
      tube(.173,.17,.134,.161,.024,lemon,1,H,0,15)
    },-.116)
  }
  function tripod(a,camera){
    for(let k=0;k<3;k++)rod([.521*sin(k*2.094),.036,.46*cos(k*2.094)],[0,1.368,0],.044,graphite)
    tube(0,1.28,0,.105,.399,metal)
    if(camera){
      box(0,1.676,0,.891,.553,.615,graphite,.117)
      box(-.183,1.974,0,.427,.133,.354,ink,.035)
      tube(.062,1.679,.369,.252,.391,ink,1,H)
      tube(.062,1.679,.563,.214,.067,metal,1,H)
      tube(.062,1.679,.589,.178,.067,0x133179,1,H)
      oval(.113,1.749,.628,.054,.037,.012,ice)
      lit(()=>oval(-.304,1.822,.306,.047,.047,.032,coral))
    }else{
      ring(0,1.858,0,.542,.084,graphite)
      lit(()=>ring(0,1.858,.06,.546,.053,0xffebb2))
      box(0,1.794,.014,.325,.556,.126,graphite,.042)
      lit(()=>box(0,1.792,.092,.286,.47,.034,a,.015))
    }
  }
  function machine(i,a){
    if(i===3){
      box(0,.984,0,1.04,1.94,.939,graphite,.098)
      for(let j=0;j<5;j++){
        box(0,.324+.322*j,.452,.853,.277,.138,ink,.024)
        lit(()=>{
          box(-.049,.335+.322*j,.533,.581,.031,.023,j%2?mint:a)
          oval(.339,.34+.322*j,.532,.035,.035,.024,j===1?coral:mint)
        })
      }
      plant(.028,1.956,0,.136,ivory)
    }else if(i===4){
      tube(0,.466,0,.416,.914,ivory,.935)
      tube(0,.912,0,.464,.094,graphite)
      tube(0,1.135,0,.106,.382,metal)
      oval(0,1.679,0,.457,.457,.457,a)
      ring(0,1.679,0,.49,.019,ice,.413,.21,.483)
      ring(0,1.679,0,.49,.02,ice,1.316,.093,.355)
      ring(0,1.679,0,.494,.021,mint,0,1.379,.188)
      ring(0,1.679,0,.592,.042,lemon,0,0,.367)
    }else{
      box(0,.312,0,1.184,.608,.921,graphite,.068)
      box(0,.636,0,1.272,.093,1.017,metal,.036)
      box(.291,.844,.102,.408,.341,.413,wood,.029)
      box(.291,.85,.103,.081,.342,.419,lemon)
      tube(-.297,.771,0,.278,.234,a)
      rod([-.297,.87,0],[-.446,1.701,0],.136,white)
      rod([-.443,1.704,0],[.222,1.552,0],.124,a)
      tube(-.446,1.701,0,.209,.377,graphite,1,H)
      tube(-.446,1.701,.191,.12,.03,lemon,1,H)
      box(.267,1.481,0,.349,.311,.343,white,.071)
      for(let s of [-1,1])rod([.28+.133*s,1.366,.036],[.28+.214*s,1.145,.036],.049,graphite)
    }
  }

  function library(x,z,a,c=wood){
    place(x,0,z,0,()=>{
      shadow(0,0,1.109,.671)
      box(0,1.35,-.271,1.566,2.676,.081,deep(c,.69))
      for(let s of [-1,1])box(.767*s,1.35,0,.09,2.7,.676,c,.03)
      for(let j=0;j<5;j++)box(0,.096+j*.626,0,1.548,.083,.617,c,.018)
      for(let j=0;j<4;j++){
        if(j===2){
          box(-.241,1.631,.046,.764,.441,.461,tint(a,.63),.038)
          box(-.236,1.688,.283,.235,.086,.029,white)
          books(.283,1.394,.085,3,coral)
        }else books(-.575,.138+j*.626,.073,[8,6,0,7][j],a)
      }
    })
  }
  function art(x,y,z,a,boss=false){
    place(x,y,z,0,()=>{
      box(0,0,0,2.776,1.534,.103,boss?brass:oak,.029)
      box(0,0,.056,2.652,1.419,.023,ivory)
      box(0,.025,.077,2.447,1.224,.031,tint(a,.517))
      tube(.512,.263,.097,.292,.027,boss?coral:lemon,1,H,0,20)
      for(let i=0;i<3;i++){
        const r=[.735,.482,.678][i],xx=[-.484,.566,.074][i]
        oval(xx,-.241-i*.072,.104+i*.022,r,.401-.022*i,.034,[deep(a),a,boss?graphite:ivory][i],.269-i*.117)
      }
      box(0,-.66,.176,2.625,.098,.022,ivory)
    })
  }
  function rear(i,a){
    library(-1.853,-3.925,a)
    art(.623,2.073,-4.266,a)
    box(.803,.499,-3.806,3.477,.925,.951,ivory,.05)
    box(.802,.967,-3.791,3.613,.118,1.058,wood,.045)
    for(let j=-1;j<=1;j++){
      const x=.814+1.093*j
      box(x,.509,-3.319,1.058,.772,.046,j===0?tint(a,.636):white,.019)
      box(x,.689,-3.282,.286,.048,.034,metal)
    }
    books(-.731,1.033,-3.674,4,a);folios(.581,1.032,-3.717,coral)
    plant(2.106,1.032,-3.719,.25)
    if(i%3===0||i===4||i===8)plant(-2.133,0,-1.447,.431,tint(a,.38))
    else{
      box(-1.881,.397,-1.462,1.426,.676,1.014,tint(a,.347),.158)
      box(-1.887,.914,-1.809,1.432,.831,.358,a,.153)
      box(-1.776,.962,-1.525,.635,.574,.226,ivory,.103,0,-.126,.192)
    }
    if(i%3!==2)for(let j=0;j<6;j++)box(2.86,1.362,-3.758+.277*j,.089,2.72,.13,wood,.027)
  }
  function bay(i,a){
    rear(i,a)
    table(i,a)
    place(-2.063,0,2.471,.312,()=>{
      shadow(0,0,.869,.719,.213,.029)
      if(i===0||i===2)tripod(a,i===2)
      if(i===1)easel(a)
      if(i>=3&&i<=5)machine(i,a)
      if(i===6||i===8)plant(0,0,0,.484,i===6?ivory:a)
      if(i===7){
        box(0,.311,0,1.228,.584,.929,ivory,.055)
        box(0,.631,0,1.303,.099,.974,wood,.033)
        books(-.442,.682,.137,7,a)
        box(0,1.312,0,1.303,.091,.974,wood,.032)
        for(let s of [-1,1])box(.564*s,.986,-.047,.083,.716,.782,oak,.023)
        folios(-.243,1.357,.172,blue);plant(.331,1.357,-.116,.176,coral)
      }
    })
    place(-.357,0,2.858,[.266,.301,.32,.288,.242,.356,.301,.211,.266][i],()=>mini(i,a))
  }
  function executive(){
    const a=swatches[9]
    art(-3.718,2.138,-4.237,a,true)
    for(const x of [-6.244,-1.128])library(x,-3.886,a,walnut)
    for(let s of [-1,1])plant(-3.728+1.417*s,0,-3.379,.408,brass)
    box(-3.72,.426,-3.782,3.022,.76,.983,walnut,.052)
    box(-3.72,.836,-3.782,3.086,.097,1.01,oak,.032)
    chair(-3.791,-.823,walnut)
    place(-3.662,0,.543,.023,()=>{
      shadow(0,0,3.148,1.617,.291)
      box(0,.601,0,4.727,1.056,1.486,walnut,.095)
      for(let j=-13;j<=13;j++)box(.164*j,.624,.746,.075,.832,.061,oak,.023)
      box(0,.17,0,4.753,.073,1.523,brass,.024)
      box(0,1.152,0,4.994,.205,1.735,walnut,.075)
      box(0,1.261,0,4.998,.036,1.737,wood,.014)
      box(0,1.294,0,3.911,.034,1.271,deep(jade),.015)
      monitor(.616,1.313,-.263,9,brass,.935)
      keyboard(.565,1.315,.373)
      folios(-1.383,1.318,.286,brass)
      tube(-1.877,1.336,-.301,.237,.079,brass)
      rod([-1.877,1.335,-.301],[-1.877,1.987,-.301],.044,brass)
      tube(-1.877,2.109,-.301,.371,.412,ivory,.599)
      plant(2.028,1.28,-.126,.195,brass)
    })
    plant(-7.425,0,1.981,.573,ivory)
    place(-3.475,0,2.479,.288,()=>mini(9,a))
    place(1.098,0,-.609,-.102,()=>{
      shadow(0,0,2.107,1.207,.226)
      box(0,.43,0,3.462,.513,1.543,oak,.161)
      box(0,.963,-.518,3.443,1.172,.54,ivory,.216)
      for(let s of [-1,1]){
        box(1.533*s,.802,.026,.352,.886,1.537,ivory,.159)
        box(.668*s,.727,.119,1.306,.298,1.18,ivory,.136)
        box(.927*s,1.123,-.041,.648,.672,.263,s<0?brass:jade,.121,0,-.076,.167*s)
      }
    })
    place(1.174,0,1.638,0,()=>{
      shadow(0,0,1.488,1.027,.237)
      tube(0,.326,0,.491,.626,walnut,.832)
      tube(0,.652,0,.975,.117,brass,1,0,0,24)
      tube(0,.736,0,.98,.084,ivory,1,0,0,24)
      folios(.294,.783,.077,a);plant(-.361,.783,-.162,.19,jade)
    })
    art(1.619,2.019,-4.132,jade)
    plant(2.336,0,-3.003,.512,wood)
  }
  if(floor===4)executive()
  else for(let k=0;k<3;k++){
    const i=(floor-1)*3+k
    const a=people?.[k]?.color || swatches[i]
    place((k-1)*5.9,0,0,0,()=>bay(i,a))
  }
  return build()
}
