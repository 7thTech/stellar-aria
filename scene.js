import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const tau=Math.PI*2
const clamp=t=>Math.max(0,Math.min(1,t))

// Batch the many pieces of each rigid ornament into one draw.
function ornament(draw) {
  const parts=[]
  function add(geometry,color,x=0,y=0,z=0,angle=0){
    const geo=geometry.index ? geometry.toNonIndexed() : geometry
    geo.rotateZ(angle).translate(x,y,z)
    geo.deleteAttribute('uv')
    const rgb=new T.Color(color)
    const colors=new Float32Array(geo.attributes.position.count*3)
    for(let j=0;j<colors.length;j+=3) rgb.toArray(colors,j)
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    parts.push(geo)
  }
  const ring=(r,width,color,z=0)=>add(new T.RingGeometry(r-width,r,96),color,0,0,z)
  const gem=(x,y,z,w,h,d,color,a=0)=>add(new T.OctahedronGeometry().scale(w,h,d),color,x,y,z,a)
  const box=(x,y,z,w,h,d,color,a=0)=>add(new T.BoxGeometry(w,h,d),color,x,y,z,a)
  draw({ring,gem,box})
  return new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}))
}

function guardian(){
  const gold=0xffbc61, snow=0xfff6e0
  const wheel=ornament(({ring,gem,box})=>{
    ring(54,.6,gold)
    ring(51,1.2,snow)
    ring(38,2,gold)
    ring(30,1,0xff83c8)
    for(let j=0;j<64;j++){
      const a=tau*j/64, x=-Math.sin(a),y=Math.cos(a)
      box(x*48,y*48,0,.75,j%4===0?6:2,1,gold,a)
      if(j%4) continue
      const large=j%8===0
      gem(x*38,y*38,1,large?9:5,large?28:17,4,gold,a)
      gem(x*38,y*38,3,large?7:4,large?24:14,4,large?0xa61c73:0x714add,a)
      gem(x*41,y*41,6,3,11,2,large?0xff72ad:0xafffff,a)
      gem(x*55,y*55,7,2.2,4,2,snow,a)
    }
  })
  const flower=ornament(({ring,gem})=>{
    ring(23,2,snow)
    for(let j=0;j<8;j++){
      const a=j*tau/8,x=-Math.sin(a),y=Math.cos(a)
      gem(x*18,y*18,5,9,21,6,0x8546ff,a)
      gem(x*18,y*18,8,7,18,4,0xff589a,a)
      gem(x*20,y*20,11,3,10,3,0xffdfbf,a)
    }
    gem(0,0,10,19,19,10,gold)
    gem(0,0,14,16,16,11,0x7d075c)
    gem(0,0,19,9,12,10,0xff4096)
    gem(0,0,23,5,10,9,snow)
  })
  return [wheel,flower]
}

function ship(){
  return ornament(({gem,box})=>{
    for(const sign of [-1,1]){
      const s=sign
      gem(s*11,0,0,5,17,3,0x05408f,s*.88)
      gem(s*12,1,1,4.5,16,3,0xe3ffff,s*.88)
      gem(s*15,3,3,2,12,2,0x64efff,s*.88)
      gem(s*10,-5,1,4,15,3,0xfe3862,s*.58)
      gem(s*12,-5,2,2,10,3,0xffd372,s*.58)
      gem(s*7,-8,2,2,10,2,0x78ecff,s*.18)
      box(s*7,4,2,1.4,12,1.4,0xffb948)
    }
    gem(0,2,2,7,21,5,0xfbfaff)
    gem(0,5,4,4,14,4,0x22cfff)
    gem(0,2,6,4,9,3,0x142669)
  })
}

function shrine(){
  return ornament(({box,gem})=>{
    const red=0x8e253f, dark=0x191632
    for(const s of [-1,1]){
      box(s*282,-9,0,23,468,23,red,s*-.04)
      box(s*290,-202,0,31,85,31,dark)
      box(s*289,-156,0,31,6,31,0xffbc6f)
      box(s*270,150,0,30,7,29,0xffbc6f)
      box(s*215,88,0,3,69,3,dark)
      gem(s*215,59,0,16,28,16,0xff8657)
      box(s*215,59,2,14,26,16,0xffed98)
      box(s*339,214,0,155,17,36,dark,s*.12)
      box(s*339,200,0,150,9,29,red,s*.12)
    }
    box(0,118,0,686,19,17,red)
    box(0,194,0,580,29,30,red)
    box(0,205,0,553,18,37,dark)
    box(0,157,0,38,74,9,dark)
    gem(0,157,8,11,24,3,0xe19046)
  })
}

