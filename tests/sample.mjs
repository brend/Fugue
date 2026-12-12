import {Experiment,HZ} from '../src/sim.ts'
for(const p of [[1,0,4],[0,0,0],[1,1,1],[3,3,3],[4,4,4]]){
let times=[]
for(let i=1;i<=200;i++){
let e=new Experiment(i*7931,p);e.wake(e.dots[0]);let t=0
while(e.running && t<90*HZ){e.tick();t++}
times.push(t/HZ)
}
times.sort((a,b)=>a-b);console.log(p,times.filter(t=>t<=1.8).length,times[99],times[150],times[180],times[199])
}
