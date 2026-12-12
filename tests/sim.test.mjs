import test from 'node:test'
import assert from 'node:assert/strict'
import {Experiment,advance,CYCLE,R,STEP} from '../src/sim.ts'

function particle(x=0,y=0,angle=0){
  return {x,y,angle,age:CYCLE*4,width:4,gen:0}
}
test('all 125 paths reflect inside the circle and agree with preview',()=>{
  for(let n=0;n<125;n++){
    const program=[Math.floor(n/25),Math.floor(n/5)%5,n%5]
    const game=new Experiment(123,program)
    const d=particle(R-1,0,.2)
    game.dots=[d]
    game.wake(d)
    const path={...d}
    for(let i=0;i<CYCLE;i++){
      advance(path,program)
      game.tick()
      assert.ok(Math.hypot(d.x,d.y)<=R)
      assert.deepEqual([d.x,d.y,d.angle],[path.x,path.y,path.angle])
    }
    assert.equal(game.running,false)
  }
})
test('contacts branch without changing headings or moving children early',()=>{
  const game=new Experiment(1,[0,0,0])
  const a=particle(),b=particle(8,3,1),c=particle(8,-3,2)
  game.dots=[a,b,c]
  game.wake(a)
  game.tick()
  assert.equal(a.x,84/STEP)
  assert.deepEqual([b.gen,c.gen,b.age,c.age,b.angle,c.angle],[2,2,0,0,1,2])
})
test('reactivation requires three resting cycles and preserves the landing pose',()=>{
  const game=new Experiment(2,[1,0,4])
  const a=particle()
  game.dots=[a]
  game.wake(a)
  for(let i=0;i<CYCLE;i++)game.tick()
  const {x,y,angle}=a
  assert.ok(Math.abs(angle+Math.PI/2)<1e-10)
  for(let i=0;i<3*CYCLE-2;i++)game.tick()
  const b=particle(x,y)
  game.dots.push(b)
  game.wake(b,6)
  game.tick()
  assert.equal(a.gen,1)
  game.tick()
  assert.deepEqual([a.x,a.y,a.angle,a.gen],[x,y,angle,7])
})
test('seeded replay repeats the entire activation sequence',()=>{
  function run(){
    const game=new Experiment(7931,[1,0,4])
    game.wake(game.dots[0])
    const events=[]
    for(let t=0;t<5000 && game.running;t++)game.tick(d=>events.push([t,d.gen,d.x,d.y]))
    return events
  }
  const events=run()
  assert.ok(events.length)
  assert.deepEqual(run(),events)
})
