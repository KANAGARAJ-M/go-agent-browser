#!/usr/bin/env node
import { rules, origin, approve } from './policy.js'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { names, selectBrowser, launchBrowser } from './browsers.js'
import { z } from 'zod'

const server = new McpServer({ name: 'go-agent-browser', version: '1.0.0' }, {
  instructions: rules
})
let active, browser, context, page, paused = false, busy = false
let scope, events = new Map(), sites = new Set()
function record(label) {
  events.set(label, (events.get(label) || 0) + 1)
}
function report() {
  return ['Browser activity (dispatch only, verify outcomes separately)',
    'Visited origins: ' + ([...sites].join(', ') || 'none'),
    ...Array.from(events, ([label,count]) => label + ' × ' + count),
    context ? 'Session open' : 'Session ended'].join('\n')
}
function allowed(url) {
  try { return scope?.origins.has(origin(url)) } catch { return false }
}
const reply = text => ({ content: [{ type: 'text', text }] })
const tabs = () => context.pages().filter(p => allowed(p.url()))
const summary = async () => {
  if (!page || page.isClosed() || !allowed(page.url())) page = tabs().at(-1)
  if (!page) return 'No active web page. Use browser_open.'
  return (await Promise.all(tabs().map(async (p,i) =>
    (p === page ? '* ' : '  ') + i + ' ' + new URL(p.url()).origin + ' ' + await p.title()
  ))).join('\n')
}

function tool(name, description, schema, run) {
  server.registerTool('browser_' + name, {description, inputSchema: schema}, async args => {
    if (busy) return {...reply('Another browser operation is running.'), isError:true}
    if (name === 'report') return reply(report())
    busy = true
    const label = name === 'pointer' ? args.action : name
    try {
      if (paused && name !== 'close') throw Error('Login paused. User must click Resume in the handoff tab.')
      if (!['open','close'].includes(name) && !context) throw Error('Use browser_open first.')
      if (['pointer','keyboard','handoff'].includes(name) && (!page || page.isClosed() || !allowed(page.url())))
        throw Error('Select an approved tab first.')
      if (scope?.mode === 'observe' && (name === 'keyboard' || (name === 'pointer' && args.action !== 'scroll')))
        throw Error('Observe mode forbids this input.')
      const result = await run(args)
      if (name !== 'close') record('Completed ' + label)
      return typeof result === 'string' ? reply(result) : result
    } catch (error) {
      record('Blocked or failed ' + label)
      return {...reply(error.message.split('\n')[0]), isError:true}
    } finally { busy = false }
  })
}

async function close() {
  const old = browser
  active = browser = context = page = undefined
  paused = false
  scope = undefined
  await old?.close()
}
tool('report','Get the current or last session activity counts without page content.',{},async () => report())
tool('open','Navigate to a user-requested HTTP(S) URL in an isolated browser. First open requires goal. Declare additional exact origins and mode up front. User must approve within 50 seconds. Omit to reuse it. Close before switching.', {
  goal:z.string().trim().min(1).max(400).optional(),
  origins:z.array(z.string().url().max(512)).max(10).optional(),
  mode:z.enum(['observe','interactive']).optional(),
  browser:z.enum(names).optional(), 
  url:z.string().url().regex(/^https?:\/\//)
}, async ({url,browser:choice,goal,origins,mode}) => {
  const site = origin(url)
  if (scope && (!allowed(url) || (mode && mode !== scope.mode) || (goal && goal !== scope.goal) ||
      origins?.some(item => !allowed(item)))) throw Error('Outside approved task scope. Stop and report.')
  const requested = selectBrowser(choice ?? active ?? (process.env.BROWSER_CHANNEL || 'chrome'))
  if (active && requested !== active) throw Error(active + ' is active. Use browser_close before switching. Closing discards the session.')
  if (!browser) {
    if (!goal) throw Error('First open requires a goal for user approval.')
    const proposed = {goal, origins:new Set([site,...(origins || []).map(origin)]),mode:mode || 'observe'}
    events = new Map()
    sites = new Set()
    browser = await launchBrowser(requested)
    try { await approve(browser, goal, proposed.origins, proposed.mode) }
    catch (error) { await close(); throw error }
    scope = proposed
    record('Approved ' + requested + ' / ' + scope.mode)
    active = requested
    const current = browser
    browser.on('disconnected', () => { if (browser === current) void close() })
  }
  if (!context) {
    context = await browser.newContext({viewport:{width:1360,height:820},acceptDownloads:false,serviceWorkers:"block"})
    context.setDefaultTimeout(6000)
    const session = scope
    context.on('page', tab => tab.on('framenavigated', frame => {
      if (session !== scope || frame !== tab.mainFrame() || tab.url() === 'about:blank') return
      if (allowed(tab.url())) sites.add(origin(tab.url()))
      else {
        record('Blocked unexpected page')
        void tab.close().catch(() => {})
      }
    }))
    await context.route('**/*', route => {
      const request = route.request()
      if (request.isNavigationRequest() && !allowed(request.url())) {
        let top = true
        try { top = !request.frame().parentFrame() } catch {}
        if (top) {
          record('Blocked navigation')
          return route.abort()
        }
      }
      return route.continue()
    })
  }
  if (!page || page.isClosed()) page = await context.newPage()
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000})
  return active + '\n' + await summary()
})

