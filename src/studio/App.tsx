import { type ReactNode, useEffect, useRef } from 'react'
import loomMark from '../assets/edition-loom-mark.webp'
import { STUDIO_ADMIN_URL } from '../content/site'
import { Footer } from '../shared/Footer'
import { ThemeToggle } from '../shared/ThemeToggle'
import { TopBar } from '../shared/TopBar'
import { mountWorkspace } from './kit/chat'
import { mountBatch, mountClarify, mountEntry, mountProposal, mountQuery } from './kit/demos'
import { mountAuditLog, mountRelease, mountReviewDesk } from './kit/desk'

type Mount = (el: HTMLElement) => () => void

const brand = (
  <>
    <img className="mark logo" src={loomMark} alt="" width={26} height={26} />
    Edition Loom
  </>
)

/** A client-only demo: the container is prerendered empty and filled once the page hydrates. */
function Demo({ mount, className = 'demo' }: { mount: Mount; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => (ref.current ? mount(ref.current) : undefined), [mount])
  return <div className={className} ref={ref} />
}

const STEPS = [
  ['you', '你', '说需求', '用平常的话描述要什么内容。'],
  ['', '助手', '问清楚、出方案', '查数据、逐组提问，整理成一张方案。'],
  ['you', '你', '确认方案', '确认之后才开工，之前什么都不会建。'],
  ['', '助手', '后台起草', '逐词生成草稿，失败可重试。'],
  ['you', '你', '审核、发布', '批准或退回，再按词本发布。'],
] as const

type Feature = {
  id?: string
  tag: string
  title: ReactNode
  body: string
  points: string[]
  mount: Mount
}

const FEATURES: Feature[] = [
  {
    id: 'f1',
    tag: '内容助手 · 澄清',
    title: (
      <>
        说清要什么，
        <br />
        剩下的它来问。
      </>
    ),
    body: '不用填表。用平常的话说需求，助手先查真实的词本和内容数据，再按顺序把没说清的问清楚：学习用途、用途要求、词本去向、生成目标、训练形式。每组问题都附建议，你选定或自己填写的才算数。',
    points: [
      '先查后问：词本、主题、已有内容都从业务数据里读',
      '一组一组问，可以翻页作答，最后一次提交',
      '推荐的词要你明确采用，也可以换成自己的词表',
      '已经审核通过的内容可以直接复用，不必重新生成',
    ],
    mount: mountClarify,
  },
  {
    tag: '方案确认',
    title: (
      <>
        确认之前，
        <br />
        什么都不会建。
      </>
    ),
    body: '问清楚之后，助手把要求整理成一张方案卡：去哪本词本、用哪个主题、精确到每一个词、每个词要哪些内容。你点确认的那一刻，系统才登记新词、收录进词本、创建后台批次；任何一步失败，就全部撤回。',
    points: [
      '方案逐项写明，没有内部字段',
      '还没登记的新词会在卡上标出来',
      '确认后方案冻结，后台只按它执行',
      '同一个会话，可以接着谈下一个需求',
    ],
    mount: mountProposal,
  },
  {
    tag: '内容助手 · 查询',
    title: (
      <>
        问它进度，
        <br />
        直接拿到答案。
      </>
    ),
    body: '不只是起草。词本还缺哪些内容、审核做到哪了、后台任务跑到哪一步，直接问助手。它调用授权的查询工具读取业务数据来回答；查询只读，不会改动任何内容。',
    points: [
      '词本查询：成员、主题、哪些还没有内容',
      '内容统计：待审核、已批准、已退回',
      '任务查询：批次进度、失败原因',
      '每次查询都记在对话轨迹里，展开就能看到它查了什么',
    ],
    mount: mountQuery,
  },
  {
    tag: '词条内容',
    title: (
      <>
        一个词，
        <br />
        一套完整的内容。
      </>
    ),
    body: '每个词条按方案生成五部分：词卡、阅读、语境题、逐项解析、易混辨析。内容要先通过结构和一致性检查才会保存成草稿；检查不过的，不会留下半成品。',
    points: [
      '检查不通过就判为失败，不交半成品',
      '草稿可以人工修改，改完自动重新检查',
      '也可以手工新建一份内容，同样要走审核',
    ],
    mount: mountEntry,
  },
  {
    tag: '后台批次',
    title: (
      <>
        成批起草，
        <br />
        逐个词可控。
      </>
    ),
    body: '方案确认后，后台按词逐个生成。每个词单独执行，一个失败不影响其他；失败的可以重试，不满意的可以写一段说明让助手重写。每次重写都是新版本，旧版本和执行记录都保留。',
    points: [
      '逐词执行，进度实时可见',
      '失败可以重试，必要时换一个模型',
      '带说明重新生成：说明最多 500 字，不能改方案要求',
      '每份草稿附质量等级，点开能看原因',
    ],
    mount: mountBatch,
  },
  {
    id: 'review',
    tag: '审核台',
    title: (
      <>
        每一份草稿，
        <br />
        都过你这一关。
      </>
    ),
    body: '草稿送审后进入审核队列。词卡、阅读、题目和解析放在一起看；检查通过的才能批准，有问题就退回草稿，原因必填。批准意味着文本冻结，但学习者还看不到，发布是另外一步。',
    points: [
      '单条批准，或一次批量批准最多 100 条',
      '退回必须写原因，批量退回共用一条',
      '批准 = 文本冻结，不等于发布',
      '每次批准、退回都写进审计记录',
    ],
    mount: mountReviewDesk,
  },
  {
    tag: '发布与回滚',
    title: (
      <>
        准备好多少，
        <br />
        就发布多少。
      </>
    ),
    body: '按词本发布：挑出已批准的词条组成新版本，激活后学习端才读得到。同一本词本同一时间只有一个版本生效；已发布的版本不再改动，要回退就重新启用旧版本。正在练的人不受影响，用开始时那一版练完。',
    points: [
      '只发布已准备好的部分，其余留到下一版',
      '已发布版本冻结，修正走新版本',
      '回滚 = 重新启用历史版本',
      '进行中的练习不会被打断',
    ],
    mount: mountRelease,
  },
  {
    tag: '可追溯',
    title: (
      <>
        谁、什么时候、
        <br />
        做了什么。
      </>
    ),
    body: '确认方案、批准、退回、重试、发布、回滚、权限变更，都写进审计记录。每个版本都知道自己来自哪个方案、哪一次执行。右边这份记录，会跟着你刚才在页面上的操作实时更新。',
    points: [
      '关键操作都留审计',
      '历史版本、执行记录不删除、不覆盖',
      '谁能批准、谁能发布，按角色授权',
    ],
    mount: mountAuditLog,
  },
]

