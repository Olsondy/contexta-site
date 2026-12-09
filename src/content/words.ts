// Real card content from the local "托福·综合词汇" release snapshot. Sample content, labelled 非官方内容 on the page.
export type Example = { en: string; t: string; zh: string }
export type Sense = { pos: string; zh: string; examples: Example[] }
export type Word = { word: string; senses: Sense[] }

export const WORDS: Word[] = [
  {
    word: 'tend',
    senses: [
      {
        pos: 'v.',
        zh: '往往会；倾向于',
        examples: [
          {
            en: 'Students tend to remember concepts better when they explain them to a partner.',
            t: 'tend',
            zh: '学生向同伴解释概念时，往往能更好地记住这些概念。',
          },
          {
            en: 'Small discussion groups tend to give each participant more time to speak.',
            t: 'tend',
            zh: '小型讨论组往往能给每位参与者更多发言时间。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '照料；照看',
        examples: [
          {
            en: 'Student volunteers tend the plants in the campus greenhouse.',
            t: 'tend',
            zh: '学生志愿者照料校园温室里的植物。',
          },
          {
            en: 'Nursing students learn how to tend to patients during their practical classes.',
            t: 'tend',
            zh: '护理专业的学生在实践课上学习如何照料病人。',
          },
        ],
      },
    ],
  },
  {
    word: 'vary',
    senses: [
      {
        pos: 'v.',
        zh: '存在差异；彼此不同',
        examples: [
          {
            en: 'Study spaces vary in size across the campus.',
            t: 'vary',
            zh: '校园各处的学习空间大小不一。',
          },
          {
            en: 'Research methods vary from one department to another.',
            t: 'vary',
            zh: '不同院系的研究方法有所不同。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '随时间或条件而变化',
        examples: [
          {
            en: 'Noise levels in the student center vary throughout the day.',
            t: 'vary',
            zh: '学生活动中心的噪声水平在一天中不断变化。',
          },
          {
            en: "Students' energy levels can vary with the amount of sleep they get.",
            t: 'vary',
            zh: '学生的精力水平可能随睡眠时长而变化。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '改变；使有所变化',
        examples: [
          {
            en: 'Lecturers can vary their examples to suit different audiences.',
            t: 'vary',
            zh: '讲课者可以调整例子，以适应不同的听众。',
          },
          {
            en: 'The students vary the water temperature during the laboratory experiment.',
            t: 'vary',
            zh: '学生们在实验室实验中改变水温。',
          },
        ],
      },
    ],
  },
  {
    word: 'range',
    senses: [
      {
        pos: 'n.',
        zh: '范围；上下限之间的区间',
        examples: [
          {
            en: 'The lecturer asked us to calculate the range of temperatures recorded in the greenhouse.',
            t: 'range',
            zh: '讲师让我们计算温室内记录到的温度范围。',
          },
          {
            en: 'Most students chose accommodation within a monthly price range of six hundred to eight hundred dollars.',
            t: 'range',
            zh: '大多数学生选择了月租在六百至八百美元之间的住处。',
          },
        ],
      },
      {
        pos: 'n.',
        zh: '一系列；多种不同的事物',
        examples: [
          {
            en: 'The campus writing center offers a range of workshops for new students.',
            t: 'range',
            zh: '校园写作中心为新生提供一系列不同的工作坊。',
          },
          {
            en: 'The professor used a wide range of examples to explain animal adaptation.',
            t: 'range',
            zh: '教授用多种不同的例子解释动物的适应现象。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '在一定范围内变化；涵盖从……到……的不同情况',
        examples: [
          {
            en: 'Student presentations range from brief summaries to detailed research reports.',
            t: 'range',
            zh: '学生的展示涵盖了从简短概述到详细研究报告的不同形式。',
          },
          {
            en: 'Temperatures in the laboratory can range from eighteen to twenty-four degrees.',
            t: 'range',
            zh: '实验室的温度可能在十八至二十四度之间变化。',
          },
        ],
      },
    ],
  },
  {
    word: 'settle',
    senses: [
      {
        pos: 'v.',
        zh: '解决争端、分歧或尚未确定的问题',
        examples: [
          {
            en: 'The students used their meeting notes to settle the disagreement about laboratory duties.',
            t: 'settle',
            zh: '学生们用会议记录解决了关于实验室职责的分歧。',
          },
          {
            en: 'More evidence is needed to settle the question raised during the lecture.',
            t: 'settle',
            zh: '需要更多证据来解决讲座中提出的问题。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '安顿下来，逐渐适应新的环境或生活',
        examples: [
          {
            en: 'Joining a study group helped Maya settle into campus life.',
            t: 'settle',
            zh: '加入学习小组帮助玛雅逐渐适应了校园生活。',
          },
          {
            en: 'New residents often need a few weeks to settle in.',
            t: 'settle',
            zh: '新住户通常需要几周时间才能安顿下来。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '沉降；下沉并停留在底部或某个表面',
        examples: [
          {
            en: 'The lecturer waited for the sand to settle at the bottom of the jar.',
            t: 'settle',
            zh: '讲师等待沙子沉降到罐子底部。',
          },
          {
            en: 'Dust can settle on laboratory equipment when it remains unused.',
            t: 'settle',
            zh: '实验室设备闲置时，灰尘可能会沉积在上面。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '经过考虑后选定或决定',
        examples: [
          {
            en: 'The research partners hope to settle on a topic by Friday.',
            t: 'settle',
            zh: '研究搭档希望在周五之前选定一个主题。',
          },
          {
            en: 'After comparing three locations, the students will settle on a site for their survey.',
            t: 'settle',
            zh: '比较三个地点之后，学生们将选定一个调查地点。',
          },
        ],
      },
    ],
  },
  {
    word: 'attract',
    senses: [
      {
        pos: 'v.',
        zh: '吸引；引起……的兴趣或注意',
        examples: [
          {
            en: 'The campus museum hopes to attract students with an exhibition about ocean life.',
            t: 'attract',
            zh: '校园博物馆希望通过一场关于海洋生物的展览吸引学生。',
          },
          {
            en: 'Clear diagrams can attract attention during a scientific lecture.',
            t: 'attract',
            zh: '清晰的图表能够在科学讲座中吸引注意。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '通过物理作用吸引，使靠近',
        examples: [
          {
            en: 'In the physics lecture, students watched a magnet attract small iron objects.',
            t: 'attract',
            zh: '在物理讲座上，学生们观看了一块磁铁吸引小铁件。',
          },
          {
            en: 'The lecturer used a charged comb to attract tiny pieces of paper.',
            t: 'attract',
            zh: '讲师用一把带电的梳子吸引小纸片。',
          },
        ],
      },
    ],
  },
  {
    word: 'deposit',
    senses: [
      {
        pos: 'n.',
        zh: '押金；作为担保而暂时交付的钱',
        examples: [
          {
            en: 'Students pay a refundable deposit when they borrow a laboratory camera.',
            t: 'deposit',
            zh: '学生借用实验室相机时要交一笔可退还的押金。',
          },
          {
            en: 'The housing office returned my deposit after checking the room.',
            t: 'deposit',
            zh: '住宿办公室检查房间后退还了我的押金。',
          },
        ],
      },
      {
        pos: 'n.',
        zh: '沉积物；逐渐积聚形成的一层物质',
        examples: [
          {
            en: 'The lecturer pointed to a thin deposit of sand inside the glass tank.',
            t: 'deposit',
            zh: '讲师指着玻璃水槽内一层薄薄的沙质沉积物。',
          },
          {
            en: 'Each group examined a mineral deposit under the microscope.',
            t: 'deposit',
            zh: '每个小组都在显微镜下观察了一处矿物沉积物。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '把钱存入银行账户',
        examples: [
          {
            en: "The club treasurer will deposit the cash into the club's bank account.",
            t: 'deposit',
            zh: '社团财务负责人会把这笔现金存入社团的银行账户。',
          },
          {
            en: 'I deposit part of my campus job earnings into a savings account.',
            t: 'deposit',
            zh: '我把校园兼职收入的一部分存入储蓄账户。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '使沉积；将物质留在某处',
        examples: [
          {
            en: 'Slow currents can deposit fine sand on the bottom of the experimental channel.',
            t: 'deposit',
            zh: '缓慢的水流会使细沙沉积在实验水道底部。',
          },
          {
            en: 'The lecturer explained how floods deposit mud across a valley floor.',
            t: 'deposit',
            zh: '讲师解释了洪水如何使泥沙沉积在谷底各处。',
          },
        ],
      },
    ],
  },
  {
    word: 'measure',
    senses: [
      {
        pos: 'v.',
        zh: '测量；测定大小、数量或程度',
        examples: [
          {
            en: 'Students measure the temperature of the water every five minutes.',
            t: 'measure',
            zh: '学生们每隔五分钟测量一次水温。',
          },
          {
            en: 'We will measure the length of the laboratory table in centimeters.',
            t: 'measure',
            zh: '我们将以厘米为单位测量实验室桌子的长度。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '评估；衡量成效、质量或重要性',
        examples: [
          {
            en: 'The research team will measure the impact of peer tutoring on student confidence.',
            t: 'measure',
            zh: '研究团队将评估同伴辅导对学生信心的影响。',
          },
          {
            en: 'Attendance alone cannot measure the success of a campus workshop.',
            t: 'measure',
            zh: '仅凭出席人数无法衡量校园工作坊是否成功。',
          },
        ],
      },
      {
        pos: 'n.',
        zh: '措施；为达到某个目的而采取的行动',
        examples: [
          {
            en: 'Installing brighter lights was a practical measure to improve safety near the library.',
            t: 'measure',
            zh: '安装更明亮的灯是改善图书馆附近安全状况的一项切实措施。',
          },
          {
            en: 'The college introduced one simple measure to reduce food waste.',
            t: 'measure',
            zh: '学院采取了一项简单措施来减少食物浪费。',
          },
        ],
      },
    ],
  },
  {
    word: 'establish',
    senses: [
      {
        pos: 'v.',
        zh: '建立；设立，使组织、设施或活动开始存在',
        examples: [
          {
            en: 'The university plans to establish a center for urban research.',
            t: 'establish',
            zh: '这所大学计划设立一个城市研究中心。',
          },
          {
            en: 'Students hope to establish a weekly discussion group after the lecture series.',
            t: 'establish',
            zh: '学生们希望在系列讲座结束后成立一个每周开展活动的讨论小组。',
          },
        ],
      },
      {
        pos: 'v.',
        zh: '查明；证实，通过证据确定某事',
        examples: [
          {
            en: 'The researchers need more data to establish whether noise affects concentration.',
            t: 'establish',
            zh: '研究人员需要更多数据来查明噪声是否影响注意力。',
          },
          {
            en: 'Repeated measurements helped the class establish the cause of the temperature difference.',
            t: 'establish',
            zh: '反复测量帮助全班查明了温差的原因。',
          },
        ],
      },
    ],
  },
]
