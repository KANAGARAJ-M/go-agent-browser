import { chromium, firefox, webkit } from 'playwright'
import { existsSync } from 'node:fs'
import { join, isAbsolute } from 'node:path'

export const names = ['chrome','edge','msedge','brave','firefox','chromium','webkit','vivaldi','opera','custom',
  'chrome-beta','chrome-dev','chrome-canary','msedge-beta','msedge-dev','msedge-canary']

const paths = {
  brave: ['BraveSoftware/Brave-Browser/Application/brave.exe','/Applications/Brave Browser.app/Contents/MacOS/Brave Browser','/usr/bin/brave-browser','/usr/bin/brave'],
  vivaldi: ['Vivaldi/Application/vivaldi.exe','/Applications/Vivaldi.app/Contents/MacOS/Vivaldi','/usr/bin/vivaldi'],
  opera: ['Programs/Opera/opera.exe','/Applications/Opera.app/Contents/MacOS/Opera','/usr/bin/opera']
}

export function selectBrowser(choice) {
  const name = choice.trim().toLowerCase()
  if (!names.includes(name)) throw Error('Unsupported browser. Choose one of ' + names.join(', '))
  return name === 'msedge' ? 'edge' : name
}

export async function launchBrowser(name) {
  const options = { headless:false }
  let engine = chromium
  if (name === 'firefox') engine = firefox
  else if (name === 'webkit') engine = webkit
  else if (paths[name] || name === 'custom') {
    const variable = name === 'custom' ? 'BROWSER_EXECUTABLE_PATH' : name.toUpperCase() + '_PATH'
    const [win,mac,...linux] = paths[name] || []
    const candidates = !win ? [] : process.platform === 'win32'
      ? [process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA]
        .filter(Boolean).map(root => join(root,win))
      : process.platform === 'darwin' ? [mac] : linux
    const path = process.env[variable] || candidates.find(p => existsSync(p))
    if (!path || !isAbsolute(path) || !existsSync(path)) throw Error('Cannot find ' + name + '. Set ' + variable + ' to its absolute executable path.')
    options.executablePath = path
  } else options.channel = name === 'edge' ? 'msedge' : name
  try {
    return await engine.launch(options)
  } catch (error) {
    const hint = ['firefox','webkit','chromium'].includes(name) ? 'Run npx playwright install ' + name : 'Check the browser installation'
    throw Error(name + ' failed to launch. ' + hint + '. ' + error.message)
  }
}
