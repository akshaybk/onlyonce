const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm')
const server=require('./server'),WS=require('ws')
const source=require('node:fs').readFileSync('public/client.js','utf8')
const wait=require('node:timers/promises').setTimeout
async function until(fn){for(let i=0;i<500;i++){if(fn())return;await wait(20)}assert.fail('timeout')}
test('private live rooms',async t=>{
 server.listen(0,'127.0.0.1')
 await new Promise(r=>server.once('listening',r))
 const remote=process.env.TEST_LIVE==='1'
 const host=remote?'onlyonce-delta.vercel.app':'127.0.0.1:'+server.address().port, sockets=[],wire=[]
 t.after(()=>{for(const s of sockets){s.onclose=null;s.terminate()};server.close()})
 class WebSocket extends WS{
  constructor(){super((remote?'wss://':'ws://')+host+'/api/live',{origin:(remote?'https://':'http://')+host});sockets.push(this)}
  send(data){wire.push(data);super.send(data)}
 }
 function visitor(id,name='TestAlice'){
  const nodes={}
  const el=k=>nodes[k]??={hidden:true,value:'',children:[],focus(){},querySelector(){return {}},append(...args){this.children.push(...args)},replaceChildren(){this.children=[]}}
  vm.runInNewContext(source,{console,clearTimeout,setTimeout,navigator:{geolocation:{getCurrentPosition:cb=>cb({coords:{latitude:12.34567,longitude:32,accuracy:10}})}},URL,Uint8Array,crypto,WebSocket,Blob,btoa,atob,TextEncoder,TextDecoder,document:{getElementById:el,createElement:()=>el(Math.random())},addEventListener(fn,cb){el('page').leave=cb}})
  if(id){el('join').onclick();el('room').value=id}
  el('nickname').value=name
  el('entry').onsubmit({preventDefault(){}})
  return el
 }
 const a=visitor(),id=a('room').value
 const lines=user=>user('messages').children.map(x=>x.textContent)
 await until(()=>lines(a).includes('You joined the chat'))
 const b=visitor(id),c=visitor()
 await until(()=>lines(a).includes('TestAlice joined the chat'))
 await until(()=>a('count').textContent==='2 in room'&&!c('chat').hidden)
 a('message').value='secret message'
 await a('compose').onsubmit({preventDefault(){}})
 await until(()=>b('messages').children.length===2)
 assert.equal(b('messages').children[1].children[1],'secret message')
 a('location').onclick()
 a('share').onclick()
 await until(()=>b('messages').children.length===3)
 assert.match(b('messages').children[2].children[1].href,/12.34567,32/)
 for(const type of ['image/png','video/mp4','audio/webm']){
  const file=new Blob(['PrivateSample',new Uint8Array(65536)],{type})
  a('file').files=[file]
  a('file').onchange()
  const n=b('messages').children.length
  a('share').onclick()
  await until(()=>b('messages').children.length===n+1)
  const blob=await (await fetch(b('messages').children[n].children[1].src)).blob()
  assert.equal(blob.type,type)
  assert.equal(blob.size,file.size)
 }
 for(const data of wire)for(const str of [id,'TestAlice','secret message','12.34567','PrivateSample'])assert.ok(!Buffer.from(data instanceof Blob?await data.arrayBuffer():data).includes(str))
 const d=visitor(id,'')
 await until(()=>lines(a).includes('Anonymous joined the chat'))
 await until(()=>d('count').textContent==='3 in room')
 b('page').leave()
 await until(()=>d('count').textContent==='2 in room')
 await until(()=>lines(d).includes('TestAlice left the chat'))
 assert.deepEqual(lines(d),['You joined the chat','TestAlice left the chat'])
 assert.deepEqual(lines(c),['You joined the chat'])
 assert.deepEqual(lines(b),[])
 d('leave').onclick()
 await until(()=>lines(a).includes('Anonymous left the chat'))
 assert.notEqual(b('room').value,id)
})





