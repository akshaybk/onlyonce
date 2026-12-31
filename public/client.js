const $=id=>document.getElementById(id)
const enc=new TextEncoder()
let socket,secret,key,nameTag,joining=false,timer
function notice(text){
 const el=document.querySelector('output')
 el.textContent=text
 el.hidden=false
 clearTimeout(timer)
 timer=setTimeout(()=>el.hidden=true,3000)
}
function mode(join){
 joining=join
 $('create').ariaPressed=String(!join)
 $('join').ariaPressed=String(join)
 $('room').readOnly=!join
 $('room').value=join?'':btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))).replaceAll('+','-').replaceAll('/','_')
 $('duplicate').hidden=join
 $('label').textContent=join?'Room ID':'Your room ID'
 $('action').textContent=join?'Join room':'Create room'
 if(join)$('room').focus()
}
$('create').onclick=()=>{if(joining)mode(false)}
$('join').onclick=()=>{if(!joining)mode(true)}
$('duplicate').onclick=$('invite').onclick=async()=>{
 try{await navigator.clipboard.writeText(secret||$('room').value);notice('Room ID copied')}
 catch{prompt('Copy your room ID',secret||$('room').value)}
}
function reset(){
 clearDraft()
 for(const url of urls)URL.revokeObjectURL(url)
 urls.clear()
 const old=socket
 socket=secret=key=nameTag=null
 old?.close()
 $('messages').replaceChildren()
 $('message').value=$('nickname').value=''
 $('home').hidden=false
 $('chat').hidden=true
 $('entry').querySelector('.primary').disabled=false
 mode(false)
}
$('leave').onclick=reset
addEventListener('pagehide',reset)
function show(author,text,mine){
 const bubble=document.createElement('article'),label=document.createElement('b')
 label.textContent=mine?'You':author
 if(mine)bubble.className='mine'
 bubble.append(label,text)
 const list=$('messages')
 list.append(bubble)
 list.scrollTop=list.scrollHeight
}
$('entry').onsubmit=async e=>{
 e.preventDefault()
 if(socket)return
 if(!crypto.subtle)return notice('Use HTTPS or localhost to chat.')
 secret=$('room').value.trim()
 if(!/^[A-Za-z0-9_-]{24}$/.test(secret)){secret=null;return notice('Enter a valid 24-character room ID')}
 nameTag=$('nickname').value.trim()||'Anonymous'
 $('entry').querySelector('.primary').disabled=true
 const ws=socket=new WebSocket('/api/live')
 ws.binaryType='arraybuffer'
 ws.onclose=()=>{if(socket===ws){reset();notice('Disconnected. Your chat was cleared.')}}
 ws.onopen=async()=>{
  try{
   const raw=await crypto.subtle.importKey('raw',enc.encode(secret),'HKDF',false,['deriveKey'])
   const k=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('OnlyOnce'),info:enc.encode('messages')},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
   const route=await crypto.subtle.digest('SHA-256',enc.encode('room/'+secret))
   if(socket!==ws)return
   key=k
   const iv=crypto.getRandomValues(new Uint8Array(12))
   const alias=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('presence')},k,enc.encode(nameTag))
   if(socket!==ws)return
   const token=btoa(String.fromCharCode(...iv,...new Uint8Array(alias)))
   ws.send(Array.from(new Uint8Array(route),x=>x.toString(16).padStart(2,'0')).join('')+':'+token)
  }catch{ws.close()}
 }
 let pending=Promise.resolve()
 ws.onmessage=({data})=>{
  pending=pending.then(()=>receive(data)).catch(()=>{})
 }
 async function receive(data){
  if(socket!==ws)return
  if(typeof data==='string'){
   const [size,event,token]=JSON.parse(data)
   const self=$('chat').hidden
   $('count').textContent=size===1?'Only you · Share the room ID to invite others':size+' in room'
   if($('chat').hidden){
    $('home').hidden=true
    $('chat').hidden=false
    $('message').focus()
   }
   let who='You'
   if(!self){
    who='Anonymous'
    try{
     const bytes=Uint8Array.from(atob(token),c=>c.charCodeAt(0))
     const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:enc.encode('presence')},key,bytes.slice(12))
     who=new TextDecoder().decode(plain).slice(0,32)||who
    }catch{}
   }
   if(socket!==ws)return
   const line=document.createElement('div'),list=$('messages')
   line.className='presence'
   line.textContent=who+' '+event+' the chat'
   list.append(line)
   list.scrollTop=list.scrollHeight
   return
  }
  try{
   const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},key,data.slice(12))
   const bytes=new Uint8Array(plain)
   const boundary=bytes.indexOf(10)
   if(boundary<0)return
   const [author,text]=JSON.parse(new TextDecoder().decode(bytes.slice(0,boundary)))
   if(socket===ws&&typeof author==='string'&&author.length<=32)show(author,render(text,bytes.slice(boundary+1)),false)
  }catch{}
 }
}
$('compose').onsubmit=async e=>{
 e.preventDefault()
 const text=$('message').value.trim(),ws=socket
 if(!text||ws?.readyState!==1)return
 $('message').value=''
 await send(text,null,ws)
}
async function send(text,file,ws){
 const payload=await new Blob([JSON.stringify([nameTag,text])+'\n',file||'']).arrayBuffer()
 if(socket!==ws||ws.readyState!==1)return
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,payload)
 if(ws===socket&&ws.readyState===1){
  ws.send(new Blob([iv,cipher]))
  show(nameTag,render(text,file),true)
  $('message').focus()
 }
}
mode(false)




