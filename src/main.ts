import {Engine, type Scene} from '@waldrumpus/orb'
import {Experiment, moves, R, CYCLE, HZ, DOT, advance, touches, type Seed} from './sim'
import * as audio from './audio'

const $ = (id:string)=>document.getElementById(id)!
const ink='#22221f', red='#dc4023', paper='#f6f2e7'
const program=[1,0,4]
const symbols=[
  'M12 21V3M5 10l7-7 7 7',
  'M20 21Q20 6 4 6M10 1L4 6l6 6',
  'M4 21Q4 6 20 6M14 1l6 5-6 6',
  'M5 11l7-7 7 7M5 20l7-7 7 7',
  'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6'
]
const descriptions=['Medium stride','Quarter turn left','Quarter turn right','Long and narrow','Short and wide']
const dials=program.map((value,i)=>{
  const button=document.createElement('button')
  button.className='dial'
  let position=value
  const ticks=Array.from({length:40},(_,t)=>
    `<path transform="rotate(${9*t} 50 50)" d="M50 2V${t%8?6:11}" stroke="${ink}" stroke-width="${t%8?.8:2}"/>`).join('')
  button.innerHTML=`<svg viewBox="0 0 100 100">${ticks}
    <circle cx="50" cy="50" r="36" fill="${ink}"/>
    <g class="rotor"><path d="M50 11V23" stroke="${red}" stroke-width="4"/></g>
    <path transform="translate(32 32) scale(1.5)" stroke="${paper}" stroke-width="2.1"/>
    </svg><span></span>`
  function draw(){
    const m=program[i]
    button.querySelector<SVGGElement>('.rotor')!.style.transform='rotate('+position*72+'deg)'
    button.querySelector('svg>path:last-child')!.setAttribute('d',symbols[m])
    button.querySelector('span')!.textContent=moves[m].name
    button.setAttribute('aria-label',`Movement ${i+1}, ${moves[m].name}. Click or scroll to turn.`)
    button.title=descriptions[m]
  }
  function turn(delta:number) {
    if(button.disabled || aiming!==null) return
    audio.unlock()
    if(game.generation) reset()
    position+=delta
    program[i]=(position%5+5)%5
    audio.click()
    draw()
  }
  button.onclick=()=>turn(1)
  button.onkeydown=e=>{
    if(['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(e.key)){
      e.preventDefault()
      turn(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)
    }
  }
  let last=-Infinity
  button.addEventListener('wheel',e=>{
    if(button.disabled) return
    e.preventDefault()
    if(e.timeStamp-last>145 && e.deltaY){
      last=e.timeStamp
      turn(Math.sign(e.deltaY))
    }
  },{passive:false})
  draw()
  $('dials').append(button)
  return button
})
$('key').innerHTML=moves.map((m,i)=>`<div><svg viewBox="0 0 24 24"><path d="${symbols[i]}"/></svg><strong>${m.name}</strong> ${descriptions[i]}</div>`).join('')

let seed=crypto.getRandomValues(new Uint32Array(1))[0]
let game=new Experiment(seed,program)
let best=0
try {best=Number(localStorage.getItem('fugue.v1.best'))||0} catch {}
let aiming:number|null=null, selected:Seed|undefined, heading=0
let elapsed=0
let trails:{x:number,y:number,life:number,dot:Seed}[]=[]
// A fixed-size print keeps even an endless performance bounded in memory.
const print=document.createElement('canvas')
print.width=print.height=624*2
const pen=print.getContext('2d')!
pen.setTransform(2,0,0,2,624,624)
pen.strokeStyle=red
pen.lineWidth=1.45
pen.lineCap='round'
let reveal=0
const format=(n:number)=>String(n).padStart(4,'0')
function counters(){
  $('gen').textContent=format(game.generation)
  if(game.generation>best){
    best=game.generation
    try {localStorage.setItem('fugue.v1.best',String(best))}catch{}
  }
  $('best').textContent=format(best)
}
function status(){
  counters()
  dials.forEach(d=>d.disabled=game.running)
  $('status').textContent=game.running?'Playing':game.generation?'Finished':'Ready'
  $('hint').textContent=game.running?'Hold Space to fast-forward':game.generation?'Reset to try again or turn a dial to remix.':'Drag from a particle to aim. Release to play.'
}
function reset(){
  game=new Experiment(seed,program)
  selected=undefined
  aiming=null
  elapsed=0
  trails=[]
  reveal=0
  pen.clearRect(-312,-312,624,624)
  status()
}
$('reset').onclick=()=>{audio.unlock();audio.click();reset()}
$('reseed').onclick=()=>{seed=crypto.getRandomValues(new Uint32Array(1))[0];$('reset').click()}
$('sound').onclick=()=>{
  const on=audio.toggle()
  $('sound').setAttribute('aria-pressed',String(on))
  $('sound').querySelector('span')!.textContent=on?'Sound on':'Sound off'
  $('waves').setAttribute('d',on?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6')
}
const help=document.querySelector('dialog')!
$('help').onclick=()=>help.showModal()
$('close').onclick=()=>help.close()

type Context=CanvasRenderingContext2D
function circle(c:Context,x:number,y:number,r:number,fill?:string){
  c.beginPath()
  c.arc(x,y,r,0,Math.PI*2)
  if(fill){c.fillStyle=fill;c.fill()}else c.stroke()
}
function rim(c:Context){
  c.strokeStyle=ink
  c.lineWidth=1.6
  circle(c,0,0,R+DOT+2)
  c.save()
  for(let i=0;i<180;i++){
    c.lineWidth=i%15===0?2:i%5===0?1.2:.65
    c.beginPath()
    c.moveTo(0,-290)
    c.lineTo(0,i%15===0?-306:i%5===0?-301:-296)
    c.stroke()
    c.rotate(Math.PI/90)
  }
  c.restore()
  c.fillStyle=red
  c.beginPath()
  c.moveTo(0,-287);c.lineTo(-6,-306);c.lineTo(6,-306);c.fill()
}
function preview(c:Context,origin:Seed){
  const p={...origin,angle:heading,age:0}
  const targets=new Set<Seed>()
  c.strokeStyle=red
  c.lineWidth=1.8
  c.setLineDash([2,4])
  c.beginPath()
  c.moveTo(p.x,p.y)
  while(p.age<CYCLE){
    advance(p,program)
    c.lineTo(p.x,p.y)
    for(const d of game.dots) if(d!==origin && touches(p,d))targets.add(d)
  }
  c.stroke()
  c.setLineDash([])
  for(const d of [origin,...targets])circle(c,d.x,d.y,10)
  circle(c,p.x,p.y,3,red)
}
const scene:Scene={
  update(dt,keyboard){
    if(game.generation && !game.running && !help.open)reveal=Math.min(1,reveal+dt)
    if(help.open || (!game.running && !trails.length))return
    elapsed+=dt*HZ*(keyboard?.isDown('Space')?4:1)
    while(elapsed>=1){
      elapsed--
      trails=trails.filter(p=>--p.life>0)
      if(!game.running)continue
      const gen=game.generation
      const start=trails.length
      for(const d of game.dots)if(d.age<CYCLE)trails.push({x:d.x,y:d.y,life:110,dot:d})
      game.tick(audio.pluck)
      pen.beginPath()
      for(let i=start;i<trails.length;i++){
        const p=trails[i]
        pen.moveTo(p.x,p.y)
        pen.lineTo(p.dot.x,p.dot.y)
      }
      pen.stroke()
      if(game.generation!==gen)counters()
      if(!game.running)status()
    }
  },
  onKeyDown(e){
    if(e.code==='Space')e.preventDefault()
    if(e.key==='Escape'){aiming=null;selected=undefined}
  },
  render(c){
    c.clearRect(0,0,624,624)
    c.translate(312,312)
    rim(c)
    c.save()
    c.clip(new Path2D(`M-284 0a284 284 0 1 1 568 0a284 284 0 1 1-568 0`))
    if(game.generation){
      c.globalAlpha=.16+.44*reveal
      c.drawImage(print,-312,-312,624,624)
    }
    for(const p of trails){
      c.globalAlpha=p.life/180
      circle(c,p.x,p.y,1.3,red)
    }
    c.globalAlpha=1
    if(selected)preview(c,selected)
    for(const d of game.dots){
      const live=d.age<CYCLE
      const color=live||d===selected?red:ink
      c.globalAlpha=live?1:Math.min(1,.15+.85*(d.age-CYCLE)/(3*CYCLE))
      c.globalAlpha*=1-.86*reveal
      const a=d===selected?heading:d.angle
      c.strokeStyle=color
      c.lineWidth=1.4
      c.beginPath()
      c.moveTo(d.x,d.y)
      c.lineTo(d.x+Math.cos(a)*(d.width+5),d.y+Math.sin(a)*(d.width+5))
      c.stroke()
      circle(c,d.x,d.y,d.width,color)
      if(live && d.age<25){
        c.globalAlpha=1-d.age/25
        circle(c,d.x,d.y,6+d.age*.55)
      }
    }
    c.restore()
  }
}
const engine=new Engine(624,624,scene,'Fugue particle field')
const canvas=engine.viewport
function point(e:PointerEvent){
  const rect=canvas.getBoundingClientRect()
  return {x:(e.clientX-rect.left)*624/rect.width-312,y:(e.clientY-rect.top)*624/rect.height-312}
}
function aim(e:PointerEvent){
  if(game.generation)return
  const {x,y}=point(e)
  if(aiming===null){
    selected=undefined
    let dist=32
    for(const d of game.dots){
      const r=Math.hypot(x-d.x,y-d.y)
      if(r<dist){selected=d;dist=r;heading=d.angle}
    }
  }else if(selected && aiming===e.pointerId && Math.hypot(y-selected.y,x-selected.x)>3)
    heading=Math.atan2(y-selected.y,x-selected.x)
}
canvas.onpointermove=aim
canvas.onpointerleave=()=>{if(aiming===null)selected=undefined}
canvas.onpointerdown=e=>{
  if(e.button!==0 || game.generation || aiming!==null)return
  aim(e)
  if(!selected)return
  audio.unlock()
  canvas.focus({preventScroll:true})
  canvas.setPointerCapture(e.pointerId)
  aiming=e.pointerId
}
canvas.onpointerup=e=>{
  if(aiming!==e.pointerId || !selected)return
  aim(e)
  selected.angle=heading
  game.program=[...program]
  game.wake(selected)
  audio.pluck(selected)
  aiming=null
  selected=undefined
  status()
}
canvas.onlostpointercapture=e=>{
  if(aiming===e.pointerId){aiming=null;selected=undefined}
}
status()
engine.start()
