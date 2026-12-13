// One temporary browser session. Practice is completely offline. The timed
// launcher bridges only the local game's score API after pairing.
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {randomBytes} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {execFileSync,spawn} from 'node:child_process'
import {extname,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'

const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const types={'.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.wasm':'application/wasm'}
const lan=ip=>/^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(ip)
function wifi(){
  const addresses=networkInterfaces()
  let name='en0'
  try{
    const ports=execFileSync('/usr/sbin/networksetup',['-listallhardwareports'],{encoding:'utf8',stdio:['ignore','pipe','ignore']})
    name=ports.match(/Hardware Port: (?:Wi-Fi|AirPort)\s+Device: (en\d+)/)?.[1]||name
  }catch{}
  return addresses[name]?.find(n=>n.family==='IPv4'&&!n.internal&&lan(n.address))?.address
}
function assets(timed){
  const files=new Map()
  function list(folder){
    for(const entry of readdirSync(join(dist,folder),{withFileTypes:true})){
      if(entry.name.startsWith('.')||entry.isSymbolicLink())continue
      const path=folder+'/'+entry.name
      if(entry.isDirectory())list(path)
      const ext=extname(path)
      if(!entry.isFile()||!Object.hasOwn(types,ext))continue
      const data=readFileSync(join(dist,path))
      files.set(path,{type:types[ext],data,zip:/^\.(js|css|json|glb)$/.test(ext)?gzipSync(data,{level:3}):null})
    }
  }
  for(const d of ['assets','brand','figure','hud','journey','murals','voices'])list('/'+d)
  const index=readFileSync(join(dist,'index.html'),'utf8')
  if(!index.includes('<html')||!index.includes('assets/'))throw Error('Build the preview first with npm run build.')
  files.set('/',{type:'text/html; charset=utf-8',data:Buffer.from(timed?index:index.replace('<html','<html data-phone-practice'))})
  return files
}

// Never forward client headers, a path, a URL or a redirect to the Mac.
// Only the in-process loopback test may select a different loopback port.
function leaderboard(local,testPort) {
  if(testPort!==undefined && (!local||!Number.isInteger(testPort)||testPort<1024||testPort>65535))throw Error('Loopback test board required')
  const target='http://127.0.0.1:'+(testPort??5407)+'/api/speedrun'
  return async body=>{
    const response=await fetch(target,{redirect:'error',signal:AbortSignal.timeout(5500),...(body?{method:'POST',body,headers:{'Content-Type':'application/json'}}:{})})
    if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Local leaderboard unavailable')
    const result=await response.json()
    if(!body&&(!response.ok || result.storage!=='Local server'||!Array.isArray(result.scores)))throw Error('Local leaderboard unavailable')
    return {status:response.status,result}
  }
}
async function scoreRequest(req,res,board,origin,deny){
  const send=(status,result)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(result))}
  try{
    let body
    if(req.method==='POST'){
      if(req.headers.origin!==origin || req.headers['content-type']!=='application/json')return deny()
      const parts=[];let size=0
      for await(const part of req){
        size+=part.length
        if(size>1024)return deny()
        parts.push(part)
      }
      body=Buffer.concat(parts).toString('utf8')
      let action
      try{action=JSON.parse(body)?.action}catch{return deny()}
      if(!['start','advance','status','invalidate','name'].includes(action))return deny()
    }
    const {status,result}=await board(body)
    send(status,result)
  }catch{send(503,{error:'Local times unavailable'})}
}
export async function servePhone({local=false,timed=false,testPort}={}){
  const host=local?'127.0.0.1':wifi()
  if(!host)throw Error('Connect the Mac to private Wi-Fi, then try again.')
  const board=timed?leaderboard(local,testPort):null
  if(board)try{await board()}catch{throw Error('Start the local Pairlands preview on port 5407 first, or open the practice launcher.')}
  const files=assets(timed),pin=randomBytes(18).toString('base64url')
  const cookie='pp_'+randomBytes(5).toString('hex')+'='+randomBytes(24).toString('base64url')
  let paired=false,origin
  const server=createServer((req,res)=>{
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('X-Frame-Options','DENY')
    const deny=()=>{res.writeHead(404);res.end('Use the current link on the Mac.')}
    if('http://'+req.headers.host!==origin)return deny()
    const api=req.url==='/api/speedrun'
    if(!['GET','HEAD'].includes(req.method)&&!(board&&api&&req.method==='POST'))return deny()
    if(api&&req.headers.origin&&req.headers.origin!==origin)return deny()
    const path=req.url.split('?')[0]
    if(!paired&&req.method==='GET'&&path==='/p/'+pin){
      paired=true
      res.writeHead(303,{'Set-Cookie':cookie+'; Path=/; SameSite=Lax; HttpOnly','Location':'/'})
      return res.end()
    }
    if(!paired||!req.headers.cookie?.split(/; */).includes(cookie))return deny()
    if(api){
      if(board)return scoreRequest(req,res,board,origin,deny)
      res.writeHead(200,{'Content-Type':'application/json'})
      return res.end('{"storage":"Phone practice","scores":[]}')
    }
    const file=files.get(path)
    if(!file)return deny()
    const zip=file.zip&&/\bgzip\b/.test(req.headers['accept-encoding']||'')
    const data=zip?file.zip:file.data
    if(zip)res.setHeader('Content-Encoding','gzip')
    res.setHeader('Content-Type',file.type)
    if(file.type==='audio/mpeg'){
      // Mobile Safari probes audio with byte ranges.
      res.setHeader('Accept-Ranges','bytes')
      const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
      if(range){
        const start=+range[1],end=range[2]?Math.min(+range[2],data.length-1):data.length-1
        if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+data.length});return res.end()}
        res.writeHead(206,{'Content-Range':'bytes '+start+'-'+end+'/'+data.length,'Content-Length':end-start+1})
        return res.end(data.subarray(start,end+1))
      }
    }
    res.setHeader('Content-Length',data.length)
    res.end(data)
  })
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,host,resolve))
  origin='http://'+host+':'+server.address().port
  return {link:origin+'/p/'+pin,origin,close:()=>{server.close();server.closeAllConnections()}}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const timed=process.argv.includes('--timed')
    const app=await servePhone({local:process.argv.includes('--loopback'),timed})
    const mode=timed?'TIMED RUNS · Times and nicknames are saved on this Mac.':'PHONE PRACTICE · No times are submitted.'
    console.log('\nPAIRLANDS   ·   '+mode+'\n\nUse trusted Wi-Fi. Open on one phone.\n\n'+app.link+'\n\nPress Return or Ctrl-C to stop. Closes automatically after 90 minutes.\n')
    const qr=spawn('/usr/bin/swift',[fileURLToPath(new URL('./phone-qr.swift',import.meta.url))],{stdio:['pipe','inherit','ignore']})
    qr.on('error',()=>{});qr.stdin.on('error',()=>{});qr.stdin.end(app.link+'\n')
    const stop=()=>{app.close();qr.kill();process.stdin.pause();console.log('Phone preview stopped.');process.exit(0)}
    process.stdin.once('data',stop)
    for(const sig of ['SIGINT','SIGHUP','SIGTERM'])process.once(sig,stop)
    setTimeout(stop,90*60*1000).unref()
  }catch(err){console.error('Phone preview unavailable.',err.message);process.exitCode=1}
}
