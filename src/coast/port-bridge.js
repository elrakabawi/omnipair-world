import { Group, ShaderMaterial, Vector4 } from 'three'
import { sin, pi, paint } from './atelier.js'
import { cord, face, flag, ink, oak, bronze, brass, wheat, linen, navy, teal, vermilion, lathe, layers, planks } from './port-craft.js'
import { wraps, beacon, sigil } from './port-signs.js'

function mast(parts,x,y,z,dir,side) {
  const {rig:b,detail:p}=parts
  // Footed spars, broad at the shear pin, narrowing to a brass spear.
  const c=side===1?vermilion:teal
  lathe(b,x,y,z,[[-1.42,.17],[-.85,.36,ink],[-.51,.36,oak],[.19,.29,navy],[.27,.318,brass],
    [.56,.263,ink],[3.91,.176,oak],[4.01,.197,bronze],[4.15,.18,c],[4.21,.202,wheat],
    [5.29,.15,navy],[5.42,.233,brass],[5.53,.226,wheat],[5.61,.152,bronze],
    [5.72,.166,teal],[6.04,.096,navy],[6.15,.141,brass],[6.49,0,wheat]],8)
  for (const v of [.62,1.17,3.49,5.02]) wraps(p,x,y+v,z,.29-v*.024,4)
  for (const d of [-1,1]) {
    b.line(oak,[x+d*1.69,y-.08,z],[x,y+2.16,z],.11,.103,6)
    b.line(ink,[x+d*1.43,y-.11,z],[x,y-1.05,z],.148,.113,6)
  }
  const end=z+side*1.02
  b.line(oak,[x,y+4.37,z-side*.31],[x,y+4.62,end],.105,.078)
  b.line(oak,[x,y+3.64,z],[x,y+4.59,end],.076,.042,5)
  b.line(brass,[x,y+4.61,end],[x,y+3.74,end],.022,.019,4)
  beacon(b,x,y+2.76,end,1.09)
  flag(b,x,y+5.32,z,dir,c,1.37,side)
  flag(b,x,y+4.51,z,-dir,side===1?teal:vermilion,.66,side)
  sigil(p,x,y+2.82,z,'reach',1.09,navy,.227)
}

