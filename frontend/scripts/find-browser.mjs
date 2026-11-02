// Locate a Chromium browser for the dev layout scripts. Edge self-updates into a
// new versioned folder, so a hardcoded path breaks; scan instead.
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export function findBrowser() {
  if (process.env.MWS_BROWSER) return process.env.MWS_BROWSER
  const fixed = [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ]
  const found = fixed.find((path) => existsSync(path))
  if (found) return found
  const core = 'C:/Program Files (x86)/Microsoft/EdgeCore'
  if (existsSync(core)) {
    const latest = readdirSync(core).filter((name) => existsSync(join(core, name, 'msedge.exe'))).sort().at(-1)
    if (latest) return join(core, latest, 'msedge.exe')
  }
  throw new Error('No Edge or Chrome found. Set MWS_BROWSER to the browser executable.')
}