tool('handoff','Pause before login or private input. Ask the user to complete it and click Resume in the separate tab.',{},async () => {
  const gate = await browser.newPage()
  await gate.setContent(`<title>Resume agent</title><style>body{font:22px system-ui;background:#10252a;color:white;margin:15vh auto;max-width:620px}button{font:inherit;background:#90edce;border:none;border-radius:12px;padding:16px 32px}</style>
    <h1>Agent paused</h1><p>Sign in on the website tab. When you’re finished, close any private pages and return here. Resuming lets the agent see and control this browser again.</p><button>Resume agent</button>`)
  paused = true
  await gate.exposeFunction('resumeAgent', async () => {
    if (gate.context().browser() !== browser || gate.url() !== 'about:blank') return
    paused = false
    record('Manual resume')
    await gate.close()
  })
  await gate.evaluate(() => document.querySelector('button').onclick = e => {
    if (e.isTrusted) window.resumeAgent()
  })
  await page.bringToFront()
  return 'Paused. Ask the user to sign in and click Resume agent in the separate tab. Wait for their reply.'
})

tool('tabs','List web tabs or activate a zero-based tab index.',{index:z.number().int().nonnegative().optional()},async ({index}) => {
  if (index !== undefined) {
    const next = tabs()[index]
    if (!next) throw Error('No such tab')
    page = next
    await page.bringToFront()
  }
  return active + '\n' + await summary()
})

tool('view','Inspect the viewport in pixels. Use handoff for sign-in.',{},async () => {
  const info = await summary()
  if (!page) return info
  const shot = await page.screenshot({type:'jpeg',quality:85,mask:[page.locator('input[type=password]')]})
  return {content:[...reply(info).content,{type:'image',mimeType:'image/jpeg',data:shot.toString('base64')}]}
})

const x = z.number().int().min(0).max(1359)
const y = z.number().int().min(0).max(819)
tool('pointer','Click, double click, hover, scroll or drag using screenshot pixels. Drag from x,y to endX,endY.',{
  action:z.enum(['click','double','hover','drag','scroll']),x,y,endX:x.optional(),endY:y.optional(),deltaY:z.number().optional()
},async a => {
  const mouse = page.mouse
  await mouse.move(a.x,a.y)
  switch(a.action) {
    case 'click': await mouse.click(a.x,a.y); break
    case 'double': await mouse.dblclick(a.x,a.y); break
    case 'scroll': await mouse.wheel(0,a.deltaY ?? 500); break
    case 'drag':
      if (a.endX == null || a.endY == null) throw Error('Missing drag destination')
      await mouse.down()
      try { await mouse.move(a.endX,a.endY,{steps:24}) } finally { await mouse.up() }
  }
  return 'Done. Inspect the result with browser_view.'
})

tool('keyboard','Insert non-sensitive text or press one shortcut such as Control+z. Never enter login details.',{
  text:z.string().max(10000).optional(),key:z.string().max(60).optional()
},async ({text,key}) => {
  if ((text === undefined) === (key === undefined)) throw Error('Specify exactly one of text or key.')
  if (await page.locator('input[type=password]:focus').count()) throw Error('Use browser_handoff for login.')
  if (key !== undefined) await page.keyboard.press(key)
  else await page.keyboard.insertText(text)
  return 'Done'
})
tool('close','End the browser session and discard its temporary profile.',{},async () => {
  await close()
  return report()
})
server.server.onclose = () => void close()
await server.connect(new StdioServerTransport())

