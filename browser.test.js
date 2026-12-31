import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'

for (const browser of (process.env.TEST_BROWSERS || 'chrome').split(','))
test('browser workflow ' + browser,async t => {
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
  const url = 'http://127.0.0.1:'+site.address().port
  await call('open',{url,browser},true)
  const opened = await call('open',{url,browser,goal:'Edit demo',mode:'interactive'})
  await call('open',{url:'https://example.org/private'},true)
  await call('open',{url,goal:'Other task'},true)
  assert.ok(opened[0].text.startsWith(browser))
  await call('open',{url})
  assert.match((await call('open',{url,browser:browser === 'edge' ? 'chrome' : 'edge'},true))[0].text,/browser_close/)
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
  const audit = (await call('close'))[0].text
  assert.match(audit,/Completed keyboard/)
  assert.match(audit,/Blocked or failed open/)
  assert.doesNotMatch(audit,/Edited|private|Edit demo/)
  assert.equal((await call('report'))[0].text,audit)
  if (browser === 'chrome') {
    await call('open',{url,browser,goal:'Cancel test'},true)
    await call('view',{},true)
    await call('open',{url,browser,goal:'Inspect demo'})
    await call('pointer',{action:'click',x:30,y:15},true)
    await call('keyboard',{text:'Denied'},true)
    await call('open',{url,mode:'interactive'},true)
    await call('pointer',{action:'scroll',x:30,y:15})
    await call('close')
  }
})


