#!/usr/bin/env node
/**
 * capture-client-h5.mjs
 *
 * 在系统临时目录中复制一份隔离的 contexta-client 源码副本，注入 deposit 真实内容、
 * 完整仓耳渔阳体字体（消除 H5 子集拼贴字）及 iPhone 390×844 微信小程序顶栏/胶囊布局，
 * 构建 H5 并用 Playwright 截取全部 10 张浅色/深色真机界面图。
 * 不会修改 contexta-client 工作区任何文件，结束后自动清理临时副本。
 *
 * 依赖：
 *   - Node.js >= 20
 *   - ../contexta-client 已完成 pnpm install，且存在 resources/fonts/full/ 完整字体
 *   - promo/v5/content.json（deposit 词卡、阅读与语境题数据来源）
 *   - playwright 或 playwright-core（支持通过 PW_MODULE 指定路径，或自动探测全局 npm）
 *
 * 用法：
 *   node promo/v5/capture-client-h5.mjs
 *   node promo/v5/capture-client-h5.mjs --theme=light
 *   node promo/v5/capture-client-h5.mjs --out=path/to/dir
 *   PW_MODULE=/path/to/playwright node promo/v5/capture-client-h5.mjs
 */

import { execSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmdirSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { delimiter, dirname, extname, join, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const __dirname = dirname(fileURLToPath(import.meta.url))
const siteRoot = realpathSync(resolve(__dirname, '../..'))
const clientRoot = realpathSync(resolve(siteRoot, '../contexta-client'))
const fullFontsDir = join(clientRoot, 'resources/fonts/full')
const contentJsonPath = join(__dirname, 'content.json')

// CLI args
const args = process.argv.slice(2)
const outArg = args.find(a => a.startsWith('--out='))?.slice(6)
const themeArg = args.find(a => a.startsWith('--theme='))?.slice(8)
const outDir = resolve(outArg || join(siteRoot, 'src/assets/screens'))
const themes = themeArg === 'light' || themeArg === 'dark' ? [themeArg] : ['light', 'dark']

// iPhone 390×844 WeChat Mini Program chrome geometry
const VIEWPORT = { width: 390, height: 844 }
const DEVICE_SCALE_FACTOR = 2
const STATUS_BAR_HEIGHT = 47
const MENU_RECT = { top: 51, bottom: 83, left: 296, right: 383, width: 87, height: 32 }

function loadPlaywright() {
  const candidates = []
  if (process.env.PW_MODULE) candidates.push(process.env.PW_MODULE)
  candidates.push('playwright', 'playwright-core')
  try {
    const globalRoot = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    if (globalRoot) {
      candidates.push(join(globalRoot, 'playwright'), join(globalRoot, 'playwright-core'))
    }
  } catch {}
  for (const mod of candidates) {
    try {
      const loaded = require(mod)
      if (loaded?.chromium) return loaded
    } catch {}
  }
  throw new Error('Playwright not found. Install playwright or set PW_MODULE=/path/to/playwright.')
}

function splitTargetSegments(sentence, targetWord) {
  const re = new RegExp(`\\b(${targetWord})\\b`, 'ig')
  const segments = []
  let last = 0
  let m
  while ((m = re.exec(sentence)) !== null) {
    if (m.index > last) segments.push({ type: 'text', text: sentence.slice(last, m.index) })
    segments.push({ type: 'target', text: m[0] })
    last = m.index + m[0].length
  }
  if (last < sentence.length) segments.push({ type: 'text', text: sentence.slice(last) })
  return segments.length ? segments : [{ type: 'text', text: sentence }]
}

const POS_MAP = { noun: 'n.', verb: 'v.', adjective: 'adj.', adverb: 'adv.' }

function buildDepositTrack(contentJson) {
  const d = contentJson.words.deposit
  const card = d.card
  const telescopeIdx = d.questions.findIndex(
    q => q.focus === 'vocabulary_in_context' && q.context.text.en.includes('telescope'),
  )
  if (telescopeIdx < 0) throw new Error('Could not find deposit telescope question in promo/v5/content.json')
  const orderedRawQuestions = [
    d.questions[telescopeIdx],
    ...d.questions.filter((_, i) => i !== telescopeIdx),
  ]

  const v1Questions = orderedRawQuestions.map((q, idx) => {
    const context = {
      segments: splitTargetSegments(q.context.text.en, q.context.targetText || 'deposit'),
      translationZh: q.context.text.zh,
      audioAssetId: null,
    }
    const evidence = q.evidence ? [{ quote: q.evidence.quote, explanationZh: q.evidence.explanationZh }] : []
    if (q.type === 'true_false') {
      return {
        questionType: 'true-false.v1',
        questionId: q.questionId,
        position: idx + 1,
        context,
        statement: { en: q.prompt.en, zh: q.prompt.zh },
        solution: {
          answer: { value: Boolean(q.answer) },
          explanationZh: q.explanationZh,
          evidence,
        },
      }
    }
    return {
      questionType: 'single-choice.v1',
      questionId: q.questionId,
      position: idx + 1,
      context,
      prompt: { en: q.prompt.en, zh: q.prompt.zh },
      options: q.options.map(o => ({
        optionId: o.optionId,
        position: o.position,
        text: { en: o.text.en, zh: o.text.zh },
      })),
      solution: {
        answer: { optionId: q.answerOptionId },
        explanationZh: q.explanationZh,
        evidence,
        optionAnalyses: q.options.map(o => ({
          optionId: o.optionId,
          explanationZh: o.analysisZh,
        })),
        distractorComparison: {
          distractorOptionId: q.distractorComparison.distractorOptionId,
          overviewZh: q.distractorComparison.overviewZh,
          correctPointZh: q.distractorComparison.correctPointZh,
          distractorPointZh: q.distractorComparison.distractorPointZh,
          conclusionZh: q.distractorComparison.conclusionZh,
        },
      },
    }
  })

  const firstQ = orderedRawQuestions[0]
  const legacySegments = splitTargetSegments(firstQ.context.text.en, 'deposit')
  const targetIdx = legacySegments.findIndex(s => s.type === 'target')
  const passageBefore = legacySegments.slice(0, targetIdx).map(s => s.text).join('')
  const highlightedText = targetIdx >= 0 ? legacySegments[targetIdx].text : 'deposit'
  const passageAfter = legacySegments.slice(targetIdx + 1).map(s => s.text).join('')

  return {
    releaseId: 'fixture-editorial-v3',
    releaseItemId: 'deposit-release-item',
    position: 1,
    wordId: d.word.wordId,
    wordbookId: 'toefl',
    word: 'deposit',
    phonetics: {
      us: card.pronunciation.american,
      uk: card.pronunciation.british,
      usAudioAssetId: null,
      ukAudioAssetId: null,
    },
    meaning: card.senses[0].definitionZh,
    senses: card.senses.map(s => ({
      partOfSpeech: POS_MAP[s.partOfSpeech] || s.partOfSpeech,
      meaning: s.definitionZh,
    })),
    relatedVocabulary: d.relatedVocabulary,
    examCoverage: 'TOEFL',
    learningPriority: d.learningPriority || 'high',
    contextCount: v1Questions.length,
    questionCompleted: 0,
    questionTotal: v1Questions.length,
    cardReading: {
      audioAssetId: null,
      title: card.reading.title,
      paragraphs: card.reading.paragraphs.map(p => ({
        segments: splitTargetSegments(p.textEn, 'deposit'),
        translationZh: p.translationZh,
      })),
    },
    question: {
      exam: 'TOEFL',
      source: '非官方内容',
      passageBefore,
      highlightedText,
      passageAfter,
      translation: firstQ.context.text.zh,
      prompt: firstQ.prompt.en,
      promptTranslation: firstQ.prompt.zh,
      choices: firstQ.options.map(o => ({
        id: o.optionId,
        label: o.text.en,
        translation: o.text.zh,
        analysis: o.analysisZh,
        correct: o.optionId === firstQ.answerOptionId,
      })),
      contextAnalysis: firstQ.explanationZh,
      closestDistractorChoiceId: firstQ.distractorComparison.distractorOptionId,
      distractorComparison: {
        overview: firstQ.distractorComparison.overviewZh,
        correctPoint: firstQ.distractorComparison.correctPointZh,
        distractorPoint: firstQ.distractorComparison.distractorPointZh,
        conclusion: firstQ.distractorComparison.conclusionZh,
      },
    },
    questions: v1Questions,
    availability: 'available',
  }
}

function buildIsolatedH5(isolationRoot) {
  const excluded = new Set([
    '.git', 'node_modules', 'dist', '.scratch', '.worktrees', '.worktree',
    '.code-review-graph', '.workbuddy', '.agents', '.impeccable', 'logs',
  ])

  function patchFile(relPath, replacer) {
    const full = join(isolationRoot, relPath)
    const before = readFileSync(full, 'utf8')
    const after = replacer(before)
    if (after === before) throw new Error(`Patch had no effect on ${relPath}`)
    writeFileSync(full, after, 'utf8')
  }

  function runNode(script, cliArgs = []) {
    const result = spawnSync(process.execPath, [script, ...cliArgs], {
      cwd: isolationRoot,
      stdio: 'inherit',
      windowsHide: true,
      env: {
        ...process.env,
        PATH: [join(isolationRoot, 'node_modules/.bin'), process.env.PATH].filter(Boolean).join(delimiter),
        UNI_PLATFORM: 'h5',
        UNI_INPUT_DIR: join(isolationRoot, 'src'),
        UNI_OUTPUT_DIR: join(isolationRoot, 'dist/build/h5'),
        VITE_MOCK_PROVIDER_ENABLED: 'true',
      },
    })
    if (result.error) throw result.error
    if (result.status !== 0) throw new Error(`Command failed (${result.status}): ${script}`)
  }

  cpSync(clientRoot, isolationRoot, {
    recursive: true,
    filter: (p) => {
      const rel = p.slice(clientRoot.length + 1)
      return !excluded.has(rel.split(/[\\/]/)[0])
    },
  })
  symlinkSync(
    join(clientRoot, 'node_modules'),
    join(isolationRoot, 'node_modules'),
    process.platform === 'win32' ? 'junction' : 'dir',
  )
  writeFileSync(
    join(isolationRoot, '.ctxa-h5-isolation.json'),
    JSON.stringify({ sourceRoot: clientRoot, isolationRoot }),
  )
  writeFileSync(join(isolationRoot, '.env.production.local'), 'VITE_MOCK_PROVIDER_ENABLED=true\n', 'utf8')
  writeFileSync(join(isolationRoot, '.env.development.local'), 'VITE_MOCK_PROVIDER_ENABLED=true\n', 'utf8')

  // 1. Keep src/pages.json so uni-h5 bundles vue-router, only strip mp-weixin tabBar block
  patchFile('src/pages.json', src => src.replace(/,\s*"tabBar"\s*:\s*\{[\s\S]*\}\s*(\}\s*)$/, '\n$1'))
  patchFile('pages.config.ts', src => src.replace(/\s*tabBar:\s*weixinPrimaryTabBar,/, ''))

  // 2. Replace H5 subsetted Tsanger YuYang CSS with complete font files (300–700) to eliminate mixed glyphs
  const fontCopyDir = join(isolationRoot, 'src/static/full-fonts')
  mkdirSync(fontCopyDir, { recursive: true })
  const fullFaces = [
    { weight: 300, file: 'tsanger-yuyang-W01-300.woff2' },
    { weight: 400, file: 'tsanger-yuyang-W02-400.woff2' },
    { weight: 500, file: 'tsanger-yuyang-W03-500.woff2' },
    { weight: 600, file: 'tsanger-yuyang-W04-600.woff2' },
    { weight: 700, file: 'tsanger-yuyang-W05-700.woff2' },
  ]
  const fontCssLines = []
  for (const face of fullFaces) {
    const srcPath = join(fullFontsDir, face.file)
    if (!existsSync(srcPath)) throw new Error(`Missing full font file: ${srcPath}`)
    cpSync(srcPath, join(fontCopyDir, face.file))
    fontCssLines.push(
      `@font-face {\n  font-family: "Tsanger YuYang";\n  font-style: normal;\n  font-display: block;\n  font-weight: ${face.weight};\n  src: url("/static/full-fonts/${face.file}") format("woff2");\n}`,
    )
  }
  writeFileSync(join(isolationRoot, 'src/styles/tsanger-yuyang.generated.css'), `${fontCssLines.join('\n\n')}\n`, 'utf8')

  // 3. Hide MOCK / dev badge in AppHeader
  patchFile('src/components/ctxa/AppHeader.vue', src =>
    src.replace(/const envBadge = computed<string \| null>\(\(\) => \{[\s\S]*?\}\)/, 'const envBadge = computed<string | null>(() => null)'),
  )

  // 4. Mirror WeChat Mini Program menu-button / status-bar geometry in AppShell & PracticeHeader
  const headerSideWidth = Math.max(72, VIEWPORT.width - MENU_RECT.left + 8)
  const headerSpace = MENU_RECT.bottom + 6
  patchFile('src/components/ctxa/AppShell.vue', src =>
    src.replace(
      'function getInitialChromeStyle(): Record<string, string> {\n  let style: Record<string, string> = {}',
      `function getInitialChromeStyle(): Record<string, string> {\n  let style: Record<string, string> = {\n    '--ctxa-app-header-top': '${MENU_RECT.top}px',\n    '--ctxa-app-header-bar-height': '${MENU_RECT.height}px',\n    '--ctxa-app-header-side-width': '${headerSideWidth}px',\n    '--ctxa-app-header-space': '${headerSpace}px',\n  }`,
    ),
  )

  const practiceTop = MENU_RECT.top + (MENU_RECT.height - 44) / 2
  patchFile('src/components/ctxa/PracticeHeader.vue', src =>
    src.replace(
      `  // #ifdef H5\n  if (typeof window !== 'undefined') {\n    width = Math.min(window.innerWidth, 440)\n    height = window.innerHeight\n    capsuleLeft = width - 12\n    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches\n  }\n  // #endif`,
      `  // #ifdef H5\n  if (typeof window !== 'undefined') {\n    width = Math.min(window.innerWidth, 440)\n    height = window.innerHeight\n    top = ${practiceTop}\n    capsuleLeft = ${MENU_RECT.left}\n    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches\n  }\n  // #endif`,
    ),
  )

  // 5. Keep WeChat share button visible on session page
  patchFile('src/pages/session/index.vue', src =>
    src.replace(
      /<!-- #ifdef MP-WEIXIN -->\s*(<button[\s\S]*?aria-label="发给朋友"[\s\S]*?<\/button>)\s*<!-- #endif -->/,
      '$1',
    ),
  )

  // 6. Inject deposit track at center front position (index 2 in 4-card fan)
  const contentJson = JSON.parse(readFileSync(contentJsonPath, 'utf8'))
  const depositTrack = buildDepositTrack(contentJson)
  patchFile('src/domain/learning-content.ts', src =>
    src.replace(
      'export const fixtureWordTracks: LearningWordTrack[] = [',
      `export const fixtureWordTracks: LearningWordTrack[] = [\n  ${JSON.stringify(depositTrack, null, 2)},`,
    )
    + '\n;(() => { const i = fixtureWordTracks.findIndex(t => t.word === "deposit"); if (i === 0 && fixtureWordTracks.length > 2) { const [d] = fixtureWordTracks.splice(0, 1); fixtureWordTracks.splice(2, 0, d); } })();\n',
  )

  // 7. Seed realistic Today goal plan (11 prior questions + 1 answered during capture = 12/20, 9/15 min, 2/3 words)
  patchFile('src/data/learning/fixture-goal-plan.ts', src =>
    src
      .replace(
        "let plan: GoalPlan = { onboarding: 'required', targets: null, enabled: false, date: day(now().getTime()), timezone: 'Asia/Shanghai', progress: { questions: 0, seconds: 0, words: 0 }, achievement: null }",
        "let plan: GoalPlan = { onboarding: 'completed', targets: { minutes: 15, questions: 20, words: 3 }, enabled: true, date: day(now().getTime()), timezone: 'Asia/Shanghai', progress: { questions: 11, seconds: 540, words: 2 }, achievement: null }",
      )
      .replace(
        'let questions = new Set<string>()',
        "let questions = new Set<string>(['q1','q2','q3','q4','q5','q6','q7','q8','q9','q10','q11'])",
      )
      .replace(
        'let words = new Set<string>()',
        "let words = new Set<string>(['prized', 'construction'])",
      )
      .replace(
        'let intervals: Array<[number, number]> = []',
        'let intervals: Array<[number, number]> = [[now().getTime() - 30 * 60_000, now().getTime() - 21 * 60_000]]',
      ),
  )

  // 8. Default toefl wordbook + sessionId (enables share & report actions) + "开始学习" CTA + Today summary
  patchFile('src/data/learning/fixture-repository.ts', (src) => {
    let out = src
    out = out.replace(
      'const fallbackActiveWordbookId = options.activeWordbookId\n    ?? options.legacyActiveWordbookId\n    ?? null',
      "const fallbackActiveWordbookId = options.activeWordbookId\n    ?? options.legacyActiveWordbookId\n    ?? 'toefl'",
    )
    out = out.replace('let goalQuestionCount: number | null = null', 'let goalQuestionCount: number | null = 20')
    out = out.replace('handledQuestionCount: 0,', 'handledQuestionCount: 12,')
    out = out.replace(
      'const hasInProgressSession = !!session && !session.completed',
      'const hasInProgressSession = !!session && !session.completed && (progress?.answeredQuestionCount ?? 0) > 0',
    )
    out = out.replace(
      'const session: TrainingSession = {\n      wordbookId,',
      'const session: TrainingSession = {\n      sessionId: `mock-session-${wordbookId}-${track.word}`,\n      wordbookId,',
    )
    out = out.replace(
      'return { date: formatLocalDate(now()), handledQuestionCount: 0, xpGranted: 0, pointsGranted: 0, wordbooks: [] }',
      `return {
        date: formatLocalDate(now()),
        handledQuestionCount: 12,
        xpGranted: 44,
        pointsGranted: 12,
        wordbooks: [{
          wordbookId: 'toefl',
          name: '托福词汇',
          handledQuestionCount: 12,
          completedWordCount: 2,
          xpGranted: 44,
          pointsGranted: 12,
          lastActivityAt: new Date(now().getTime() - 18 * 60_000).toISOString(),
        }],
      }`,
    )
    return out
  })

  // 9. Auto-login fixture account in H5 mode
  patchFile('src/services/application-bootstrap.ts', src =>
    src.replace(
      "if (dependencies.platform === 'mp-weixin' && !dependencies.account.isAuthenticated.value)",
      "if ((dependencies.platform === 'mp-weixin' || dependencies.backendMode === 'fixture') && !dependencies.account.isAuthenticated.value)",
    ),
  )

  runNode(join(isolationRoot, 'scripts/prepare-theme.mjs'))
  runNode(join(isolationRoot, 'node_modules/@uni-helper/unh/dist/cli.mjs'), ['build', 'h5'])

  const distDir = join(isolationRoot, 'dist/build/h5')
  if (!existsSync(join(distDir, 'index.html'))) {
    throw new Error('H5 build did not produce dist/build/h5/index.html')
  }
  return distDir
}

function startStaticServer(rootDir) {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
  }
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0]
      let filePath = join(rootDir, urlPath === '/' ? 'index.html' : urlPath)
      if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
        filePath = join(rootDir, 'index.html')
      }
      try {
        const data = readFileSync(filePath)
        res.writeHead(200, { 'Content-Type': mime[extname(filePath)] || 'application/octet-stream' })
        res.end(data)
      } catch {
        res.writeHead(404)
        res.end('Not found')
      }
    })
    server.listen(0, '127.0.0.1', () => {
      resolveServer({ server, url: `http://127.0.0.1:${server.address().port}` })
    })
  })
}

