import { WORDS } from './words'

export type QuizOption = {
  key: 'A' | 'B' | 'C' | 'D'
  en: string
  zh: string
  why: string
}

export type PassageSegment = {
  text: string
  evidence?: boolean
  target?: boolean
}

export type DepositQuiz = {
  id: string
  tabLabel: string
  passage: PassageSegment[]
  passageZh: string
  promptEn: string
  promptZh: string
  evidenceZh: string
  cmpGood: string
  cmpTrap: string
  answerKey: QuizOption['key']
  /** Index into DEPOSIT_SENSES matching this question's sense. */
  senseIndex: number
  options: QuizOption[]
}

export type DepositSense = {
  pos: string
  zh: string
  exampleEn: string
  target: string
  exampleZh: string
}

export const DEPOSIT_QUIZZES: DepositQuiz[] = [
  {
    id: 'deposit-sediment',
    tabLabel: '题 01 · deposit（实验沉积）',
    passage: [
      { text: 'During the lecture demonstration, cloudy water slowly became clear, leaving ' },
      { text: 'a soft ', evidence: true },
      { text: 'deposit', evidence: true, target: true },
      { text: ' of fine particles at the bottom of the cylinder', evidence: true },
      { text: '.' },
    ],
    passageZh: '在讲座演示中，浑浊的水逐渐变清，在量筒底部留下了一层由细小颗粒构成的松软沉积物。',
    promptEn: 'What does deposit refer to here?',
    promptZh: 'deposit 在这里指什么？',
    evidenceZh: '水变清后，细颗粒留在量筒底部，颗粒组成及底部位置共同支持「沉积物」这一词义。',
    cmpGood: 'B 表示颗粒沉降并在底部形成物质层，同时符合组成、沉降过程和底部位置。',
    cmpTrap: 'A（仍悬浮的细颗粒）抓住了“细颗粒”成分，但忽略了水变清且颗粒已留在底部的状态。',
    answerKey: 'B',
    senseIndex: 0,
    options: [
      {
        key: 'A',
        en: 'Fine particles still floating throughout the water.',
        zh: '仍分散悬浮在水中的细颗粒。',
        why: '抓住了细颗粒这一成分，但忽略了颗粒已经留在底部的状态。',
      },
      {
        key: 'B',
        en: 'A layer of particles that settled at the bottom.',
        zh: '沉降到底部后形成的一层颗粒。',
        why: '同时符合颗粒组成、沉降过程和底部位置。',
      },
      {
        key: 'C',
        en: 'The clear water poured into another container.',
        zh: '被倒入另一个容器的清水。',
        why: 'deposit 指颗粒物质，而非清水，文中也没有倒水操作。',
      },
      {
        key: 'D',
        en: "A crack forming in the cylinder's glass.",
        zh: '量筒玻璃上形成的一道裂缝。',
        why: '文中描述的是细颗粒积聚，没有玻璃破裂。',
      },
    ],
  },
  {
    id: 'deposit-security',
    tabLabel: '题 02 · deposit（仪器押金）',
    passage: [
      { text: 'To borrow a telescope from the campus observatory, Amir left a ' },
      { text: 'deposit', target: true },
      { text: ' that ' },
      { text: 'would be returned when he brought the instrument back undamaged', evidence: true },
      { text: '.' },
    ],
    passageZh:
      '为了从校园天文台借用望远镜，阿米尔交了一笔押金；在他完好无损地归还仪器后，这笔钱会退还。',
    promptEn: 'What does deposit mean in this context?',
    promptZh: 'deposit 在此语境中是什么意思？',
    evidenceZh: '钱会在仪器完好归还后退还，退还条件明确表明这笔钱具有担保性质，即「押金」。',
    cmpGood: 'D 准确解释了为保证仪器完好归还、满足条件后退还的临时担保安排。',
    cmpTrap: 'A（不退还的租金）同样涉及借用时交钱，但无法解释文中的完好退还条件。',
    answerKey: 'D',
    senseIndex: 1,
    options: [
      {
        key: 'A',
        en: 'A rental fee kept by the observatory.',
        zh: '由天文台收取且不退还的租金。',
        why: '同样涉及借用时交钱，但不退还的租金与本句明确的退还条件不符。',
      },
      {
        key: 'B',
        en: 'The full price paid to own the telescope.',
        zh: '为拥有望远镜而支付的全款。',
        why: '阿米尔是在借望远镜，之后还要归还，并非购买。',
      },
      {
        key: 'C',
        en: 'A payment for repairing an already broken telescope.',
        zh: '为维修一台已经损坏的望远镜而支付的钱。',
        why: '文中没有说望远镜已经损坏，也没有维修付款。',
      },
      {
        key: 'D',
        en: 'Money held as security for the borrowed telescope.',
        zh: '为借出的望远镜提供担保而暂时保留的钱。',
        why: '准确体现为了保证仪器完好归还而暂时交钱的含义。',
      },
    ],
  },
]

const depositWord = WORDS.find((w) => w.word === 'deposit')

// Order senses to align with the two quiz items: 沉积物 (1) → 押金 (0) → 存入银行 (2) → 使沉积 (3).
const SENSE_ORDER = [1, 0, 2, 3] as const

export const DEPOSIT_SENSES: DepositSense[] = SENSE_ORDER.flatMap((idx) => {
  const sense = depositWord?.senses[idx]
  const ex = sense?.examples[0]
  if (!sense || !ex) return []
  return [
    {
      pos: sense.pos,
      zh: sense.zh,
      exampleEn: ex.en,
      target: ex.t,
      exampleZh: ex.zh,
    },
  ]
})
