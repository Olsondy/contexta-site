#!/usr/bin/env node
/**
 * capture-film-screens.mjs
 *
 * 在系统临时目录中复制一份隔离的 contexta-client 源码副本，注入 promo/v5/content.json 真实内容
 * （settle / establish / deposit / vary 四词组 + deposit 押金语境题 + 完整仓耳渔阳体字体 +
 * iPhone 390×844 微信小程序状态栏/胶囊布局），构建 H5 并用 Playwright 截取 v5 宣传片全套
 * 新版界面素材（静态图、open-light 61 帧、q-scroll 31 帧、exp-scroll 55 帧、today-light 8 帧、
 * today-dark 1 帧及重新测量的 meta.json）。
 *
 * 不会修改 contexta-client 工作区任何文件，结束后自动清理临时副本。
 *
 * 用法：
 *   node promo/v5/capture-film-screens.mjs
 *   node promo/v5/capture-film-screens.mjs --out=path/to/screens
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
const outDir = resolve(outArg || join(__dirname, 'screens'))

// iPhone 390×844 WeChat Mini Program chrome geometry (pixel output = 780×1688 @ DPR 2)
const VIEWPORT = { width: 390, height: 844 }
const DEVICE_SCALE_FACTOR = 2
const STATUS_BAR_HEIGHT = 47
const MENU_RECT = { top: 51, bottom: 83, left: 296, right: 383, width: 87, height: 32 }
const JPEG_QUALITY = 92

const GROUP_WORDS = ['settle', 'establish', 'deposit', 'vary']
const WORD = 'deposit'
const POS_MAP = { noun: 'n.', verb: 'v.', adjective: 'adj.', adverb: 'adv.' }

function pad3(i) {
  return String(i).padStart(3, '0')
}

function freshDir(dir) {
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
}

function loadPlaywright() {
  const candidates = []
  if (process.env.PW_MODULE) candidates.push(process.env.PW_MODULE)
  if (process.env.PW_CORE) candidates.push(process.env.PW_CORE)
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
  const escaped = targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`\\b(${escaped})\\b`, 'ig')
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

function buildTrackFromContent(contentJson, word, position) {
  const d = contentJson.words[word]
  if (!d) throw new Error(`Word "${word}" not found in promo/v5/content.json`)
  const card = d.card

  let orderedRawQuestions = [...d.questions]
  if (word === WORD) {
    const telescopeIdx = d.questions.findIndex(
      q => q.focus === 'vocabulary_in_context' && q.context.text.en.includes('telescope'),
    )
    if (telescopeIdx < 0) throw new Error('Could not find deposit telescope question in promo/v5/content.json')
    orderedRawQuestions = [
      d.questions[telescopeIdx],
      ...d.questions.filter((_, i) => i !== telescopeIdx),
    ]
  }

  const v1Questions = orderedRawQuestions.map((q, idx) => {
    const context = {
      segments: splitTargetSegments(q.context.text.en, q.context.targetText || word),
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

  const firstSingleChoice = orderedRawQuestions.find(q => q.type !== 'true_false') || orderedRawQuestions[0]
  const legacySegments = splitTargetSegments(firstSingleChoice.context.text.en, word)
  const targetIdx = legacySegments.findIndex(s => s.type === 'target')
  const passageBefore = targetIdx >= 0 ? legacySegments.slice(0, targetIdx).map(s => s.text).join('') : firstSingleChoice.context.text.en
  const highlightedText = targetIdx >= 0 ? legacySegments[targetIdx].text : word
  const passageAfter = targetIdx >= 0 ? legacySegments.slice(targetIdx + 1).map(s => s.text).join('') : ''

  return {
    releaseId: 'fixture-editorial-v3',
    releaseItemId: `${word}-release-item`,
    position,
    wordId: d.word.wordId,
    wordbookId: 'toefl',
    word,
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
    relatedVocabulary: d.relatedVocabulary || [],
    examCoverage: 'TOEFL',
    learningPriority: contentJson.priorities?.[word] || d.learningPriority || 'high',
    contextCount: v1Questions.length,
    questionCompleted: 0,
    questionTotal: v1Questions.length,
    cardReading: {
      audioAssetId: null,
      title: card.reading.title,
      paragraphs: card.reading.paragraphs.map(p => ({
        segments: splitTargetSegments(p.textEn, word),
        translationZh: p.translationZh,
      })),
    },
    question: {
      exam: 'TOEFL',
      source: '非官方内容',
      passageBefore,
      highlightedText,
      passageAfter,
      translation: firstSingleChoice.context.text.zh,
      prompt: firstSingleChoice.prompt.en,
      promptTranslation: firstSingleChoice.prompt.zh,
      choices: (firstSingleChoice.options || []).map(o => ({
        id: o.optionId,
        label: o.text.en,
        translation: o.text.zh,
        analysis: o.analysisZh,
        correct: o.optionId === firstSingleChoice.answerOptionId,
      })),
      contextAnalysis: firstSingleChoice.explanationZh,
      closestDistractorChoiceId: firstSingleChoice.distractorComparison?.distractorOptionId ?? '',
      distractorComparison: firstSingleChoice.distractorComparison
        ? {
            overview: firstSingleChoice.distractorComparison.overviewZh,
            correctPoint: firstSingleChoice.distractorComparison.correctPointZh,
            distractorPoint: firstSingleChoice.distractorComparison.distractorPointZh,
            conclusion: firstSingleChoice.distractorComparison.conclusionZh,
          }
        : undefined,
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
    const raw = readFileSync(full, 'utf8')
    const before = raw.replace(/\r\n/g, '\n')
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

  // 2. Replace H5 subsetted Tsanger YuYang CSS with complete font files (300–700)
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
  patchFile('src/components/ctxa/PracticeHeader.vue', (src) => {
    let out = src
    out = out.replace(
      `  // #ifdef H5\n  if (typeof window !== 'undefined') {\n    width = Math.min(window.innerWidth, 440)\n    height = window.innerHeight\n    capsuleLeft = width - 12\n    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches\n  }\n  // #endif`,
      `  // #ifdef H5\n  if (typeof window !== 'undefined') {\n    width = Math.min(window.innerWidth, 440)\n    height = window.innerHeight\n    top = ${practiceTop}\n    capsuleLeft = ${MENU_RECT.left}\n    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches\n  }\n  // #endif`,
    )
    // Allow capture script to pause settle snap during deterministic scroll frame capture
    out = out.replace(
      'function onHeaderSettle(payload: { y: number }) {\n  clearTimeout(settleTimer)',
      'function onHeaderSettle(payload: { y: number }) {\n  clearTimeout(settleTimer)\n  if (typeof window !== \'undefined\' && (window as any).__ctxaDisableHeaderSettle) return',
    )
    return out
  })

  // 5. Support slow-motion recording of WordDetail in-place card opening (60fps resampling)
  patchFile('src/components/ctxa/WordDetail.vue', (src) => {
    let out = src
    out = out.replace(
      "bgStyle.value = { transition: animate ? `transform ${OPEN_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)` : 'none', transform: 'none' }\n    later(() => contentShown.value = true, animate ? CONTENT_DELAY_MS : 0)\n    later(() => neighboursShown.value = true, animate ? OPEN_MS : 0)",
      "const sp = (typeof window !== 'undefined' && Number((window as any).__ctxaOpenSpeed)) || 1\n    bgStyle.value = { transition: animate ? `transform ${OPEN_MS * sp}ms cubic-bezier(0.2, 0.8, 0.2, 1)` : 'none', transform: 'none' }\n    later(() => contentShown.value = true, animate ? CONTENT_DELAY_MS * sp : 0)\n    later(() => neighboursShown.value = true, animate ? OPEN_MS * sp : 0)",
    )
    out = out
      .replace('transition: opacity 380ms cubic-bezier(0.2, 0.8, 0.2, 1);', 'transition: opacity calc(380ms * var(--ctxa-open-speed, 1)) cubic-bezier(0.2, 0.8, 0.2, 1);')
      .replace('transition: opacity 240ms ease, transform 380ms cubic-bezier(0.16, 1, 0.3, 1);', 'transition: opacity calc(240ms * var(--ctxa-open-speed, 1)) ease, transform calc(380ms * var(--ctxa-open-speed, 1)) cubic-bezier(0.16, 1, 0.3, 1);')
      .replace('transition-delay: 160ms;', 'transition-delay: calc(160ms * var(--ctxa-open-speed, 1));')
      .replace('transition: opacity 260ms ease;', 'transition: opacity calc(260ms * var(--ctxa-open-speed, 1)) ease;')
      .replace('transition: opacity 220ms ease;', 'transition: opacity calc(220ms * var(--ctxa-open-speed, 1)) ease;')
    return out
  })

  // 6. Keep WeChat share button visible on session page
  patchFile('src/pages/session/index.vue', src =>
    src.replace(
      /<!-- #ifdef MP-WEIXIN -->\s*(<button[\s\S]*?aria-label="发给朋友"[\s\S]*?<\/button>)\s*<!-- #endif -->/,
      '$1',
    ),
  )

  // 7. Match TOEFL wordbook title/counts to promo/v5/content.json
  const contentJson = JSON.parse(readFileSync(contentJsonPath, 'utf8'))
  const wb = contentJson.wordbook
  patchFile('src/domain/wordbooks.ts', (src) => {
    return src.replace(
      `  {\n    id: 'toefl',\n    exam: 'TOEFL',\n    title: '托福词汇',\n    englishTitle: 'TOEFL Vocabulary',\n    description: '综合词汇练习，覆盖学术、校园、科技等八类场景，训练词义理解与推断',\n    coverUrl: '/static/wordbooks/toefl.jpg',\n    thumbnailUrl: '/static/wordbooks/toefl.jpg',\n    hasLearningRecord: true,\n    completedWordCount: 7,\n    vocabularyTotal: 2000,\n  },`,
      `  {\n    id: 'toefl',\n    exam: 'TOEFL',\n    title: ${JSON.stringify(wb.name)},\n    englishTitle: ${JSON.stringify(wb.titleEn)},\n    description: '综合词汇练习，覆盖学术、校园、科技等八类场景，训练词义理解与推断',\n    coverUrl: '/static/wordbooks/toefl.jpg',\n    thumbnailUrl: '/static/wordbooks/toefl.jpg',\n    hasLearningRecord: true,\n    completedWordCount: 36,\n    vocabularyTotal: ${wb.size},\n  },`,
    )
  })

  // 8. Inject [settle, establish, deposit, vary] as the first 4 TOEFL tracks (deposit at index 2, center-right front slot)
  const injectedTracks = GROUP_WORDS.map((w, idx) => buildTrackFromContent(contentJson, w, idx + 1))
  patchFile('src/domain/learning-content.ts', src =>
    src.replace(
      'export const fixtureWordTracks: LearningWordTrack[] = [',
      `export const fixtureWordTracks: LearningWordTrack[] = [\n  ${injectedTracks.map(t => JSON.stringify(t)).join(',\n  ')},`,
    ),
  )

  // 9. Seed realistic Today goal plan (11 prior + 1 answered = 12/20, 9/15 min, 2/3 words -> 7/11 lit segments)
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
        "let words = new Set<string>(['settle', 'establish'])",
      )
      .replace(
        'let intervals: Array<[number, number]> = []',
        'let intervals: Array<[number, number]> = [[now().getTime() - 30 * 60_000, now().getTime() - 21 * 60_000]]',
      ),
  )

  // 10. Default toefl wordbook + sessionId + "开始学习" CTA + Today summary matching promo content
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
          name: ${JSON.stringify(wb.name)},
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

  // 11. Auto-login fixture account in H5 mode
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

async function openFreshPage(browser, theme, url) {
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

  await page.goto(url, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(800)

  const agreeBtn = page.locator('text=同意').last()
  if (await agreeBtn.isVisible().catch(() => false)) {
    await agreeBtn.click()
    await page.waitForTimeout(800)
  }

  return { context, page, errors }
}

async function getCenter(locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Could not get bounding box for locator')
  return {
    x: Math.round(box.x + box.width / 2),
    y: Math.round(box.y + box.height / 2),
  }
}

async function setPracticeScrollTop(page, y) {
  await page.evaluate((targetY) => {
    const candidates = [...document.querySelectorAll('.ctxa-practice-header__scroll .uni-scroll-view, .ctxa-practice-header__scroll')]
    const scroller = candidates.find(el => el.scrollHeight > el.clientHeight + 5) || candidates[candidates.length - 1]
    if (!scroller) return
    scroller.scrollTop = targetY
    scroller.dispatchEvent(new Event('scroll', { bubbles: false }))
  }, y)
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
}

async function getPracticeScrollerMetrics(page) {
  return page.evaluate(() => {
    const candidates = [...document.querySelectorAll('.ctxa-practice-header__scroll .uni-scroll-view, .ctxa-practice-header__scroll')]
    const scroller = candidates.find(el => el.scrollHeight > el.clientHeight + 5) || candidates[candidates.length - 1]
    if (!scroller) return null
    return {
      scrollTop: scroller.scrollTop,
      scrollHeight: scroller.scrollHeight,
      clientHeight: scroller.clientHeight,
      maxScroll: Math.max(0, scroller.scrollHeight - scroller.clientHeight),
    }
  })
}

async function captureAll(distDir) {
  const { chromium } = loadPlaywright()
  freshDir(outDir)
  const { server, url } = await startStaticServer(distDir)
  const browser = await chromium.launch({ headless: true })

  const meta = {
    size: { w: VIEWPORT.width, h: VIEWPORT.height },
    word: WORD,
    home: {},
    q: {},
  }

  const saveShot = async (page, theme, relPath) => {
    await mountWechatChromeOverlay(page, theme)
    await page.evaluate(() => document.fonts.ready)
    const fullPath = join(outDir, relPath)
    await page.screenshot({ path: fullPath, type: 'jpeg', quality: JPEG_QUALITY })
    return fullPath
  }

  try {
    // =========================================================================
    // LIGHT THEME: home, open-light (61), page-light, q-plain, q-assist,
    //              q-scroll (31), q-answered, exp-scroll (55), today-light (8)
    // =========================================================================
    {
      const theme = 'light'
      const { context, page, errors } = await openFreshPage(browser, theme, url)

      await page.waitForSelector('text=deposit', { timeout: 10000 })
      // Wait for completed-word countup & page entrance animation to finish
      await page.waitForTimeout(1000)

      await saveShot(page, theme, 'home-light.jpg')
      console.log('Saved home-light.jpg')

      const depositCard = page.locator('[aria-label^="deposit"]').first()
      meta.home.card = await getCenter(depositCard)
      console.log('Measured home.card:', meta.home.card)

      // Record open-light sequence (61 frames = 000..060 for 1000ms logical duration at 60fps)
      const openDir = join(outDir, 'open-light')
      freshDir(openDir)
      const SPEED = 8
      await page.evaluate((sp) => {
        window.__ctxaOpenSpeed = sp
        document.documentElement.style.setProperty('--ctxa-open-speed', String(sp))
      }, SPEED)
      await mountWechatChromeOverlay(page, theme)

      const rawFrames = []
      const preBuf = await page.screenshot({ type: 'jpeg', quality: JPEG_QUALITY })
      rawFrames.push({ t: 0, buf: preBuf })

      const t0 = await page.evaluate(() => {
        const el = document.querySelector('[aria-label^="deposit"]')
        if (!el) throw new Error('deposit card not found')
        el.click()
        return performance.now()
      })

      for (;;) {
        const a = await page.evaluate(() => performance.now())
        const buf = await page.screenshot({ type: 'jpeg', quality: JPEG_QUALITY })
        const b = await page.evaluate(() => performance.now())
        const t = ((a + b) / 2 - t0) / (SPEED * 1000)
        rawFrames.push({ t, buf })
        if (t > 1.05) break
      }

      const openN = 60 // 0..60 -> 61 frames
      for (let i = 0; i <= openN; i++) {
        const want = i / 60
        const best = rawFrames.reduce((x, y) => Math.abs(y.t - want) < Math.abs(x.t - want) ? y : x)
        writeFileSync(join(openDir, `${pad3(i)}.jpg`), best.buf)
      }
      meta.home.openFrames = openN + 1
      console.log(`Saved open-light/ (${meta.home.openFrames} frames from ${rawFrames.length} raw captures)`)

      // Restore normal speed & wait for WordDetail card to settle cleanly
      await page.evaluate(() => {
        window.__ctxaOpenSpeed = 1
        document.documentElement.style.setProperty('--ctxa-open-speed', '1')
      })
      const enterBtn = page.locator('text=/开始学习|继续学习/').last()
      await enterBtn.waitFor({ state: 'visible', timeout: 8000 })
      await page.waitForTimeout(800)
      await saveShot(page, theme, 'page-light.jpg')
      console.log('Saved page-light.jpg')

      // Enter deposit session
      await enterBtn.click()
      await page.waitForSelector('text=telescope', { timeout: 10000 })
      await page.waitForTimeout(900)
      await page.evaluate(() => { window.__ctxaDisableHeaderSettle = true })
      // Clean opaque-to-transparent header surface fade in H5 so scrolled text never bleeds behind 9:41 / ← deposit
      await page.addStyleTag({
        content: `.ctxa-practice-header__surface::before {
          background: linear-gradient(180deg, var(--ctxa-canvas) 0%, var(--ctxa-canvas) calc(100% - 22px), transparent 100%) !important;
          -webkit-mask-image: none !important;
          mask-image: none !important;
          -webkit-backdrop-filter: none !important;
          backdrop-filter: none !important;
          height: calc(100% + 22px) !important;
        }`,
      })

      // q-plain.jpg + measure 中文辅助 button
      await saveShot(page, theme, 'q-plain.jpg')
      const assistBtn = page.locator('.translation-assist').first()
      meta.q.assist = await getCenter(assistBtn)
      console.log('Saved q-plain.jpg | q.assist:', meta.q.assist)

      // Click 中文辅助 -> q-assist.jpg
      await assistBtn.click()
      await page.waitForTimeout(600)
      await saveShot(page, theme, 'q-assist.jpg')
      console.log('Saved q-assist.jpg')

      // Compute q-scroll max so all 4 options sit cleanly above the bottom floating dock
      const qMax = await page.evaluate(() => {
        const candidates = [...document.querySelectorAll('.ctxa-practice-header__scroll .uni-scroll-view, .ctxa-practice-header__scroll')]
        const scroller = candidates.find(el => el.scrollHeight > el.clientHeight + 5) || candidates[candidates.length - 1]
        const choiceList = document.querySelector('.choice-list')
        const dock = document.querySelector('.ctxa-floating-dock, [class*="floating-dock"]')
        if (!scroller || !choiceList) return 0
        const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
        const sRect = scroller.getBoundingClientRect()
        const cRect = choiceList.getBoundingClientRect()
        const dockTop = dock ? dock.getBoundingClientRect().top : (sRect.bottom - 94)
        const desiredBottom = dockTop - 22
        const needed = scroller.scrollTop + (cRect.bottom - desiredBottom)
        return Math.round(Math.max(0, Math.min(maxScroll, needed)))
      })
      console.log('Computed q-scroll max:', qMax)

      // Capture q-scroll (31 frames: 000..030)
      const qScrollDir = join(outDir, 'q-scroll')
      freshDir(qScrollDir)
      const Q_N = 30
      await mountWechatChromeOverlay(page, theme)
      for (let i = 0; i <= Q_N; i++) {
        const k = i / Q_N
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
        await setPracticeScrollTop(page, Math.round(e * qMax))
        await page.waitForTimeout(25)
        await page.screenshot({ path: join(qScrollDir, `${pad3(i)}.jpg`), type: 'jpeg', quality: JPEG_QUALITY })
      }
      meta.q.qScrollFrames = Q_N + 1
      console.log(`Saved q-scroll/ (${meta.q.qScrollFrames} frames)`)

      // Measure Option A (optPick) and Option D (optRight) at qMax
      const optA = page.locator('text=A rental fee kept by the observatory.').first()
      const optD = page.locator('text=Money held as security for the borrowed telescope.').first()
      // Walk up to the full choice row container so ripple lands at horizontal center of the card
      const measureChoiceCard = async (textSub) => page.evaluate((needle) => {
        const all = [...document.querySelectorAll('.choice-list > *')]
        const row = all.find(el => (el.textContent || '').includes(needle))
        if (!row) return null
        const r = row.getBoundingClientRect()
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }
      }, textSub)
      meta.q.optPick = (await measureChoiceCard('A rental fee kept by the observatory.')) || (await getCenter(optA))
      meta.q.optRight = (await measureChoiceCard('Money held as security for the borrowed telescope.')) || (await getCenter(optD))
      console.log('Measured q.optPick:', meta.q.optPick, '| q.optRight:', meta.q.optRight)

      // Click Option A (wrong, strongest distractor) -> wait for error toast to clear -> ensure same scroll qMax -> q-answered.jpg
      await optA.click()
      await page.waitForTimeout(4500)
      await setPracticeScrollTop(page, qMax)
      await page.waitForTimeout(200)
      await saveShot(page, theme, 'q-answered.jpg')
      console.log('Saved q-answered.jpg')

      // Click 深入解析 -> exp-scroll (55 frames: 000..054)
      const moreBtn = page.locator('[aria-label="深入解析"]').first()
      await moreBtn.waitFor({ state: 'visible', timeout: 6000 })
      await moreBtn.click()
      await page.waitForSelector('text=深入解析', { timeout: 6000 })
      await page.waitForTimeout(700)
      await setPracticeScrollTop(page, 0)
      await page.waitForTimeout(150)

      const expMax = await page.evaluate(() => {
        const candidates = [...document.querySelectorAll('.ctxa-practice-header__scroll .uni-scroll-view, .ctxa-practice-header__scroll')]
        const scroller = candidates.find(el => el.scrollHeight > el.clientHeight + 5) || candidates[candidates.length - 1]
        const cmp = document.querySelector('.analysis-section--comparison')
        if (!scroller || !cmp) return 0
        const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
        const cRect = cmp.getBoundingClientRect()
        // Frame the comparison card so it sits cleanly in the lower/middle viewport above the floating dock
        const desiredBottom = 740
        const needed = scroller.scrollTop + (cRect.bottom - desiredBottom)
        return Math.round(Math.max(0, Math.min(maxScroll, needed)))
      })
      console.log('Computed exp-scroll max:', expMax)

      const expDir = join(outDir, 'exp-scroll')
      freshDir(expDir)
      const EXP_M = 54
      await mountWechatChromeOverlay(page, theme)
      for (let i = 0; i <= EXP_M; i++) {
        const k = i / EXP_M
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
        await setPracticeScrollTop(page, Math.round(e * expMax))
        await page.waitForTimeout(25)
        await page.screenshot({ path: join(expDir, `${pad3(i)}.jpg`), type: 'jpeg', quality: JPEG_QUALITY })
      }
      meta.q.expFrames = EXP_M + 1
      console.log(`Saved exp-scroll/ (${meta.q.expFrames} frames)`)

      // Today page (8 frames: today-light/000..007)
      await page.goto(`${url}/#/pages/today/index`, { waitUntil: 'load' })
      await page.waitForSelector('text=今日目标', { timeout: 10000 })
      await page.waitForTimeout(1100)
      await page.addStyleTag({ content: '.today-arc__segment--lit { animation: none !important; }' })
      await mountWechatChromeOverlay(page, theme)

      const todayLightDir = join(outDir, 'today-light')
      freshDir(todayLightDir)
      for (let k = 0; k < 8; k++) {
        const lit = k
        const val = Math.round((k / 7) * 12)
        await page.evaluate(({ lit, val }) => {
          const tones = [1, 0.72, 0.86, 0.64, 0.92]
          const segs = [...document.querySelectorAll('.today-arc__segment')]
          segs.forEach((seg, i) => {
            if (i < lit) {
              seg.classList.add('today-arc__segment--lit')
              seg.style.setProperty('--today-arc-tone', String(tones[i % tones.length]))
            } else {
              seg.classList.remove('today-arc__segment--lit')
            }
          })
          // Update the big count ("12") and remaining hint ("还差 8 题") inside .today-arc
          const arc = document.querySelector('.today-arc')
          if (arc) {
            const walker = document.createTreeWalker(arc, NodeFilter.SHOW_TEXT)
            let node
            while ((node = walker.nextNode())) {
              const t = node.nodeValue.trim()
              if (/^\d+$/.test(t) && node.parentElement && getComputedStyle(node.parentElement).fontSize.startsWith('48')) {
                node.nodeValue = String(val)
              } else if (/^还差\s*\d+\s*题$/.test(t)) {
                node.nodeValue = `还差 ${20 - val} 题`
              }
            }
          }
        }, { lit, val })
        await page.waitForTimeout(60)
        await page.screenshot({ path: join(todayLightDir, `${pad3(k)}.jpg`), type: 'jpeg', quality: JPEG_QUALITY })
      }
      console.log('Saved today-light/ (8 frames)')

      const loadedWeights = await page.evaluate(() =>
        [...document.fonts].filter(f => f.family.includes('Tsanger YuYang') && f.status === 'loaded').map(f => String(f.weight)),
      )
      console.log('[light] Loaded Tsanger YuYang weights:', [...new Set(loadedWeights)].sort().join(', '))
      if (errors.length) console.warn('[light] Console/page errors:', errors)
      await context.close()
    }

    // =========================================================================
    // DARK THEME: home-dark, page-dark, q-answered-dark, today-dark/000.jpg
    // =========================================================================
    {
      const theme = 'dark'
      const { context, page, errors } = await openFreshPage(browser, theme, url)

      await page.waitForSelector('text=deposit', { timeout: 10000 })
      await page.waitForTimeout(1000)
      await saveShot(page, theme, 'home-dark.jpg')
      console.log('Saved home-dark.jpg')

      await page.locator('[aria-label^="deposit"]').first().click()
      const enterBtn = page.locator('text=/开始学习|继续学习/').last()
      await enterBtn.waitFor({ state: 'visible', timeout: 8000 })
      await page.waitForTimeout(900)
      await saveShot(page, theme, 'page-dark.jpg')
      console.log('Saved page-dark.jpg')

      // Enter session -> enable Chinese assist -> scroll to qMax -> pick Option A -> wait toast -> q-answered-dark.jpg
      await enterBtn.click()
      await page.waitForSelector('text=telescope', { timeout: 10000 })
      await page.waitForTimeout(900)
      await page.evaluate(() => { window.__ctxaDisableHeaderSettle = true })
      await page.addStyleTag({
        content: `.ctxa-practice-header__surface::before {
          background: linear-gradient(180deg, var(--ctxa-canvas) 0%, var(--ctxa-canvas) calc(100% - 22px), transparent 100%) !important;
          -webkit-mask-image: none !important;
          mask-image: none !important;
          -webkit-backdrop-filter: none !important;
          backdrop-filter: none !important;
          height: calc(100% + 22px) !important;
        }`,
      })

      await page.locator('.translation-assist').first().click()
      await page.waitForTimeout(600)

      const qMaxDark = await page.evaluate(() => {
        const candidates = [...document.querySelectorAll('.ctxa-practice-header__scroll .uni-scroll-view, .ctxa-practice-header__scroll')]
        const scroller = candidates.find(el => el.scrollHeight > el.clientHeight + 5) || candidates[candidates.length - 1]
        const choiceList = document.querySelector('.choice-list')
        const dock = document.querySelector('.ctxa-floating-dock, [class*="floating-dock"]')
        if (!scroller || !choiceList) return 0
        const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
        const sRect = scroller.getBoundingClientRect()
        const cRect = choiceList.getBoundingClientRect()
        const dockTop = dock ? dock.getBoundingClientRect().top : (sRect.bottom - 94)
        const desiredBottom = dockTop - 22
        const needed = scroller.scrollTop + (cRect.bottom - desiredBottom)
        return Math.round(Math.max(0, Math.min(maxScroll, needed)))
      })
      await setPracticeScrollTop(page, qMaxDark)
      await page.waitForTimeout(150)

      await page.locator('text=A rental fee kept by the observatory.').first().click()
      await page.waitForTimeout(4500)
      await setPracticeScrollTop(page, qMaxDark)
      await page.waitForTimeout(200)
      await saveShot(page, theme, 'q-answered-dark.jpg')
      console.log('Saved q-answered-dark.jpg')

      // Today dark (1 frame: today-dark/000.jpg)
      const todayDarkDir = join(outDir, 'today-dark')
      freshDir(todayDarkDir)
      await page.goto(`${url}/#/pages/today/index`, { waitUntil: 'load' })
      await page.waitForSelector('text=今日目标', { timeout: 10000 })
      await page.waitForTimeout(1100)
      await saveShot(page, theme, 'today-dark/000.jpg')
      console.log('Saved today-dark/000.jpg')

      const loadedWeights = await page.evaluate(() =>
        [...document.fonts].filter(f => f.family.includes('Tsanger YuYang') && f.status === 'loaded').map(f => String(f.weight)),
      )
      console.log('[dark] Loaded Tsanger YuYang weights:', [...new Set(loadedWeights)].sort().join(', '))
      if (errors.length) console.warn('[dark] Console/page errors:', errors)
      await context.close()
    }

    writeFileSync(join(outDir, 'meta.json'), JSON.stringify(meta, null, 1), 'utf8')
    console.log('Wrote meta.json:', JSON.stringify(meta))
  } finally {
    await browser.close()
    server.close()
  }
}

const isolationRoot = realpathSync(mkdtempSync(join(tmpdir(), 'ctxa-film-screens-')))
try {
  console.log(`Building isolated client H5 in ${isolationRoot} ...`)
  const distDir = buildIsolatedH5(isolationRoot)
  console.log(`Capturing film screens to ${outDir} ...`)
  await captureAll(distDir)
  console.log('Done.')
} finally {
  const deps = join(isolationRoot, 'node_modules')
  if (existsSync(deps)) {
    try { rmdirSync(deps) } catch { rmSync(deps, { recursive: false, force: true }) }
  }
  rmSync(isolationRoot, { recursive: true, force: true })
  console.log('Cleaned up isolated copy.')
}
