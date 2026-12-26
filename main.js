import {Flight,levels,phases} from './game.js'
import {createScene} from './scene.js'

const $=id=>document.getElementById(id)
const canvas=$('field')
const options=[...$('levels').children]
let scene,game,level=1,state='menu',last=0,pointer,scale,audio
let sound=true, frame
const keys=new Set()
const pad=value=>String(value).padStart(8,'0')
const best=levels.map(l=>{
  try{return Number(localStorage.getItem('aria-'+l.name))||0}catch{return 0}
})
function effect(kind){
  if(kind==='hit') $('hud').animate([{background:'#ff337844'},{background:'transparent'}],350)
  if(!sound || !audio) return
  const [from,to,length,volume]={
    select:[870,1300,.12,.055],start:[380,1470,.49,.08],
    wave:[470,190,.22,.023],shot:[1500,600,.067,.012],
    graze:[2180,2980,.12,.035],hit:[188,39,.5,.15],
    turn:[290,1640,.9,.095],clear:[480,1960,1.3,.09]
  }[kind]
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  osc.type=kind==='hit'?'triangle':'sine'
  osc.frequency.setValueAtTime(from,t)
  osc.frequency.exponentialRampToValueAtTime(to,t+length)
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(volume,t+.009)
  gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  osc.connect(gain).connect(audio.destination)
  osc.start(t)
  osc.stop(t+length)
}
function unlock(){
  if(!window.AudioContext || !sound) return
  audio??=new AudioContext()
  if(audio.state==='suspended') audio.resume()
}
document.addEventListener('pointerdown',unlock)
function choose(i){
  level=i
  options.forEach((button,j)=>button.setAttribute('aria-pressed',i===j))
  $('record').textContent=pad(best[i])
  effect('select')
}
options.forEach((b,i)=>b.onclick=()=>choose(i))
choose(level)
for(let i=0;i<60;i++){
  const dot=document.createElement('i')
  dot.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*115+'%;animation-delay:-'+7*Math.random()+'s'
  $('dust').append(dot)
}
$('sound').onclick=()=>{
  sound=!sound
  $('sound').setAttribute('aria-pressed',sound)
  unlock()
  effect('select')
}
if(!document.fullscreenEnabled) $('full').style.display='none'
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('how').onclick=()=>{effect('select');$('guide').showModal()}
$('close').onclick=()=>$('guide').close()
$('dismiss').onclick=()=>$('error').close()

function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  scale=400/Math.min(w,h)
  scene.resize(w,h)
  return [w*scale,h*scale]
}
window.addEventListener('resize',()=>{
  if(state!=='menu') game.resize(...size())
})
function start(){
  unlock()
  try{scene??=createScene(canvas)}
  catch(e){ console.error(e); $('error').showModal(); return }
  $('home').hidden=true
  $('play').hidden=false
  game=new Flight(level,...size(),effect)
  $('rank').textContent=levels[level].name
  effect('start')
  resume()
}
function resume(){
  $('panel').close()
  pointer=null
  keys.clear()
  state='playing'
  last=performance.now()
  frame=requestAnimationFrame(loop)
}
function stop(result){
  cancelAnimationFrame(frame)
  state=result
  const pause=result==='paused'
  if(!pause && game.score>best[level]){
    best[level]=game.score
    try{localStorage.setItem('aria-'+game.level.name,game.score)}catch{}
  }
  $('summary').textContent=game.level.name+'　✦　'+phases[game.phase]
  $('result').textContent=pause?'一時停止':result==='clear'?'全形態撃破':'ゲームオーバー'
  $('points').textContent=pad(game.score)
  $('again').firstElementChild.textContent=pause?'再開':'もう一度'
  $('panel').showModal()
}
function pause(){
  if(state==='playing') stop('paused')
}
$('start').onclick=start
$('pause').onpointerdown=e=>{e.preventDefault();pause()}
$('pause').onclick=pause
$('again').onclick=()=>state==='paused'?resume():start()
$('panel').oncancel=e=>{e.preventDefault(); if(state==='paused')resume()}
$('back').onclick=()=>{
  state='menu'
  $('panel').close()
  $('play').hidden=true
  $('home').hidden=false
  choose(level)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('blur',pause)
window.addEventListener('keydown',e=>{
  if(e.repeat||$('guide').open||$('error').open)return
  if(state==='menu'){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') choose((level+(e.key==='ArrowLeft'?3:1))%4)
    if(e.key==='Enter' && document.activeElement===document.body) start()
  }else if(state==='playing'){
    if(e.key==='Escape'||e.code==='KeyP'){e.preventDefault(); pause()}
    keys.add(e.code)
  }else if(state==='paused'&&e.code==='KeyP') resume()
})
window.addEventListener('keyup',e=>keys.delete(e.code))
canvas.onpointerdown=e=>{
  if(state!=='playing'||pointer)return
  canvas.setPointerCapture(e.pointerId)
  pointer=e
}
canvas.onpointermove=e=>{
  if(state!=='playing'||e.pointerId!==pointer?.pointerId) return
  const gain=scale*(e.pointerType==='touch'?1.24:1)
  game.move((e.clientX-pointer.clientX)*gain,(e.clientY-pointer.clientY)*gain)
  pointer=e
}
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
  if(e.pointerId===pointer?.pointerId) pointer=null
}
const down=(a,b)=>Number(keys.has(a)||keys.has(b))
function loop(now){
  if(state!=='playing')return
  let dt=Math.min((now-last)*.001,.08)
  last=now
  const dx=down('ArrowRight','KeyD')-down('ArrowLeft','KeyA')
  const dy=down('ArrowDown','KeyS')-down('ArrowUp','KeyW')
  const speed=(keys.has('ShiftLeft')?105:280)/Math.max(1,Math.hypot(dx,dy))
  while(dt>0){
    const step=Math.min(dt,1/120)
    game.move(dx*speed*step,dy*speed*step)
    game.update(step)
    dt-=step
  }
  scene.render(game)
  const title=game.phase+(game.turn?1:0)
  if($('score').textContent!==pad(game.score)) $('score').textContent=pad(game.score)
  if($('life').textContent.length!==game.life) $('life').textContent='♥'.repeat(game.life)
  $('bar').firstElementChild.style.transform='scaleX('+game.health+')'
  const phase=['Ⅰ','Ⅱ','Ⅲ'][title]+' '+phases[title]
  const message=game.turn||game.clock<1.6 ? phases[title]+'　・　'+['縦飛行','横飛行','3D飛行'][title] : ''
  if($('phase').textContent!==phase) $('phase').textContent=phase
  if($('graze').textContent!=='Graze  '+game.graze) $('graze').textContent='Graze  '+game.graze
  if($('announce').textContent!==message) $('announce').textContent=message
  if(game.outcome) stop(game.outcome)
  else frame=requestAnimationFrame(loop)
}