// A camera looking down at the path turns to its side and then along its length.
function scenery(scene) {
  scene.fog=new T.FogExp2(0x10184a,.00102)
  const sky = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,uniforms:{time:{value:0},view:{value:0},aspect:{value:1}},
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`
      varying vec2 v;
      uniform float time,view,aspect;
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        vec4 a=dot(i,vec2(41.,289.))+vec4(0,41,289,330);
        vec4 b=fract(a*.1031);
        b*=b+33.33;
        b=fract(b*(b+b));
        return mix(mix(b.x,b.y,f.x),mix(b.z,b.w,f.x),f.y);
      }
      void main(){
        vec2 p=vec2(v.x*4.,v.y*5.)+vec2(view*2.+time*.035,time*.042);
        float n=noise(p)*.5+noise(p*2.)*.26+noise(p*4.)*.15+noise(p*9.)*.09;
        float glow=exp(-abs(v.y-.52+.23*sin(v.x*4.+view)+n*.35-.16)*5.);
        vec3 col=vec3(.012,.022,.105)+n*vec3(.035,.076,.18);
        col+=vec3(.05+.12*sin(view*1.57),.12,.35)*glow*n;
        col+=vec3(.07,.035,.125)*pow(v.y,5.);
        vec2 q=(v-.5)*vec2(aspect,1.);
        float side=1.-abs(view-1.);
        float r=length(q-vec2(-.16*aspect,.22));
        float moon=1.-smoothstep(.108,.109,r);
        float light=noise(q*32.)*.09+noise(q*82.)*.04;
        col+=side*vec3(.34,.56,.78)*((.29+light+.22*smoothstep(.085,.109,r))*moon+.32*exp(-8.*r));
        col+=side*vec3(.1,.28,.39)*exp(-130.*abs(r-.108));
        col+=side*vec3(.48,.2,.45)*exp(-12.*abs(q.y+.01))*n;
        // Distant light reflected in the moving river.
        float water=1.-smoothstep(-.03,.02,q.y);
        vec2 ripple=vec2(q.x*18.,(q.y+time*.1)*240.);
        float wave=noise(ripple);
        col+=side*water*vec3(.18,.22,.44)*wave*exp(-abs(q.x+.16*aspect)*10.);
        vec2 track=vec2(q.x,fract(q.y+time*.125)-.5);
        float a=atan(track.y,track.x)+time*.1;
        float l=length(track);
        float ring=1.-smoothstep(.001,.0025,abs(l-.30));
        ring+=1.-smoothstep(.0008,.002,abs(l-.33));
        ring+=step(.305,l)*step(l,.325)*smoothstep(.82,1.,cos(96.*a));
        ring+=1.-smoothstep(.001,.003,abs(l-(.22+.065*cos(8.*a))));
        col+=(1.-min(view,1.))*vec3(.11,.27,.45)*(ring*.35+.4*exp(-16.*abs(l-.30)));
        gl_FragColor=vec4(col,1.);
      }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=-10
  scene.add(sky)
  const stars=[]
  for(let j=0;j<4600;j++) stars.push((Math.random()-.5)*3800,(Math.random()-.62)*3200,-Math.random()*3600)
  const points=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0x87beff,size:2.25,transparent:true,opacity:.72,fog:false,depthWrite:false}))
  points.geometry.setAttribute('position',new T.Float32BufferAttribute(stars,3))
  scene.add(points)
  const model=shrine()
  const gates=Array.from({length:10},()=>model.clone())
  const river=ornament(({box,gem})=>{
    for(let i=0;i<38;i++){
      const s=i%2===0?-1:1,x=s*(380+Math.random()*600)
      const z=-Math.random()*360
      gem(x,-375,z,45+Math.random()*88,130+Math.random()*165,76,i%3?0x192457:0x332566)
      gem(x,-241,z,3,5,3,0x6ebdff)
    }
    for(let i=0;i<42;i++){
      box(Math.random()*660-330,-275,-Math.random()*360,.9,.6,10+Math.random()*39,0x34539a)
    }
  })
  const banks=gates.map(()=>river.clone())
  scene.add(...gates,...banks)
  return (game,rig,d)=>{
    const v=game.view,side=1-Math.abs(1-v)
    const t=game.clock
    const angle=(1-clamp(v))*1.41
    rig.rotation.set(-angle,side*Math.PI/2,Math.sin(t*.35)*.022+Math.sin(v*Math.PI)*.1,'YXZ')
    rig.position.set(0,0,d).applyQuaternion(rig.quaternion)
    sky.material.uniforms.time.value=t
    sky.material.uniforms.view.value=v
    sky.material.uniforms.aspect.value=game.w/game.h
    points.position.z=1600+Math.sin(t*.5)*130
    for(let j=0;j<10;j++){
      const z=(j*360+t*184)%3600-2150
      const flight=clamp(v-1), overhead=clamp(1-v)
      const gate=gates[j]
      gate.rotation.y=side*.8
      gate.position.set(-side*445,-overhead*460-side*145,z)
      gate.scale.setScalar(.47+flight*.53-overhead*.465)
      banks[j].position.set(-side*450,-side*130,z)
      banks[j].scale.x=.82+flight*.18
    }
  }
}

// One instanced layer for luminous bullets, trails, impact sparks and the hit point.
function particles(rig){
  const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  const pos=new T.InstancedBufferAttribute(new Float32Array(4096*4),4)
  const style=new T.InstancedBufferAttribute(new Float32Array(4096*4),4)
  geometry.setAttribute('p',pos)
  geometry.setAttribute('s',style)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`
      attribute vec4 p,s;
      varying vec2 v;
      varying vec2 data;
      void main(){
        v=position.xy*2.55;
        float a=s.x;
        vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(v.x*s.y,v.y)*p.w;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p.xyz+vec3(q,0.),1.);
        data=s.zw;
      }`,
    fragmentShader:`
      varying vec2 v;
      varying vec2 data;
      void main(){
        float r=length(v),kind=data.x;
        vec3 c=kind<.5?vec3(1.,.09,.44):kind<1.5?vec3(.08,.82,1.):kind<2.5?vec3(.68,.32,1.):vec3(1.,.68,.15);
        float core=1.-smoothstep(.42,.86,r);
        float alpha=1.-smoothstep(.9,1.06,r)+.52*exp(-r*r*.53);
        vec3 col=mix(c,vec3(1.),core*.96);
        if(kind>3.5){col=vec3(.15,1.,.73)+.6*core;alpha*=.9;}
        if(kind>4.5){
          col=r>.68?vec3(.09,.025,.23):vec3(1.);
          alpha=1.-smoothstep(1.,1.2,r);
        }
        gl_FragColor=vec4(col,clamp(alpha,0.,1.)*data.y);
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=5
  rig.add(mesh)
  return (g,d)=>{
    let i=0
    function put(o,r,a,len,c,opacity,z=0){
      pos.setXYZW(i,o.x-g.w/2,g.h/2-o.y,-d*(1+z),r)
      style.setXYZW(i++,-a,len,c,opacity)
    }
    for(const s of g.shots){
      const a=Math.atan2(s.y-g.h/2-(g.boss.y-g.h/2)*(1+s.z),s.x-g.w/2-(g.boss.x-g.w/2)*(1+s.z))
      put(s,2.45,a,7.2,4,.86,s.z)
    }
    for(const s of g.sparks) put(s,2.6,Math.atan2(s.vy,s.vx),1.6,s.color,clamp(s.life*2.8))
    for(const b of g.bullets){
      const f=clamp(1-b.z*2.8)
      put(b,b.r*(.75+.25*f),b.angle,1.32,b.color,.34+.66*f,b.z)
    }
    put(g.player,5,0,1,5,1)
    pos.clearUpdateRanges()
    style.clearUpdateRanges()
    pos.addUpdateRange(0,i*4)
    style.addUpdateRange(0,i*4)
    pos.needsUpdate=style.needsUpdate=true
    geometry.instanceCount=i
  }
}

