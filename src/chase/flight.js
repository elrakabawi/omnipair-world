// Distances in the moving flight frame. Every pulse is committed to the
// position shown by its warning, so a last-second change of course works.
const {sin,cos,PI,exp,hypot}=Math
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
export const FULL=78,HEARTS=5,LIMIT=55,COOL=1.65
const cuts=['Dawn cut','Crosswind','Sunbreak']
const arcs=[[0,.8],[3.9,1.94],[-3.4,-1.44],[-4.3,1.8],[3.3,-1.6],[.3,2.2],[-4,-1.32],[4.25,1.47],[0,-1.88]]
export function createFlight(play,burst){
  const s={}
  function reset(mode='ready'){
    Object.assign(s,{mode,time:0,age:0,x:0,y:0,vx:0,vy:0,ex:0,ey:.8,ez:14,dist:0,
      speed:26,gap:14,life:HEARTS,enemy:FULL,combo:0,step:0,best:0,score:0,
      strike:0,dash:0,charge:0,hurt:0,impact:0,rumble:0,bank:0,dir:0,flash:0,
      reach:false,notice:'',noticeTime:0,tag:'',tagTime:0,shot:null,next:2.46,
      trail:0,parries:0,moves:[],buffer:0,seals:0,lock:0,block:0,unlock:0,breaks:0,shake:0,death:0})
  }
  function title(text,d=.72){s.notice=text;s.noticeTime=d}
  function finish(won){
    s.mode=won?'won':'lost';s.age=0;s.shot=null;s.strike=0;s.tagTime=s.noticeTime=0
    if(won){
      s.score+=Math.round((LIMIT-s.time)*20)+s.life*125
      burst(s.ex,s.ey+.88,-s.ez,3)
    }else burst(s.x,s.y,0,2)
    play(s.mode)
  }
  function strike(x,y){
    if(s.strike>.045||s.mode!=='play')return
    s.buffer=0
    const vertical=Math.abs(y)>=Math.abs(x)&&y!==0
    const side=vertical?Math.sign(y)*2:Math.sign(x)
    const angle=side||((s.combo%2)?-1:1)
    s.dir=angle
    const step=s.combo%3
    s.step=step
    s.strike=step===2?.44:.32
    play('cut',step)
    const dx=s.ex-s.x,dy=s.ey-s.y
    const d=hypot(dx,dy)
    const toward=side===0?0:vertical?Math.sign(side)*dy:side*dx
    // A deliberate stroke into the turn can catch the escaping wingtip.
    if(s.ez>10.9||d>2.88+clamp(toward*.43,0,1.43)){
      if(s.tagTime<=0)title(s.ez>10.9?'Dash closer':'Steer toward the crown',.38)
      return
    }
    if(s.lock&&side!==s.lock){
      if(s.block<=0)play('guard')
      s.block=.18
      return
    }
    const through=s.lock!==0
    if(through){
      s.lock=0;s.seals++;s.unlock=.58;s.charge=0;s.score+=500
    }
    const directed=side!==0&&toward>=-.78
    const chain=step===2
    const power=[2,3,5][step]+(directed?1:0)
    const floor=[52,26,0][s.seals]
    s.enemy=Math.max(floor,s.enemy-power)
    if(s.enemy===floor&&floor>0){
      s.lock=s.seals===0?2:-2
      s.gap=15.9;s.charge=0
      play('seal',s.seals)
    }
    s.combo++;s.best=Math.max(s.combo,s.best);s.trail=2.26
    s.score+=power*65+Math.min(12,s.combo)*20
    s.tag=side===-2?'Falling star':side===2?'Skyward':chain?'Sunbreak':cuts[step]
    if(!s.moves.includes(s.tag))s.moves.push(s.tag)
    s.tagTime=.56;s.noticeTime=0
    s.impact=.28;s.flash=.17;s.shake=chain?.28:.16
    s.x+=dx*.22;s.y+=dy*.22
    s.charge=Math.max(0,s.charge-(directed?.34:.14))
    if(chain){
      s.gap=clamp(s.gap+9,14,17)
      s.charge=0;s.breaks++
      title('Dash restored',.82)
    }
    if(through)title((side===2?'Skyward':'Falling star')+'  +500',.88)
    burst(s.ex,s.ey+.88,-s.ez,through||chain?2:1)
    if(through)play('unseal',side)
    else play('hit',step)
    if(!s.enemy)finish(true)
  }
  function dash(){
    if(s.mode!=='play'||s.charge>.005)return
    s.charge=COOL;s.dash=.46
    s.gap=Math.max(4.65,s.gap-8.6)
    s.shake=.09;s.noticeTime=0
    play('dash')
    burst(s.x,s.y,0,0)
  }
  function step(dt,held){
    s.age+=dt
    for(const k of ['shake','flash','impact','rumble','tagTime','noticeTime','block','unlock','dash','strike','charge','hurt','buffer','trail'])s[k]=Math.max(0,s[k]-dt)
    if(s.mode!=='play'){
      const ready=s.mode==='ready'
      if(ready){s.ex=3.6+.65*sin(s.age*.8);s.ey=1.25+.48*sin(s.age*1.4);s.ez=9}
      s.dist+=dt*(ready?7:Math.max(5,30-s.age*10))
      if(s.mode==='won'){s.death+=dt;s.y+=(1-s.y)*(1-exp(-dt*2))}
      return
    }
    s.time+=dt
    if(s.time>=LIMIT)return finish(false)
    if(!s.trail)s.combo=0
    const {x,y}=held,n=Math.max(1,hypot(x,y))
    const boost=s.dash/.46
    const response=1-exp(-dt*18)
    s.vx+=((9.23+boost*8)*x/n-s.vx)*response
    s.vy+=((7.9+boost*5)*y/n-s.vy)*response
    s.x=clamp(s.x+s.vx*dt,-6.55,6.55)
    s.y=clamp(s.y+s.vy*dt,-3.35,3.35)
    s.bank+=(-.049*s.vx-s.bank)*(1-exp(-dt*11))
    s.speed=26+7*(1-s.enemy/FULL)+boost*64
    s.dist+=s.speed*dt
    s.gap=Math.min(17.4,s.gap+(1.18+.48*(1-s.enemy/FULL))*dt)
    s.ez+=(s.gap-s.ez)*(1-exp(-dt*(s.ez>s.gap?12:6)))
    const rage=1-s.enemy/FULL
    const t=s.time/2.83
    const j=Math.floor(t),a=arcs[j%arcs.length],b=arcs[(j+1)%arcs.length]
    const w=clamp((t-j-.48)/.52,0,1),q=w*w*(3-2*w)
    s.ex=a[0]+(b[0]-a[0])*q+.47*sin(s.time*2.28)
    s.ey=a[1]+(b[1]-a[1])*q+.35*cos(s.time*2.83)
    if(s.time>=s.next&&!s.shot){
      s.shot={x:s.x,y:s.y,ax:s.ex,ay:s.ey,az:-s.ez,life:1.24-.27*rage,total:1.24-.27*rage}
      play('threat')
      s.next+=3.14-.71*rage
    }
    if(s.shot){
      const p=s.shot
      p.life-=dt
      if(p.life<=0){
        const d=hypot(s.x-p.x,s.y-p.y)
        if(d<1.79&&s.dash<.045){
          s.life--;s.hurt=.68;s.shake=.34;s.combo=0;s.gap=Math.min(17,s.gap+3.54)
          burst(s.x,s.y,0,-1);play('hurt')
          if(!s.life)return finish(false)
        }else if(d<1.8&&s.dash>.04){
          s.score+=380;s.charge=0;s.parries++
          title('Perfect slip  +380',.9);play('parry');burst(s.x,s.y,0,1)
        }
        s.shot=null
      }
    }
    s.reach=s.ez<=10.9&&hypot(s.x-s.ex,s.y-s.ey)<2.88
    if(held.fire||s.buffer>0)strike(x,y)
  }
  reset()
  return {s,reset,step,dash,queue(){if(s.mode==='play')s.buffer=.21}}
}
