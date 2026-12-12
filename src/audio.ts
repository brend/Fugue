import {R,type Seed} from './sim'

let ctx:AudioContext|undefined
let enabled=true
export function unlock() {
  if(!enabled || !window.AudioContext) return
  ctx ??= new AudioContext()
  if(ctx.state==='suspended') void ctx.resume()
}
export function toggle(){
  enabled=!enabled
  if(enabled) {unlock();click()}
  else void ctx?.suspend()
  return enabled
}
function tone(hz:number, level:number, length:number, pan:number) {
  if(!enabled || !ctx) return
  const t=ctx.currentTime, osc=ctx.createOscillator(), gain=ctx.createGain(), stereo=ctx.createStereoPanner()
  osc.frequency.value=hz
  stereo.pan.value=pan
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(level,t+.003)
  gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  osc.connect(gain).connect(stereo).connect(ctx.destination)
  osc.start(t)
  osc.stop(t+length)
}
export function click(){
  tone(750,.065,.044,0)
  tone(2260,.03,.021,0)
}
export function pluck(d:Seed){
  const step=Math.round((1-d.y/R)*7)
  const hz=196*2**(Math.floor(step/5)+[0,2,4,7,9][step%5]/12)
  const pan=d.x/R
  tone(hz,.084,.94,pan)
  tone(hz*2.01,.026,.29,pan)
  tone(hz*3.93,.017,.065,pan)
  tone(320,.037,.048,pan)
}
