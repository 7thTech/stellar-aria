import test from 'node:test'
import assert from 'node:assert/strict'
import {Flight, levels} from './game.js'

const dt=1/120
function advance(game,seconds){
  for(let i=0;i<Math.round(seconds/dt);i++) game.update(dt)
}
test('higher difficulty increases bullet count and speed, with fewer lives',()=>{
  let previous
  for(let i=0;i<levels.length;i++){
    const g=new Flight(i,400,840)
    g.volley()
    if(previous){
      assert.ok(g.life<previous.life)
      assert.ok(g.bullets.length>previous.bullets.length)
      assert.ok(g.bullets[0].vx>previous.bullets[0].vx)
    }
    previous=g
  }
})

test('a near miss scores once, and a hit clears bullets and grants immunity',()=>{
  const g=new Flight(1,400,800)
  const shot=dx=>g.bullets.push({...g.player,x:g.player.x+dx,vx:0,vy:0,z:0,vz:0,r:5})
  shot(14)
  advance(g,.1)
  assert.equal(g.graze,1)
  shot(0)
  g.update(dt)
  assert.equal(g.life,3)
  assert.equal(g.bullets.length,0)
  shot(0)
  g.update(dt)
  assert.equal(g.life,3)
})

test('a shot in the distance is harmless until it reaches the player plane',()=>{
  const g=new Flight(1,400,840)
  g.player.y=g.h/2
  g.bullets.push({...g.player,vx:0,vy:0,z:.3,vz:-1,r:7})
  advance(g,.2)
  assert.equal(g.life,4)
  advance(g,.1)
  assert.equal(g.life,3)
})
test('loss freezes gameplay',()=>{
  const g=new Flight(3,400,844)
  advance(g,80)
  assert.equal(g.outcome,'lost')
  const time=g.clock
  g.update(dt)
  assert.equal(g.clock,time)
})

for(const [w,h] of [[400,865],[735,400]]){
  test('all four levels progress through both smooth turns and finish at '+w+'×'+h,()=>{
    for(let level=0;level<4;level++){
      const g=new Flight(level,w,h)
      let max=0,turns=0
      for(let i=0;i<80/dt && !g.outcome;i++){
        const {view,turn}=g
        g.hurt=1 // Isolate progression and test the maximum possible projectile load.
        g.update(dt)
        if(!turn&&g.turn) turns++
        max=Math.max(max,g.bullets.length+g.sparks.length+g.shots.length)
        assert.ok(g.view>=view&&g.view-view<.006)
        assert.ok(g.player.x>=0&&g.player.x<=w&&g.player.y>=0&&g.player.y<=h)
      }
      assert.equal(g.outcome,'clear')
      assert.equal(g.view,2)
      assert.equal(turns,2)
      assert.ok(max<4095)
    }
  })
}

