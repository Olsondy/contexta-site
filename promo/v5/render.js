// 逐帧渲染合成页 → mp4（默认 1920×1080，合成页可用 window.__size 指定尺寸）。
// 用法：node render.js <comp.html 路径或 URL> <audio.wav> <out.mp4> [fps=60]
// 60fps 抓帧后两两混合为 30fps（轻微运动模糊）。需要 playwright/playwright-core 与 ffmpeg。
import { execSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

function loadPlaywright() {
  const candidates = []
  if (process.env.PW_MODULE) candidates.push(process.env.PW_MODULE)
  if (process.env.PW_CORE) candidates.push(process.env.PW_CORE)
  candidates.push('playwright', 'playwright-core')
  try {
    const globalRoot = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    if (globalRoot) {
      candidates.push(path.join(globalRoot, 'playwright'), path.join(globalRoot, 'playwright-core'))
    }
  } catch {}
  for (const mod of candidates) {
    try {
      const loaded = require(mod)
      if (loaded && loaded.chromium) return loaded
    } catch {}
  }
  throw new Error('Playwright not found. Install playwright or set PW_MODULE / PW_CORE.')
}

const { chromium } = loadPlaywright()
const [, , comp, audio, out, fpsArg] = process.argv
if (!comp || !audio || !out) {
  console.error('Usage: node render.js <comp.html[?hook]> <audio.wav> <out.mp4> [fps=60]')
  process.exit(1)
}
const fps = +(fpsArg || 60)

const launchOpts = {
  headless: true,
  args: ['--font-render-hinting=none', '--disable-lcd-text'],
}
if (process.platform === 'darwin' && fs.existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')) {
  launchOpts.executablePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
}
const b = await chromium.launch(launchOpts)
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
p.on('pageerror', e => console.error('PAGE ERROR', e.message))

let url = comp
if (!/^(https?|file):/.test(comp)) {
  const root = __dirname
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
    '.jpg': 'image/jpeg',
  }
  await p.route('http://site.local/**', (r) => {
    const pathname = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/+/, '')
    const f = path.join(root, pathname)
    if (fs.existsSync(f) && fs.statSync(f).isFile()) {
      r.fulfill({ body: fs.readFileSync(f), contentType: types[path.extname(f)] || 'application/octet-stream' })
    } else {
      console.error('404:', pathname)
      r.fulfill({ status: 404, body: '' })
    }
  })
  const qIdx = comp.indexOf('?')
  const filePart = qIdx >= 0 ? comp.slice(0, qIdx) : comp
  const queryPart = qIdx >= 0 ? comp.slice(qIdx) : ''
  const rel = path.relative(root, path.resolve(filePart)).replace(/\\/g, '/')
  url = 'http://site.local/' + rel + queryPart
}

await p.goto(url, { waitUntil: 'networkidle' })
await p.evaluate('window.__ready')
const size = await p.evaluate('window.__size || null')
if (size) await p.setViewportSize({ width: size[0], height: size[1] })

const dur = await p.evaluate('window.__duration')
const n = Math.round(dur * fps)
console.log(`Rendering ${url} (${size ? size.join('x') : '1920x1080'}) dur=${dur}s fps=${fps} frames=${n} -> ${out}`)

const ff = spawn('ffmpeg', [
  '-y', '-loglevel', 'error',
  '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
  '-i', audio,
  '-vf', fps === 60 ? 'tmix=frames=2,fps=30,format=yuv420p' : 'format=yuv420p',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-profile:v', 'high',
  '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart',
  out,
], { stdio: ['pipe', 'inherit', 'inherit'] })

for (let i = 0; i < n; i++) {
  await p.evaluate(t => __seek(t), i / fps)
  const buf = await p.screenshot({ type: 'jpeg', quality: 94 })
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r))
  if (i % 240 === 0) console.log(`frame ${i}/${n}`)
}
ff.stdin.end()
const code = await new Promise(r => ff.on('close', r))
await b.close()
if (code !== 0) {
  console.error('ffmpeg exited with code', code)
  process.exit(code)
}
console.log('wrote', out)
