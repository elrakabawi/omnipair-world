// Small outline studies of the actual waymarks. These are sights above
// the waterline, never solutions, individual puzzle sites or inventory.
const etch={
 reach:[
  'M-9 9V1H9V9ZM-13 1Q-4 -2 0 -7Q4 -2 13 1ZM-6 -4V-9H6V-4ZM-10 -9Q-2 -11 0 -16Q2 -11 10 -9Z',
  'M-12 10H12M-4 9V3H4V9M0 -16V-20M-9 6H-12M9 6H12'
 ],
 coral:[
  'M-4 9Q-20 0 -12 -7Q-9 -13 -5 -10Q-1 -16 3 -11Q10 -13 12 -7Q19 -1 4 9Z',
  'M-5 9L-9 11H9L5 9M-9 -8L-3 3M-4 -9L-1 2M3 -9L2 2M10 -7L4 4M-3 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0'
 ],
 kites:[
  'M-11 -6L0 -15L11 -6L1 6Z',
  'M-11 -6H11M0 -15L1 6Q-1 15 -10 12Q-13 11 -14 16M-2 6L4 10L4 6L-2 10Z'
 ],
 bells:[
  'M-11 5Q-7 3 -7 -4Q-7 -13 0 -13Q7 -13 7 -4Q7 3 11 5V8H-11Z',
  'M-3 8Q0 14 3 8M0 -13V-17M-11 5H11M-5 -6Q-4 -10 -2 -10M-13 -6Q-16 -1 -14 2M13 -6Q16 -1 14 2'
 ],
 lagoon:[
  'M6 -14A14 14 0 1 0 12 9Q-10 7 6 -14Z',
  'M8 -10L9 -5L13 -4L9 -3L8 2L7 -3L3 -4L7 -5ZM-16 14Q-12 12 -6 14T6 14T16 14'
 ],
 start:[
  'M-10 9V-3L0 -11L10 -3V9ZM-13 -3L0 -14L13 -3L11 -2L0 -11L-11 -2Z',
  'M-13 9H13M-2 9V1H2V9M-7 2H-5M5 2H7M6 -9V-13H9V-6'
 ]
}
const palettes={reach:'#db6a3c',coral:'#d46b63',kites:'#14718f',bells:'#dfa644',lagoon:'#447797',start:'#b97043'}
let cuts
export function waymark(g,p,x,y,scale,mini=false){
 const id=p.id
 if(!(id in etch))return false
 cuts??=Object.fromEntries(Object.entries(etch).map(([k,paths])=>[k,paths.map(d=>new Path2D(d))]))
 const [shape,detail]=cuts[id]
 g.save();g.translate(x,y);g.rotate(id==='kites'?.21:-.036);g.scale(scale,scale)
 g.lineJoin=g.lineCap='round'
 g.strokeStyle='#fcebb8';g.lineWidth=mini?5:4.5;g.stroke(detail);g.stroke(shape)
 g.fillStyle=palettes[id];g.fill(shape)
 g.strokeStyle='#332537';g.lineWidth=mini?2.5:1.45;g.stroke(shape)
 g.lineWidth=mini?1.9:1.1;g.stroke(detail)
 if(p.solved){
   g.beginPath();g.arc(11,10,6.5,0,Math.PI*2);g.fillStyle='#135751';g.fill();g.strokeStyle='#ffe8b4';g.stroke()
   g.beginPath();g.moveTo(8,10);g.lineTo(10,12);g.lineTo(14,7);g.lineWidth=2;g.stroke()
 }
 g.restore()
 return true
}

// Tree groups are anchored to the stands planted by the landscape artist.
// Place these beneath the type and omit them entirely in the pocket compass.
export function copse(g,id,x,y,s){
 const pine=id==='bells',willow=id==='lagoon',fan=id==='coral'
 const ink=pine?'#243849':id==='reach'?'#823e26':'#34534a'
 const fill={reach:'#cc6236',lagoon:'#7ca676',kites:'#bea251',coral:'#c4574b',bells:'#56726b'}[id]
 g.save();g.translate(x,y);g.scale(s,s);g.lineJoin=g.lineCap='round'
 g.lineWidth=1.2;g.strokeStyle=ink;g.fillStyle=fill
 g.beginPath();g.moveTo(-10,1);g.quadraticCurveTo(-6,-1,8,1);g.moveTo(-7,3);g.lineTo(2,3);g.stroke()
 for(const [offset,h] of [[-5,.72],[5,.84],[0,1.15]]){
   g.save();g.translate(offset,0);g.scale(h,h)
   g.beginPath();g.moveTo(0,0);g.lineTo(0,-8);g.stroke()
   if(fan){
     g.strokeStyle=fill;g.lineWidth=2
     g.beginPath();g.moveTo(0,-1);g.lineTo(-4,-7);g.lineTo(-4,-11)
     g.moveTo(-3,-6);g.lineTo(2,-10);g.lineTo(1,-13)
     g.moveTo(0,-3);g.lineTo(4,-6);g.lineTo(5,-9);g.stroke()
   }else{
     g.beginPath()
     if(pine){
       g.moveTo(0,-18);g.lineTo(-3,-10);g.lineTo(-1.5,-10);g.lineTo(-5,-4);g.lineTo(5,-4);g.lineTo(1.5,-10);g.lineTo(3,-10);g.closePath()
     }else{
       g.moveTo(-4,-4);g.bezierCurveTo(-7,-8,-2,-17,2,-13);g.bezierCurveTo(5,-13,6,-5,4,-4);g.closePath()
     }
     g.fill();g.stroke()
     g.beginPath();g.moveTo(-2.4,-5);g.lineTo(-.6,-9)
     if(willow){g.moveTo(3,-6);g.lineTo(3,-1);g.moveTo(-4.5,-6);g.lineTo(-5,-2)}
     g.stroke()
   }
   g.restore()
 }
 g.restore()
}
