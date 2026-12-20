export type ReviewStatus = 'wait' | 'ok' | 'back'

export type ReviewWord = 'deposit' | 'vary' | 'measure' | 'tend' | 'range' | 'settle' | 'attract'

export type ReviewItem = {
  status: ReviewStatus
  version: number
  reason: string
}

export type ReviewMap = Record<ReviewWord, ReviewItem>

export type DraftLayer = {
  before: string
  mark?: string
  after?: string
  zh: string
}

export type AuditEntry = {
  id: number
  time: string
  action: string
  detail: string
}

export type BatchWord = ReviewWord | 'establish'

export type BatchItem = {
  status: 'draft' | 'fail'
  version: number
}

export type BatchMap = Record<BatchWord, BatchItem>

export type ReleaseEntry = {
  id: string
  count: number
  note: string
}

export type WorkflowStepMeta = {
  no: string
  title: string
  role: '助手' | '你'
  roleTone: 'accent' | 'neutral'
  desc: string
}

export const REVIEW_WORDS: readonly ReviewWord[] = [
  'deposit',
  'vary',
  'measure',
  'tend',
  'range',
  'settle',
  'attract',
]

export const BATCH_WORDS: readonly BatchWord[] = [
  'deposit',
  'vary',
  'measure',
  'tend',
  'range',
  'settle',
  'attract',
  'establish',
]

export const INITIAL_REVIEW_STATE: ReviewMap = {
  deposit: { status: 'wait', version: 1, reason: '' },
  vary: { status: 'wait', version: 1, reason: '' },
  measure: { status: 'wait', version: 1, reason: '' },
  tend: { status: 'ok', version: 1, reason: '' },
  range: { status: 'ok', version: 1, reason: '' },
  settle: { status: 'ok', version: 1, reason: '' },
  attract: { status: 'ok', version: 1, reason: '' },
}

export const INITIAL_BATCH_STATE: BatchMap = {
  deposit: { status: 'draft', version: 1 },
  vary: { status: 'fail', version: 0 },
  measure: { status: 'draft', version: 1 },
  tend: { status: 'draft', version: 1 },
  range: { status: 'draft', version: 1 },
  settle: { status: 'draft', version: 1 },
  attract: { status: 'draft', version: 1 },
  establish: { status: 'draft', version: 1 },
}

export const INITIAL_RELEASES: readonly ReleaseEntry[] = [
  { id: 'v2', count: 4, note: '当前生效 · tend / range / settle / attract' },
  { id: 'v1', count: 2, note: '历史版本 · tend / range' },
]

export const INITIAL_AUDIT_LOGS: readonly AuditEntry[] = [
  { id: 2, time: '10:08', action: '批准', detail: 'tend v1 · range v1 · settle v1 · attract v1' },
  { id: 1, time: '10:02', action: '确认方案', detail: '托福·综合词汇 · 校园生活（8 词）' },
]

export const STATUS_META: Record<ReviewStatus, { tone: 'wait' | 'ok' | 'bad'; label: string }> = {
  wait: { tone: 'wait', label: '待审核' },
  ok: { tone: 'ok', label: '已批准' },
  back: { tone: 'bad', label: '已退回' },
}

export const LAYER_LABELS = ['词卡', '阅读', '语境题', '逐项解析', '易混辨析'] as const

