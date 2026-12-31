import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'

test('browser workflow',async t => {
  const site = createServer((req,res) => {
    res.setHeader('Content-Type','text/html')
    res.end('<title>Demo</title><input oninput="document.title=this.value">')
  })
  await new Promise(resolve => site.listen(0,'127.0.0.1',resolve))
  t.after(() => site.close())
  const client = new Client({name:'test',version:'1'})
  await client.connect(new StdioClientTransport({command:process.execPath,args:['--import','./fixture.js','server.js']}))
  t.after(() => client.close())
  async function call(name,args={},fail=false) {
    const result = await client.callTool({name:'browser_'+name,arguments:args})
    assert.equal(!!result.isError,fail,result.content[0].text)
    return result.content
  }
  await call('open',{url:'http://127.0.0.1:'+site.address().port})
  await call('pointer',{action:'click',x:30,y:15})
  await call('keyboard',{text:'Edited'})
  const view = await call('view')
  assert.match(view[0].text,/Edited/)
  assert.equal(view[1].type,'image')
  await call('handoff')
  assert.match((await call('view',{},true))[0].text,/paused/)
  await call('keyboard',{key:'Enter'},true)
  await new Promise(resolve => setTimeout(resolve,1500))
  await call('tabs')
  await call('close')
})
