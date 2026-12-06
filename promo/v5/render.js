// 逐帧渲染合成页 → mp4（默认 1920×1080，合成页可用 window.__size 指定尺寸）。用法：node render.js <comp.html 路径或 URL> <audio.wav> <out.mp4> [fps=60]
// 60fps 抓帧后两两混合为 30fps（轻微运动模糊）。需要 playwright-core（本机 Chrome）与 ffmpeg。
const { chromium } = require(process.env.PW_CORE || 'playwright-core')
const { spawn } = require('child_process')
const [,, comp, audio, out, fpsArg] = process.argv
const fps = +(fpsArg || 60)
;(async () => {
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--font-render-hinting=none', '--disable-lcd-text'] })
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  p.on('pageerror', e => console.error('PAGE ERROR', e.message))
  // 本地文件路径：经 http://site.local/ 直接从 contexta-site 目录读取，不需要另起服务器（伙伴素材用 fetch 读取）
  let url = comp
  if (!/^(https?|file):/.test(comp)) {
    const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '../..')
    const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' }
    await p.route('http://site.local/**', r => { const f = path.join(root, decodeURIComponent(new URL(r.request().url()).pathname)); fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: types[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' }) })
    url = 'http://site.local/' + path.relative(root, path.resolve(comp))
  }
  await p.goto(url, { waitUntil: 'networkidle' }); await p.evaluate('window.__ready')
  const size = await p.evaluate('window.__size || null') // 竖版等非 16:9 合成页自报尺寸
  if (size) await p.setViewportSize({ width: size[0], height: size[1] })
  const dur = await p.evaluate('window.__duration'), n = Math.round(dur * fps)
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-i', audio,
    '-vf', fps === 60 ? 'tmix=frames=2,fps=30,format=yuv420p' : 'format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-profile:v', 'high',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] })
  for (let i = 0; i < n; i++) {
    await p.evaluate(t => __seek(t), i / fps)
    const buf = await p.screenshot({ type: 'jpeg', quality: 94 })
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r))
    if (i % 120 === 0) console.log(`frame ${i}/${n}`)
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); console.log('wrote', out)
})()