export const DRAFTS: Partial<Record<ReviewWord, readonly DraftLayer[]>> = {
  deposit: [
    {
      before: 'Students pay a refundable ',
      mark: 'deposit',
      after: ' when they borrow a laboratory camera.',
      zh: 'n. 押金；沉积物 / v. 存入；使沉积。学生借用实验室相机时要交一笔可退还的押金。',
    },
    {
      before: 'To borrow a telescope from the campus observatory, Amir left a ',
      mark: 'deposit',
      after: ' that would be returned when he brought the instrument back undamaged.',
      zh: '为了从校园天文台借用望远镜，阿米尔交了一笔押金；在他完好无损地归还仪器后，这笔钱会退还。',
    },
    {
      before:
        'What does deposit mean in this context? — D. Money held as security for the borrowed telescope.',
      zh: 'deposit 在此语境中是什么意思？正确项 D：为借出的望远镜提供担保而暂时保留的钱。',
    },
    {
      before: '依据：would be returned when he brought the instrument back undamaged。',
      zh: 'A 为不退还租金，与退还条件矛盾；B 为购买全款；C 为维修费用；D 准确表达担保押金。',
    },
    {
      before: '最强迷惑项对比：A（不退还租金）vs D（可退还担保金）。',
      zh: '两项都涉及借用时交钱，但 A 无法解释归还后退钱的安排，D 是唯一吻合语境的解释。',
    },
  ],
  vary: [
    {
      before: 'Research methods ',
      mark: 'vary',
      after: ' from one department to another.',
      zh: 'v. 存在差异；随条件变化；改变。不同院系的研究方法有所不同。',
    },
    {
      before: 'The campus library found that demand for group rooms can ',
      mark: 'vary',
      after: ' during the semester.',
      zh: '校园图书馆发现，小组讨论室的需求可能在学期中变化。',
    },
    {
      before: 'What does vary mean here? — B. Change from one week to another.',
      zh: '涵盖上升和下降两个方向的变化。',
    },
    {
      before: '依据：rising before popular talks and falling during busy periods。',
      zh: 'A 漏掉减少趋势；C 与原文相反；D 过度推断；B 完整覆盖增减变化。',
    },
    {
      before: '最强迷惑项对比：A（持续增加）vs B（每周变化）。',
      zh: 'vary 不表示单向增长，原文明确提到繁忙期人数会下降。',
    },
  ],
  measure: [
    {
      before: 'Installing brighter lights was a practical ',
      mark: 'measure',
      after: ' to improve safety.',
      zh: 'n. 措施 / v. 测量；评估。安装更明亮的灯是改善安全状况的一项切实措施。',
    },
    {
      before: 'The research team will ',
      mark: 'measure',
      after: ' the impact of peer tutoring on student confidence.',
      zh: '研究团队将评估同伴辅导对学生信心的影响。',
    },
    {
      before: 'What does measure mean in this sentence? — A. Evaluate the effect of.',
      zh: '在抽象名词 impact 前表示衡量评估。',
    },
    {
      before: '依据：impact of peer tutoring on student confidence。',
      zh: '宾语为抽象成效，而非物理长度或重量。',
    },
    {
      before: '最强迷惑项对比：物理测量 vs 成效评估。',
      zh: 'measure 接 temperature/length 表物理测量，接 impact/success 表评估。',
    },
  ],
}

export const WORKFLOW_STEPS: readonly WorkflowStepMeta[] = [
  {
    no: '01',
    title: '澄清需求',
    role: '助手',
    roleTone: 'accent',
    desc: '先查真实词本与已有内容，再按组提问，每组附建议，你选定的才算数。',
  },
  {
    no: '02',
    title: '确认方案',
    role: '你',
    roleTone: 'neutral',
    desc: '精确到词本、主题与每一个词，标出新登记词；确认前不建任何数据。',
  },
  {
    no: '03',
    title: '后台逐词起草',
    role: '助手',
    roleTone: 'accent',
    desc: '每个词单独执行，失败可重试；不满意可写说明让助手出新版本，旧版保留。',
  },
  {
    no: '04',
    title: '审核定稿',
    role: '你',
    roleTone: 'neutral',
    desc: '单条或批量批准最多 100 条，退回必填原因；批准代表文本冻结，不等于发布。',
  },
  {
    no: '05',
    title: '发布、回滚与审计',
    role: '你',
    roleTone: 'neutral',
    desc: '只发已批准词条，回滚只需重新启用旧版；所有关键动作自动记入审计。',
  },
]