function Hero() {
  return (
    <section className="h-hero" aria-labelledby="hero-title">
      <div className="h-top">
        <div>
          <p className="kicker">Edition Loom · Content Operations Studio</p>
          <h1 id="hero-title">
            <span>内容助手起草，</span>
            <span>你审核定稿。</span>
          </h1>
        </div>
        <div className="h-lead">
          <p>
            Edition Loom 是 Contexta
            的内容工作台。你用对话告诉内容助手要什么内容，它把要求问清楚、拿出方案；你确认后，它在后台成批起草。每一份草稿都要经过你审核，批准后再按词本发布到学习端。
          </p>
          <div className="acts">
            <a className="btn" href={STUDIO_ADMIN_URL}>
              进入管理端
            </a>
            <a className="btn line" href="#f1">
              看看怎么工作
            </a>
          </div>
          <p className="sample">下方为示例对话与示例数据 · 托福·综合词汇 · 非官方内容</p>
        </div>
      </div>
      <Demo mount={mountWorkspace} className="workspace" />
      <ol className="overview" aria-label="流程总览">
        {STEPS.map(([cls, who, title, text]) => (
          <li key={title}>
            <span className={cls ? `who ${cls}` : 'who'}>{who}</span>
            <b>{title}</b>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Features() {
  return FEATURES.map((f, i) => {
    const n = String(i + 1).padStart(2, '0')
    return (
      <section
        className={i % 2 ? 'feat wrap flip' : 'feat wrap'}
        id={f.id}
        key={f.tag}
        aria-labelledby={`f${i + 1}-t`}
      >
        <div className="txt">
          <p className="idx">
            <b>{`//${n}`}</b>
            {f.tag}
          </p>
          <h2 id={`f${i + 1}-t`}>{f.title}</h2>
          <p>{f.body}</p>
          <ul className="pts">
            {f.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <Demo mount={f.mount} />
      </section>
    )
  })
}

function Bound() {
  return (
    <section className="bound wrap" aria-labelledby="bound-title">
      <p className="kicker">Who does what</p>
      <h2 id="bound-title">
        助手负责<em>多</em>，
        <br />
        你负责<em>对</em>。
      </h2>
      <div className="sides">
        <div className="side agent">
          <h3>助手</h3>
          <ul>
            <li>查词本、内容统计和任务</li>
            <li>问清要求，推荐选词</li>
            <li>出方案，等你确认</li>
            <li>后台成批起草，只交草稿</li>
            <li className="no">批准、发布、改历史</li>
          </ul>
        </div>
        <div className="seam" aria-hidden="true">
          <svg viewBox="0 0 40 400" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M20 0C4 50 4 100 20 150C36 200 36 250 20 300C4 350 12 380 20 400"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
        <div className="side human">
          <h3>你</h3>
          <ul>
            <li>说需求，确认方案</li>
            <li>逐条审核，批准或退回</li>
            <li>退回写明原因</li>
            <li>按词本发布，需要时启用旧版</li>
          </ul>
        </div>
      </div>
    </section>
  )
}

export function App() {
  return (
    <>
      <TopBar label="Edition Loom" brand={brand}>
        <a className="hide-sm" href="#review">
          审核
        </a>
        <a className="hide-sm" href="/">
          Contexta
        </a>
        <ThemeToggle />
        <a className="go" href={STUDIO_ADMIN_URL}>
          进入管理端
        </a>
      </TopBar>
      <main>
        <Hero />
        <Features />
        <Bound />
        <section className="enter wrap" aria-labelledby="enter-title">
          <h2 id="enter-title">给做内容的人。</h2>
          <div className="entry">
            <div>
              <p className="name">
                <small>Team only</small>Edition Loom 管理端
              </p>
              <a className="btn" href={STUDIO_ADMIN_URL}>
                进入管理端
              </a>
            </div>
            <div>
              <p className="name">
                <small>For learners</small>想练单词？
              </p>
              <a className="btn line cross" href="/">
                了解 Contexta
              </a>
            </div>
          </div>
          <Footer brand={brand}>
            <a href="/">Contexta</a>
          </Footer>
        </section>
      </main>
    </>
  )
}
