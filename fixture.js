import { chromium } from 'playwright'
const launch = chromium.launch.bind(chromium)
chromium.launch = async options => {
  const browser = await launch({...options, headless:true})
  const create = browser.newContext.bind(browser)
  browser.newContext = async options => {
    const context = await create(options)
    context.on('page', p => {
      if (context.pages().length === 2) {
        setTimeout(() => p.getByRole('button').click().catch(() => {}), 850)
      }
    })
    return context
  }
  return browser
}
