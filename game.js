export const levels = [
  { name:'Easy', life:6, speed:.78, count:.74 },
  { name:'Normal', life:4, speed:1, count:1 },
  { name:'Hard', life:3, speed:1.16, count:1.32 },
  { name:'Lunatic', life:2, speed:1.33, count:1.65 }
]
export const phases = ['星花の庭','月影の川','天環の門']
const pow = [160,168,200]
const tau = 2*Math.PI
const clamp = (v,lo,hi) => Math.min(hi, Math.max(lo,v))
const mix = (a,b,t) => a+(b-a)*t
const ease = t => t*t*(3-2*t)
const anchors = [[.5,.79],[.18,.56],[.5,.72]]
const centers = [[.5,.29],[.79,.5],[.5,.42]]

export class Flight {
  constructor(level,w,h,signal=()=>{}) {
    this.level = levels[level]
    this.signal = signal
    this.phase = 0
    this.hp = pow[0]
    this.life = this.level.life
    this.score = this.graze = this.clock = this.time = this.turn = this.shot = this.hurt = 0
    this.next = .68
    this.wave = 0
    this.bullets = []
    this.shots = []
    this.sparks = []
    this.player = {x:w*.5,y:h*.79}
    this.boss = {x:w*.5,y:h*.29}
    this.w = w
    this.h = h
    this.view = 0
    this.outcome = ''
  }

  resize(w,h) {
    for(const obj of [this.player,this.boss,...this.shots,...this.bullets,...this.sparks]){
      obj.x *= w/this.w
      obj.y *= h/this.h
    }
    if(this.turn){this.origin.x*=w/this.w; this.origin.y*=h/this.h}
    this.w = w
    this.h = h
    this.bullets.length = 0
    this.hurt = Math.max(this.hurt,.6)
    this.move(0,0)
  }

  get health() {return this.hp / pow[this.phase]}
  move(dx,dy) {
    this.player.x = clamp(this.player.x+dx,16,this.w-16)
    this.player.y = clamp(this.player.y+dy,this.h*.1+22,this.h-22)
  }

  burst(obj,n,color) {
    for(let i=0;i<n;i++){
      const a = i*tau/n
      const speed = 40+Math.random()*120
      this.sparks.push({x:obj.x,y:obj.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:.25+Math.random()*.35,color})
    }
  }

