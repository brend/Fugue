export const R = 278, DOT = 4, STEP = 60, CYCLE = STEP * 3, HZ = 100
export const moves = [
  {name:'Straight', length:84, turn:0, width:4},
  {name:'Left arc', length:84, turn:-1, width:4},
  {name:'Right arc', length:84, turn:1, width:4},
  {name:'Dash', length:128, turn:0, width:1.6},
  {name:'Sweep', length:46, turn:0, width:11},
]
export type Seed = { x:number, y:number, angle:number, age:number, gen:number, width:number }
export function field(seed:number, count=105) {
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return seed / 2**32
  }
  const dots:Seed[] = []
  while (dots.length < count) {
    const theta = random()*Math.PI*2, r = Math.sqrt(random())*R
    const x = r*Math.cos(theta), y = r*Math.sin(theta)
    if (dots.every(d => Math.hypot(x-d.x,y-d.y)>15))
      dots.push({x,y,angle:random()*Math.PI*2,age:CYCLE*4,gen:0,width:DOT})
  }
  return dots
}

export function advance(d:Seed, program:number[]) {
  const m = moves[program[Math.floor(d.age/STEP)]]
  const turn = m.turn*Math.PI/(2*STEP)
  d.angle += turn/2
  d.x += Math.cos(d.angle)*m.length/STEP
  d.y += Math.sin(d.angle)*m.length/STEP
  const r = Math.hypot(d.x,d.y)
  if (r > R) {
    const normal = Math.atan2(d.y,d.x)
    d.angle = 2*normal + Math.PI - d.angle
    d.x *= (2*R-r)/r
    d.y *= (2*R-r)/r
  }
  d.angle += turn/2
  d.width = m.width
  d.age++
}
export function touches(a:Seed,b:Seed) {
  return (a.x-b.x)**2+(a.y-b.y)**2 <= (a.width+DOT)**2
}
export class Experiment {
  dots:Seed[]
  generation = 0
  running = false
  program:number[]
  constructor(seed:number, program:number[]) {
    this.dots = field(seed)
    this.program = [...program]
  }
  wake(d:Seed, gen=1) {
    d.age = 0
    d.gen = gen
    this.generation = Math.max(this.generation,gen)
    this.running = true
  }
  tick(onWake?:(d:Seed)=>void) {
    this.running = false
    const active = this.dots.filter(d=>d.age<CYCLE)
    for (const d of this.dots) {
      if (d.age>=CYCLE && d.age<4*CYCLE) d.age++
    }
    // Newly woken particles begin moving together on the next tick.
    for (const d of active) {
      advance(d,this.program)
      for (const b of this.dots) {
        if (b.age>=4*CYCLE && touches(d,b)) {
          this.wake(b,d.gen+1)
          onWake?.(b)
        }
      }
      if (d.age<CYCLE) this.running = true
      else d.width = DOT
    }
  }
}