// The posts at the ends carry the load above the span. The intermediate
// uprights hang from the braided cables, with no spurious mid-sea footing.
export function bridgeArt(scene,bridge) {
  const {start,end,z,half,deck}=bridge, length=Math.abs(end-start)
  const direction=Math.sign(end-start),height=d=>deck(start+direction*d)
  const root=new Group()
  root.name='Lantern Reach footbridge'
  root.position.set(start,0,z)
  root.rotation.y=direction===1?0:pi
  scene.add(root)
  const parts=layers(root), {wood:b,rig:c,detail:p}=parts
  planks(parts,length,half,height,.369)
  const spans=2*Math.ceil(length/6.9), step=(length-.64)/spans
  const at=i=>.32+i*step
  for(let i=0;i<=spans;i++){
    const x=at(i),y=height(x)
    b.box(i%2?ink:oak,x,y-.254,0,.24,.243,half*2+.95)
    for(const s of [-1,1]){
      const edge=s*(half+.02)
      if(i!==2 && i!==spans-2) {
        lathe(c,x,y,edge,[[-.5,.096],[-.31,.154,bronze],[.84,.113,oak],[.93,.136,ink],
          [.98,.138,brass],[1.17,.114,navy],[1.21,.136,wheat],[1.24,0,bronze]],7)
        wraps(p,x,y+.62,edge,.133,3)
        if(i===0||i===spans||i%4===1)beacon(c,x,y+1.23,edge,.83)
      }
      if(i===spans)continue
      const next=at(i+1)
      b.box(i%2?'5d3441':'4f3241',x+step*.5,y-.31,edge*.83,step+.06,.339,.2)
      b.box('a65a36',x+step*.5,y-.21,edge,step+.07,.17,.16)
      // A dark strip at the gunwale and the warm scuffed inner edge.
      b.box(ink,x+step*.5,y+.023,edge*.963,step+.014,.083,.113)
      b.box(brass,x+step*.5,y+.065,edge*.951,step+.013,.014,.034)
      for(const [h,slack,r,col] of [[1.032,.14,.054,'e0a965'],[.51,.19,.024,'ab7546']]){
        cord(c,t=>[x+step*t,y+h-4*slack*t*(1-t),edge+.057*s*sin(t*pi)],7,r,col)
      }
      // Dark resistance where a fastening bears on the decking.
      const seat=s*(half-.05)
      face(p,'744042',[x-.2,y+.009,seat],[x+.17,y+.009,seat],[x+.38,y+.01,seat-.35*s],[x-.17,y+.01,seat-.27*s],[0,1,0])
      c.line(bronze,[x,y-.4,edge+s*.09],[next,y-.4,edge+s*.09],.07,.071,5)
      if(i%3===0) {
        const knot=x+step*.4
        c.petal(i%2?teal:vermilion,knot,y+.666,edge+s*.14,.103,.263,.035,[.1,.38,.17],.14)
        c.petal(wheat,knot+.09,y+.739,edge+s*.16,.044,.158,.029,[.12,.34,.38],.18)
      }
    }
  }
  const a=at(2),d=at(spans-2),span=d-a
  for(const s of [-1,1]){
    const edge=s*(half+.16)
    for(const [m,dir] of [[a,1],[d,-1]]) {
      mast(parts,m,height(m),edge,dir,s)
      const land=m-dir*(a+.63)
      cord(c,t=>[m+(land-m)*t,height(m)+5.3-4.78*t-.28*sin(t*pi),edge+s*.25*t],13,.092,'b87c44',6)
      lathe(c,land,height(m),edge+s*.25,[[-1.17,.35],[.13,.26,ink],[.27,.341,brass],[.52,.239,navy],[.74,.29,bronze],[.82,0,wheat]])
    }
    const cable=t=>[a+span*t,height(a+span*t)+5.37-3.78*4*t*(1-t),edge+s*.29*sin(t*pi)]
    cord(c,cable,70,.112,'be844d',7)
    cord(p,t=>{const [x,h,z]=cable(t);return [x,h+.087,z-s*.054]},70,.023,wheat,4)
    for(let i=3;i<spans-2;i++){
      const t=(at(i)-a)/span,[x,h,z]=cable(t)
      const y=height(x)
      c.line(i%2?'c48a55':'a67444',[x,h,z],[x,y-.43,s*(half+.18)],.037,.04,5)
      c.post(i%2?navy:ink,x,h,z,.084,.084,.303,6)
      c.post(brass,x,h+.056,z,.091,.091,.049,6)
      if(i%2===1) {
        const colour=[vermilion,teal,linen][i%3]
        flag(c,x,h-.21,z,1,colour,.35,s)
      }
    }
  }
  // Framing high above hat and sightline, leaving sea and sky open between.
  for(const x of [a,d]){
    const top=height(x)+5.28, wide=half+.14
    const point=t=>[x+.13*sin(t*pi),top-.57*4*t*(1-t),wide*(2*t-1)]
    cord(c,point,15,.047,'bf884e')
    for(let j=1;j<12;j++){
      if(Math.abs(j-6)<2)continue
      const [u,v,w]=point(j/12)
      c.petal([teal,linen,vermilion][j%3],u,v-.139,w,.034,.184,.134,[.06,0,.27],.19)
    }
  }
  const fine=parts.finish('Lantern bridge')
  // Ground shadows normally fall on the terrain (here, the sea floor).
  // Give only the deck its own contact height, sharing the paint program.
  const foot=new Vector4(0,-1e3,0,1)
  root.children[0].material=new ShaderMaterial({
    uniforms:{...paint.uniforms,shadeFoot:{value:foot}},side:paint.side,
    vertexColors:true,vertexShader:paint.vertexShader,fragmentShader:paint.fragmentShader
  })
  return {root,fine,x:(start+end)*.5,z,radius:length*.5,foot}
}