  // In the last phase, x and y describe the world position at the player's depth.
  // z measures distance behind that plane in units of camera distance.
  fire(angle,speed,color,r=5,z=0,vz=0) {
    const {x,y} = this.boss
    this.bullets.push({x:x+(x-this.w/2)*z,y:y+(y-this.h/2)*z,z,vz,
      vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),angle,color,r,near:false})
  }

  volley() {
    const {w,h,boss,player,time:t,phase,level:{count,speed}} = this
    const k = this.wave++
    const aim = Math.atan2(player.y-boss.y,player.x-boss.x)
    const base = (phase===0 ? h : w) * .194 * speed
    const ring = (n,fn) => {
      n = Math.round(n)
      for(let j=0;j<n;j++) fn(j*tau/n,j)
    }
    if(phase===0){
      if(t<7 || t>14){
        // Modulating radial speed draws a six-petal rose.
        ring(6*Math.round(9*count),a=>{
          const v = .85+.21*Math.cos(6*a)
          this.fire(a+k*.12,base*v,k%2,5.3)
        })
        this.next += .83/speed
      }else{
        ring(5*count,a=>{
          this.fire(a+.19*k,base*.84,0)
          this.fire(a-.19*k,base,2,4.7)
        })
        this.next += .182/speed
      }
      if(k%5===4) this.fire(aim,base*1.22,3,7)
    }else if(phase===1){
      if(t<9){
        const n = Math.round(11*count)
        const fan = Math.sin(k*.41)*.24
        for(let i=-n;i<=n;i++){
          const a = i/n*1.36
          this.fire(Math.PI+a+fan,base*(1+.26*Math.cos(5*a+t)),k%3,5)
        }
        this.next += .68/speed
      }else{
        // Pairs of opposing spirals draw intersecting arcs.
        ring(4*count,a=>{
          this.fire(a+k*.13,base*1.12,1,4.5)
          this.fire(a-k*.13,base*1.12,0,4.5)
        })
        this.next += .19/speed
      }
      if(k%7===0) {
        for(let i=-1;i<=1;i++) this.fire(aim+i*.24,base*1.36,3,5)
      }
    }else{
      const duration = 3.6/speed
      const z = 1.35
      const bx = boss.x+(boss.x-w/2)*z, by = boss.y+(boss.y-h/2)*z
      const shootTo = (x,y,color,r) => {
        this.fire(Math.atan2(y-by,x-bx),Math.hypot(x-bx,y-by)/duration,color,r,z,-z/duration)
      }
      const cx = mix(w/2,player.x,.78), cy = mix(h/2,player.y,.78)
      for(let i=1;i<=3;i++){
        ring(i*10*count,(a,j)=>{
          if((j+k)%7===0) return
          const radius = (i*68+12*Math.cos(5*a+k*.6))
          const b = a+k*.31
          shootTo(cx+Math.cos(b)*radius,cy+Math.sin(b)*radius,(k+i)%3,7.4)
        })
      }
      shootTo(player.x,player.y,3,10)
      this.next += 1.08/speed
    }
    if(k%2===0) this.signal('wave')
  }

  transition(dt) {
    const i=this.phase, from=anchors[i], to=anchors[i+1]
    const prev = this.view-i
    this.turn = Math.max(0,this.turn-dt)
    const f = ease(1-this.turn/2.6)
    this.view = i+f
    this.move((to[0]-from[0])*this.w*(f-prev),(to[1]-from[1])*this.h*(f-prev))
    this.boss.x = mix(this.origin.x,this.w*centers[i+1][0],f)
    this.boss.y = mix(this.origin.y,this.h*centers[i+1][1],f)
    if(!this.turn) {
      this.phase++
      this.time = this.wave = this.shot = 0
      this.next = .55
      this.hp = pow[this.phase]
      this.hurt = 1
    }
  }

  defeat() {
    this.score += 10000 + this.life*500
    this.burst(this.boss,64,3)
    this.shots.length = 0
    for(let i=0;i<this.bullets.length;i+=4) this.burst(this.bullets[i],1,this.bullets[i].color)
    this.bullets.length = 0
    if(this.phase===2) {
      this.outcome='clear'
      this.signal('clear')
    }else{
      this.life = Math.min(this.level.life,this.life+1)
      this.turn = 2.6
      this.origin = {...this.boss}
      this.signal('turn')
    }
  }

  update(dt) {
    if(this.outcome) return
    this.clock += dt
    this.hurt = Math.max(0,this.hurt-dt)
    for(let i=this.sparks.length-1;i>=0;i--){
      const s=this.sparks[i]
      s.life-=dt
      s.x+=s.vx*dt
      s.y+=s.vy*dt
      if(s.life<=0) this.sparks.splice(i,1)
    }
    if(this.turn) return this.transition(dt)
    const {player:p,boss:b,phase,w,h} = this
    const t = this.time += dt
    const side = phase===1
    b.x = w*centers[phase][0] + Math.sin(t*.83)*Math.min(w*.13,100)*(side ? .32 : 1)
    b.y = h*(centers[phase][1]+Math.sin(t*.92)*(side ? .23 : .037))
    if(t>=this.next) this.volley()
    if(t>=this.shot){
      this.shots.push({x:p.x,y:p.y,z:0})
      this.shot += .122
      this.signal('shot')
    }
    for(let i=this.shots.length-1;i>=0;i--){
      const s=this.shots[i]
      const depth = phase===2 ? 1.35:0
      const dx=b.x+(b.x-w/2)*depth-s.x, dy=b.y+(b.y-h/2)*depth-s.y
      const dz=(depth-s.z)*h*.85
      const q=Math.hypot(dx,dy,dz)
      const step = Math.max(w,h)*1.75*dt
      if(q<=step+16){
        this.shots.splice(i,1)
        this.burst(b,3,3)
        this.score+=100
        if(--this.hp<=0) return this.defeat()
      }else{
        s.x+=dx*step/q
        s.y+=dy*step/q
        s.z+=(depth-s.z)*step/q
      }
    }
    for(let i=this.bullets.length-1;i>=0;i--){
      const a=this.bullets[i]
      a.x+=a.vx*dt
      a.y+=a.vy*dt
      a.z+=a.vz*dt
      if(a.z<-.08 || a.x < -30 || a.y < -30 || a.x>w+30 || a.y>h+30){
        this.bullets.splice(i,1)
        continue
      }
      if(a.z>.064 || this.hurt) continue
      const dx=a.x-p.x+(w/2-p.x)*a.z, dy=a.y-p.y+(h/2-p.y)*a.z
      const d=dx*dx+dy*dy
      if(d<(a.r*.78+2.6)**2){
        this.hurt=2.35
        this.life--
        this.burst(p,42,0)
        this.bullets.length=0
        this.signal('hit')
        if(this.life===0) this.outcome='lost'
        break
      }
      if(!a.near && d<(a.r+15)**2){
        this.score+=250
        this.graze++
        a.near=true
        this.burst(p,4,3)
        this.signal('graze')
      }
    }
  }
}