const urls=new Set()
const formats=new Set(['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','audio/mpeg','audio/webm','audio/ogg','audio/mp4','audio/wav'])
function render(value,bytes){
 if(typeof value==='string')return value
 if(value.type==='location'){
  const {lat,lon}=value
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error()
  const link=document.createElement('a')
  link.href='https://www.google.com/maps?q='+lat+','+lon
  link.target='_blank'
  link.rel='noopener noreferrer'
  link.textContent='Open in Google Maps ↗\n'+lat+', '+lon
  return link
 }
 if(!formats.has(value.type))throw Error()
 const kind=value.type.split('/')[0]
 const node=document.createElement(kind==='image'?'img':kind)
 node.controls=true
 node.playsInline=true
 node.preload='metadata'
 const url=URL.createObjectURL(new Blob([bytes],{type:value.type}))
 urls.add(url)
 node.src=url
 return node
}
let draft,recorder,stream,deadline,preview,revision=0
function clearDraft(){
 revision++
 clearTimeout(deadline)
 if(recorder?.state==='recording')recorder.stop()
 stream?.getTracks().forEach(t=>t.stop())
 if(preview)URL.revokeObjectURL(preview)
 draft=recorder=stream=preview=null
 $('preview').src=''
 $('preview').hidden=$('draft').hidden=true
 $('tools').hidden=false
 $('file').value=''
}
function preparing(label){
 clearDraft()
 $('tools').hidden=true
 $('draft').hidden=false
 $('share').hidden=true
 $('info').textContent=label
 return revision
}
function ready(label,value,file){
 draft={value,file}
 $('info').textContent=label
 $('share').hidden=false
 $('share').textContent='Send'
}
function fail(message){
 clearDraft()
 notice(message)
}
function media(file,voice=false){
 const type=file.type.split(';')[0]
 if(!formats.has(type))return fail('Unsupported format')
 if(!file.size||file.size>2097152)return fail('Choose a nonempty file up to 2 MiB')
 if(voice){
  $('preview').src=preview=URL.createObjectURL(file)
  $('preview').hidden=false
 }
 ready(voice?'Voice note':file.name,{type},file)
}
$('attach').onclick=()=>$('file').click()
$('file').onchange=()=>{
 const file=$('file').files[0]
 if(file){preparing('');media(file)}
}
$('cancel').onclick=clearDraft
$('share').onclick=()=>{
 if(recorder?.state==='recording'){
  recorder.stop()
  stream.getTracks().forEach(t=>t.stop())
  return
 }
 if(!draft)return
 const {value,file}=draft
 clearDraft()
 send(value,file,socket).catch(()=>notice('Unable to send'))
}
$('voice').onclick=async()=>{
 const version=preparing('Waiting for microphone…')
 try{
  if(!window.MediaRecorder)throw Error()
  const input=await navigator.mediaDevices.getUserMedia({audio:true})
  if(version!==revision)return input.getTracks().forEach(t=>t.stop())
  stream=input
  const rec=recorder=new MediaRecorder(input,{audioBitsPerSecond:64000})
  const chunks=[]
  rec.ondataavailable=e=>chunks.push(e.data)
  rec.onerror=()=>{if(version===revision)fail('Recording failed')}
  rec.onstop=()=>{
   input.getTracks().forEach(t=>t.stop())
   if(version!==revision)return
   clearTimeout(deadline)
   media(new Blob(chunks,{type:rec.mimeType||chunks[0]?.type}),true)
  }
  rec.start()
  $('info').textContent='● Recording · 60 sec max'
  $('share').hidden=false
  $('share').textContent='Stop'
  deadline=setTimeout(()=>{if(rec.state==='recording')rec.stop()},60000)
 }catch{if(version===revision)fail('Check microphone access and browser support')}
}
$('location').onclick=()=>{
 if(!navigator.geolocation)return notice('Location unavailable')
 const version=preparing('Finding your location…')
 navigator.geolocation.getCurrentPosition(({coords})=>{
  if(version!==revision)return
  const lat=+coords.latitude.toFixed(5),lon=+coords.longitude.toFixed(5)
  ready('Share '+lat+', '+lon+' (±'+Math.round(coords.accuracy)+' m)?',{type:'location',lat,lon})
 },()=>{if(version===revision)fail('Location unavailable. Check permissions.')},{timeout:15000,enableHighAccuracy:true})
}
