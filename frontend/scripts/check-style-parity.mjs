import { readFileSync, readdirSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'

const root = resolve('.')
const srcRoot = resolve(root, 'src')
const stylesRoot = resolve(srcRoot, 'styles')
const appCssPath = resolve(stylesRoot, 'app.css')
const appCss = readFileSync(appCssPath, 'utf8')

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? walk(path) : [path]
  })
}

const codeFiles = walk(srcRoot).filter((path) => ['.ts', '.tsx'].includes(extname(path)))
const forbiddenCssImports = []
for (const path of codeFiles) {
  if (path.endsWith('main.tsx') || path.endsWith('panel.tsx')) continue
  const source = readFileSync(path, 'utf8')
  if (/import\s+['"][^'"]+\.css['"]/.test(source)) {
    forbiddenCssImports.push(relative(root, path))
  }
}

if (forbiddenCssImports.length) {
  console.error(`[style-parity] CSS imports outside entry points: ${forbiddenCssImports.join(', ')}`)
  process.exit(1)
}

const transitiveStyles = new Set([
  'v2-enterprise-noc-refinement.css',
  'v2-haos-mobile-parity.css',
])
const missingStyles = readdirSync(stylesRoot)
  .filter((name) => name.endsWith('.css') && name !== 'app.css' && !transitiveStyles.has(name))
  .filter((name) => !appCss.includes(`./${name}`))

if (missingStyles.length) {
  console.error(`[style-parity] Styles missing from app.css: ${missingStyles.join(', ')}`)
  process.exit(1)
}

const imports = [...appCss.matchAll(/@import\s+["']([^"']+)["']/g)].map((match) => match[1])
if (imports.at(-1) !== './building-overview-v3.css') {
  console.error('[style-parity] building-overview-v3.css must be the final application layer')
  process.exit(1)
}

const themeSource = readFileSync(resolve(srcRoot, 'theme.ts'), 'utf8')
const appSource = readFileSync(resolve(srcRoot, 'App.tsx'), 'utf8')
const panelSource = readFileSync(resolve(srcRoot, 'panel.tsx'), 'utf8')
const htmlSource = readFileSync(resolve(root, 'index.html'), 'utf8')

if (!themeSource.includes("MWS_SPACE = 'learn'")
  || !appSource.includes('data-space={MWS_SPACE}')
  || !panelSource.includes('dataset.space = MWS_SPACE')
  || !htmlSource.includes('data-space="learn"')) {
  console.error('[style-parity] Learnspace scope differs between localhost and the HAOS panel')
  process.exit(1)
}

if (!readFileSync(resolve(srcRoot, 'main.tsx'), 'utf8').includes("import './styles/app.css'")) {
  console.error('[style-parity] localhost is not using app.css')
  process.exit(1)
}
if (!panelSource.includes("import appStyles from './styles/app.css?inline'")) {
  console.error('[style-parity] HAOS panel is not using inline app.css')
  process.exit(1)
}

const tokenSource = readFileSync(resolve(stylesRoot, 'mws-tokens.css'), 'utf8')
for (const tone of ['success', 'warning', 'error', 'info']) {
  const declarations = tokenSource.match(new RegExp(`--mws-color-status-${tone}-background:`, 'g')) ?? []
  if (declarations.length !== 2) {
    console.error(`[style-parity] Status ${tone} background must be declared in both light and dark scopes`)
    process.exit(1)
  }
}

console.log(`[style-parity] OK: ${imports.length} ordered application style layers shared by localhost and HAOS`)
