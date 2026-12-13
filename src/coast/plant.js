// For stationary attacks only. The character controller still owns all travel.
// Step with the front foot and roll off the rear heel as the pelvis crosses it.
import {Vector3,MathUtils} from 'three'
const {smoothstep,clamp}=MathUtils
export function plantDrive(animator,player){
 const ankle = new Vector3(), shift=new Vector3(), root=new Vector3()
 const feet={l:new Vector3(),r:new Vector3()}
 let last=null
 return function step(hit,standing) {
   if(!standing||!hit?.swing||player.speed>.27){last=null;return}
   const {elapsed:t,yaw,swing}=hit,beat=swing.contact
   if(last!==hit){
     if(t>.065)return
     last=hit;root.copy(player.feet)
     for(const s of ['l','r'])animator.bones['foot_'+s].getWorldPosition(feet[s])
   }
   const push=shift.subVectors(player.feet,root)
   const dx=Math.sin(yaw),dz=Math.cos(yaw)
   const distance=clamp(push.x*dx+push.z*dz,0,.48)
   const front=swing.side===-1?'r':'l'
   const prepare=smoothstep(t,beat-.15,beat+.034),finish=smoothstep(t,beat+.165,beat+.36)
   const back=smoothstep(t,beat+.01,beat+.235)
   const intensity=1-smoothstep(t,swing.recovery-.118,swing.recovery)
   const crouch=Math.sin(Math.PI*smoothstep(t,beat-.16,beat+.27))
   // Lower his centre of gravity so the trailing knee can bend.
   const hips=animator.bones.pelvis
   hips.getWorldPosition(ankle);ankle.y-=.059*crouch
   hips.position.copy(hips.parent.worldToLocal(ankle));hips.updateMatrixWorld(true)
   const lead=Math.min(.49,swing.drive*.17*2/Math.PI)
   for(const side of ['l','r']){
     const first=side===front
     const travel=first?MathUtils.lerp(lead*prepare,distance,finish):distance*back
     const lift=first?.096*Math.sin(Math.PI*prepare):.077*Math.sin(Math.PI*back)
     animator.bones['foot_'+side].getWorldPosition(ankle)
     shift.copy(feet[side])
     shift.x+=dx*travel;shift.z+=dz*travel
     const floor=player.ground(shift.x,shift.z,player.feet.y+.5,1.15)
     if(floor)shift.y+=clamp(floor.y-root.y,-.135,.13)
     // Hand the landing position back to the regular foot lock before
     // releasing the IK drive. Otherwise it pulls both feet back mid-recovery.
     if(t>=swing.recovery-.154 && animator.lock?.[side]){
       animator.lock[side].x=shift.x
       animator.lock[side].z=shift.z
     }
     shift.y+=lift
     shift.sub(ankle).clampLength(0,.33).multiplyScalar(intensity)
     animator.legIK(side,shift)
   }
 }
}