export function createScene(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
  const scene=new T.Scene()
  const rig=new T.Group()
  const camera=new T.PerspectiveCamera(58,1,1,4800)
  rig.add(camera)
  scene.add(rig,new T.AmbientLight(0xffffff,1.55))
  const light=new T.DirectionalLight(0xfff1ef,2.1)
  light.position.set(-.5,.8,1)
  rig.add(light)
  const world=scenery(scene)
  const drawParticles=particles(rig)
  const player=ship()
  const shield=new T.Mesh(new T.RingGeometry(25,26.5,48),new T.MeshBasicMaterial({color:0x80fbff,transparent:true}))
  const [wheel,flower]=guardian()
  for(const obj of [player,shield,wheel,flower]) {
    obj.material.fog=false
    obj.material.transparent=true
    obj.material.depthTest=false
    obj.material.depthWrite=false
    obj.material.side=T.FrontSide
    obj.renderOrder=obj===wheel?1:obj===flower?2:3
    rig.add(obj)
  }
  return {
    resize(w,h){
      renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(1600000/(w*h))))
      renderer.setSize(w,h,false)
      camera.aspect=w/h
      camera.updateProjectionMatrix()
    },
    render(g){
      const d=g.h/(2*Math.tan(camera.fov*Math.PI/360))
      world(g,rig,d)
      const v=g.view,t=g.clock
      const side=1-Math.abs(1-v)
      player.position.set(g.player.x-g.w/2,g.h/2-g.player.y,-d)
      player.rotation.set(-clamp(v-1)*.78,.15*Math.sin(3*t),-side*Math.PI/2,'ZXY')
      shield.visible=g.hurt>0
      shield.position.copy(player.position)
      shield.material.opacity=.63+Math.sin(19*t)*.35
      const depth=clamp(v-1)*1.35
      wheel.material.color.setRGB(1-.65*side,1,1-.55*clamp(v-1))
      flower.material.color.setRGB(1-.58*side,1+side*1.8,1+side*1.5)
      for(const piece of [wheel,flower]){
        piece.position.set(g.boss.x-g.w/2,g.h/2-g.boss.y,-d)
        piece.position.multiplyScalar(1+depth)
        piece.scale.setScalar((1+depth*.6)*(1+.035*Math.sin(3*t)))
      }
      wheel.rotation.set(.2*Math.sin(t*1.2),.26*Math.cos(t),t*.54)
      flower.rotation.z=-t*.72
      drawParticles(g,d)
      renderer.render(scene,camera)
    }
  }
}