/**
 * Inject static iOS 9:41 status bar + WeChat Mini Program top-right capsule (··· | ◎)
 * matching iPhone 390×844 exact geometry and light/dark theme colors.
 */
async function mountWechatChromeOverlay(page, theme) {
  await page.evaluate(({ isDark, statusH, menu }) => {
    document.getElementById('ctxa-mp-chrome')?.remove()
    const host = document.createElement('div')
    host.id = 'ctxa-mp-chrome'
    host.setAttribute('aria-hidden', 'true')
    host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;'

    const ink = isDark ? '#f3f4ef' : '#181b18'
    const capBg = isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 255, 255, 0.68)'
    const capBorder = isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0.10)'
    const capDiv = isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(0, 0, 0, 0.16)'
    const capInk = isDark ? '#ffffff' : '#000000'

    host.innerHTML = `
      <div style="position:absolute;left:0;right:0;top:0;height:${statusH}px;padding:15px 24px 0 28px;display:flex;align-items:center;justify-content:space-between;color:${ink};box-sizing:border-box;">
        <span style="font:600 15px/1 'Satoshi',-apple-system,sans-serif;letter-spacing:-0.01em;">9:41</span>
        <span style="display:flex;gap:6px;align-items:center;">
          <svg viewBox="0 0 18 11" width="17" height="11" fill="currentColor">
            <rect x="0" y="7" width="3" height="4" rx=".8"/>
            <rect x="5" y="5" width="3" height="6" rx=".8"/>
            <rect x="10" y="2.5" width="3" height="8.5" rx=".8"/>
            <rect x="15" y="0" width="3" height="11" rx=".8"/>
          </svg>
          <svg viewBox="0 0 16 11" width="16" height="11" fill="currentColor">
            <path d="M8 2.2c2.4 0 4.6.9 6.2 2.5l1.2-1.2A10.4 10.4 0 0 0 8 .5 10.4 10.4 0 0 0 .6 3.5l1.2 1.2A8.7 8.7 0 0 1 8 2.2Zm0 3.4c1.5 0 2.8.6 3.8 1.5L13 5.9A7 7 0 0 0 8 3.9a7 7 0 0 0-5 2l1.2 1.2c1-.9 2.3-1.5 3.8-1.5Zm0 3.4c.6 0 1.1.2 1.5.6L8 11 6.5 9.6c.4-.4.9-.6 1.5-.6Z"/>
          </svg>
          <svg viewBox="0 0 26 12" width="25" height="12" fill="currentColor">
            <rect x=".5" y=".5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" stroke-opacity=".4"/>
            <rect x="2" y="2" width="17" height="8" rx="2"/>
            <path d="M24 4v4c.8-.3 1.3-1.1 1.3-2S24.8 4.3 24 4Z" opacity=".45"/>
          </svg>
        </span>
      </div>
      <div style="position:absolute;top:${menu.top}px;left:${menu.left}px;width:${menu.width}px;height:${menu.height}px;border-radius:16px;background:${capBg};border:0.5px solid ${capBorder};backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);display:flex;align-items:center;justify-content:space-evenly;box-sizing:border-box;color:${capInk};">
        <svg viewBox="0 0 22 10" width="20" height="10" fill="currentColor">
          <circle cx="4.5" cy="5" r="1.75"/>
          <circle cx="11" cy="5" r="2.55"/>
          <circle cx="17.5" cy="5" r="1.75"/>
        </svg>
        <span style="width:0.5px;height:16px;background:${capDiv};"></span>
        <svg viewBox="0 0 18 18" width="17" height="17" fill="none">
          <circle cx="9" cy="9" r="7.2" stroke="currentColor" stroke-width="1.6"/>
          <circle cx="9" cy="9" r="2.9" fill="currentColor"/>
        </svg>
      </div>
    `
    document.body.appendChild(host)
  }, { isDark: theme === 'dark', statusH: STATUS_BAR_HEIGHT, menu: MENU_RECT })
}

