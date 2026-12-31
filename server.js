const http=require('node:http'), fs=require('node:fs')
const {WebSocketServer}=require('ws')
const files={'/':['index.html','text/html'],'/style.css':['style.css','text/css'],'/client.js':['client.js','text/javascript']}
const server=http.createServer((req,res)=>{
 const file=Object.hasOwn(files,req.url)&&files[req.url]
 if(!file)return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':file[1]+'; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; img-src 'self' blob:; media-src blob:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})
 res.end(fs.readFileSync(__dirname+'/public/'+file[0]))
})
const rooms=new Map()
const sockets=new WebSocketServer({server,maxPayload:2100000,verifyClient:({origin,req})=>['https://','http://'].some(p=>origin===p+req.headers.host)})
sockets.on('connection',s=>{
 let id,room,alias
 s.alive=true
 s.on('pong',()=>s.alive=true)
 s.on('error',()=>s.terminate())
 function broadcast(data,skip){
  for(const peer of room)if(peer!==skip&&peer.readyState===1){
   if(peer.bufferedAmount>5000000)peer.terminate()
   else peer.send(data)
  }
 }
 s.on('message',(data,binary)=>{
  if(!room){
   if(binary||!/^[a-f0-9]{64}:[A-Za-z0-9+/]{39,204}={0,2}$/.test(data.toString()))return s.close(1008)
   ;[id,alias]=data.toString().split(':')
   room=rooms.get(id)||new Set()
   rooms.set(id,room)
   room.add(s)
   broadcast(JSON.stringify([room.size,'joined',alias]))
  }else if(binary&&data.length>=28)broadcast(data,s)
  else s.close(1008)
 })
 s.on('close',()=>{
  if(!room)return
  room.delete(s)
  if(!room.size)rooms.delete(id)
  else broadcast(JSON.stringify([room.size,'left',alias]))
 })
})
const timer=setInterval(()=>{
 for(const s of sockets.clients){
  if(!s.alive)s.terminate()
  else {s.alive=false;s.ping()}
 }
},25000)
server.on('close',()=>clearInterval(timer))
if(require.main===module)server.listen(process.env.PORT||5173,process.env.HOST||'127.0.0.1')
module.exports=server