async function captureScreens(distDir) {
  const { chromium } = loadPlaywright()
  mkdirSync(outDir, { recursive: true })
  const { server, url } = await startStaticServer(distDir)
  const browser = await chromium.launch({ headless: true })

  try {
    for (const theme of themes) {
      const context = await browser.newContext({
        viewport: VIEWPORT,
        deviceScaleFactor: DEVICE_SCALE_FACTOR,
        colorScheme: theme,
      })
      const page = await context.newPage()
      const errors = []
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
      page.on('pageerror', err => errors.push(err.message))

      await page.addInitScript(() => {
        try {
          localStorage.setItem('ctxa.preferences.v1', JSON.stringify({
            type: 'object',
            data: { theme: 'system', pronunciation: 'us', lastWords: {}, wordSwipeHintShown: true },
          }))
        } catch {}
      })

      const suffix = theme === 'dark' ? '-dark' : ''
      const saveShot = async (baseName) => {
        await mountWechatChromeOverlay(page, theme)
        await page.evaluate(() => document.fonts.ready)
        const file = join(outDir, `${baseName}${suffix}.jpg`)
        await page.screenshot({ path: file, type: 'jpeg', quality: 90 })
        const kb = (statSync(file).size / 1024).toFixed(1)
        console.log(`Saved ${baseName}${suffix}.jpg (${kb} KB)`)
      }

      // 1. Open home -> dismiss user agreement -> open deposit detail card
      await page.goto(url, { waitUntil: 'load' })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(800)

      const agreeBtn = page.locator('text=同意').last()
      if (await agreeBtn.isVisible().catch(() => false)) {
        await agreeBtn.click()
        await page.waitForTimeout(800)
      }

      await page.waitForSelector('text=deposit', { timeout: 10000 })
      await page.waitForTimeout(800)

      await page.locator('[aria-label^="deposit"]').first().click()
      const enterBtn = page.locator('text=/开始学习|继续学习/').last()
      await enterBtn.waitFor({ state: 'visible', timeout: 8000 })
      await page.waitForTimeout(900)
      await saveShot('01-card')

      // 2. Enter deposit session (telescope question is position 1)
      await enterBtn.click()
      await page.waitForSelector('text=telescope', { timeout: 10000 })
      await page.waitForTimeout(800)
      await saveShot('02-question')

      // 3. Enable Chinese assist
      await page.locator('text=中文辅助').first().click()
      await page.waitForTimeout(600)
      await saveShot('03-assist')

      // 4. Choose strongest distractor A -> open "深入解析" -> scroll cleanly to "最强迷惑项对比"
      await page.locator('text=A rental fee kept by the observatory.').first().click()
      await page.waitForTimeout(700)
      const moreBtn = page.locator('[aria-label="深入解析"]').first()
      await moreBtn.waitFor({ state: 'visible', timeout: 6000 })
      await moreBtn.click()
      await page.waitForSelector('text=深入解析', { timeout: 6000 })
      await page.waitForTimeout(700)

      // Provide solid canvas backdrop for collapsed PracticeHeader bar in H5
      await page.addStyleTag({
        content: `.ctxa-practice-header__bar { height: ${MENU_RECT.bottom + 6}px !important; background: var(--ctxa-canvas) !important; }
                  .ctxa-practice-header__bar::after { content: ""; position: absolute; left: 0; right: 0; top: 100%; height: 20px; background: linear-gradient(var(--ctxa-canvas), transparent); pointer-events: none; }`,
      })

      const targetPos = await page.evaluate(() => {
        const all = [...document.querySelectorAll('*')]
        const cmpHeading = all.find(el => el.children.length === 0 && /最强迷惑项对比|迷惑项辨析/.test(el.textContent || ''))
          || all.find(el => el.children.length === 0 && /最强迷惑项/.test(el.textContent || ''))
        if (!cmpHeading) return null
        return { text: cmpHeading.textContent.trim(), top: Math.round(cmpHeading.getBoundingClientRect().top) }
      })
      if (targetPos && targetPos.top > 150) {
        const delta = Math.max(0, targetPos.top - 155)
        await page.mouse.move(195, 420)
        for (let moved = 0; moved < delta; moved += 120) {
          await page.mouse.wheel(0, Math.min(120, delta - moved))
          await page.waitForTimeout(45)
        }
        await page.waitForTimeout(500)
      }
      await saveShot('04-answered')

      // 5. Today page (via hash route)
      await page.goto(`${url}/#/pages/today/index`, { waitUntil: 'load' })
      await page.waitForSelector('text=今日目标', { timeout: 10000 })
      await page.waitForTimeout(900)
      await saveShot('05-today')

      // Verify full Tsanger YuYang fonts loaded cleanly
      const loadedChineseWeights = await page.evaluate(() =>
        [...document.fonts]
          .filter(f => f.family.includes('Tsanger YuYang') && f.status === 'loaded')
          .map(f => `${f.weight}`),
      )
      console.log(`[${theme}] Loaded Tsanger YuYang weights:`, [...new Set(loadedChineseWeights)].sort().join(', '))
      if (errors.length) console.warn(`[${theme}] Console/page errors:`, errors)

      await context.close()
    }
  } finally {
    await browser.close()
    server.close()
  }
}

const isolationRoot = realpathSync(mkdtempSync(join(tmpdir(), 'ctxa-capture-h5-')))
try {
  console.log(`Building isolated client H5 in ${isolationRoot} ...`)
  const distDir = buildIsolatedH5(isolationRoot)
  console.log(`Capturing screens (${themes.join(', ')}) to ${outDir} ...`)
  await captureScreens(distDir)
  console.log('Done.')
} finally {
  // Always unlink node_modules junction before removing temp directory
  const deps = join(isolationRoot, 'node_modules')
  if (existsSync(deps)) {
    try { rmdirSync(deps) } catch { rmSync(deps, { recursive: false, force: true }) }
  }
  rmSync(isolationRoot, { recursive: true, force: true })
  console.log('Cleaned up isolated copy.')
}
