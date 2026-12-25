export interface PortfolioProject {
  id: string;
  index: string;
  category: string;
  title: string;
  role: string;
  summary: string;
  stage?: string;
  problem: string;
  decision: string;
  processTitle?: string;
  steps: { title: string; description: string }[];
  outcome: string;
  metrics?: { label: string; value: string }[];
  liveUrl?: string;
  embedDemo?: boolean;
  demoUnavailable?: boolean;
  demoPortrait?: boolean;
  linkLabel?: string;
  sourceUrl?: string;
  image?: string;
  imageAlt?: string;
  indexNote?: string;
}

export interface PortfolioWork extends PortfolioProject {
  image: string;
  cardImage: string;
  accentColor: string;
  indexNote: string;
}

export interface DominoCanvasItem {
  id: string;
  workId?: string;
  title: string;
  year: string;
  image: string;
  isHalftoneBridge?: boolean;
}

export interface TimelineChapter {
  id: string;
  period: string;
  phase: string;
  headline: string;
  entries: {
    title: string;
    detail?: string;
    body?: string;
    points?: { label: string; text: string }[];
    links?: { label: string; url: string }[];
  }[];
  /** Target scrape progress when this milestone sits at reading center */
  scrapeTarget: number;
}

export interface ResearchPublication {
  id: string;
  venue: string;
  category: '产品随笔' | '教育学研究' | '国际会议';
  title: string;
  subtitle: string;
  authors: string;
  abstract: string;
  contributions: string[];
  url?: string;
  fullText?: string;
}

export const MAX_THEATER_PROGRESS = 1.0; // Complete 5-Act Theater (0% -> 100%)

export function referenceText(item: ResearchPublication) {
  return [item.authors, item.title, item.venue, item.subtitle, item.url].filter(Boolean).join('\n');
}

const email = '51284102015@stu.ecnu.edu.cn';

export const RESUME_SCRIPT = {
  brand: {
    name: 'THE YELLOW HOUSE',
    author: '楼婧怡 · Jingyi Lou',
    tagline: 'AI 产品 · 上海 / 杭州',
    email,
  },
  chapters: [
    { id: 'act-1', label: 'ACT I', title: 'The Yellow House · 楼婧怡', theaterProgress: 0.0, available: true },
    { id: 'act-1-wind', label: 'ACT I · B', title: '阿尔勒的风', theaterProgress: 0.09, available: true },
    { id: 'act-2-exhibition', label: 'ACT II', title: 'Gallery · 项目选集', theaterProgress: 0.336, available: true },
    { id: 'act-3', label: 'ACT III', title: 'My Journey · 学业与经历', theaterProgress: 0.43, available: true },
    { id: 'act-4', label: 'ACT IV · A', title: '工坊 · 技术实践时间线', theaterProgress: 0.70, available: true },
    { id: 'act-4-research', label: 'ACT IV · B', title: 'Thoughts & Research · 研究手记', theaterProgress: 0.837, available: true },
    { id: 'act-5', label: 'ACT V', title: 'Correspondence · 联系我', theaterProgress: 0.985, available: true },
  ],
  act1: {
    identity: '楼婧怡 · Aloof',
    focus: 'AI 产品',
    headline: 'Making ideas appear.',
    sublineTop: '伟大的事，是由一件件小事连在一起的。',
    sublineBottom: '—— 梵高致提奥，1882 年（节译）',
    ctaLabel: '进入画廊',
    footerCopy: '01 试玩产品　02 学业经历　03 研究手记',
  },
  act3: {
    marker: 'MY JOURNEY',
    nextActTeaser: 'ACT IV · THOUGHTS & RESEARCH',
    milestones: [
      {
        id: 'education',
        period: 'My Journey',
        phase: '学业背景',
        headline: 'Education',
        entries: [
          {
            title: '华东师范大学',
            detail: '课程与教学论 · 学术型硕士 · 2025.09 至今',
            body: '推免入学，2028 届，研究方向为教育测量。已发表 SSCI 一区论文 1 篇、C 刊论文 2 篇，另有 1 篇第一作者论文获 AERA 2027 年会录用。',
          },
          {
            title: '杭州师范大学',
            detail: '小学教育（数学）· 本科 · 2020.09–2025.06',
            body: '综合排名 2 / 287。国家奖学金、三次省政府奖学金、浙江省优秀毕业生。',
          },
        ],
        scrapeTarget: 0,
      },
      {
        id: 't-01',
        period: '01',
        phase: '理解用户',
        headline: 'Understanding People',
        entries: [
          { title: '莳光之礼 · 新媒体运营', body: '独立冷启动品牌小红书。根据评论和互动数据迭代选题、标题与图文结构，2022 年 11 月至 2023 年 1 月实习期间从 0 做到 5,000 多名粉丝。' },
          { title: '华东师大教育学部 · 国际事务助理', detail: 'GEDF 2026 · 行政工作自动化 Agent', body: '为全球教育学院院长论坛搭建邀约 Agent，通过 IMAP 只读接入官方邮箱，从回信提取参会意向、签证和行程需求，回填台账。信息不明确时标记待确认，由我核实并回复。台账覆盖 199 所院校、266 位嘉宾。' },
        ],
        scrapeTarget: 0.14,
      },
      {
        id: 't-02',
        period: '02',
        phase: '理解学习',
        headline: 'Learning How We Learn',
        entries: [
          { title: '好好搭搭 · AI 课程讲师', body: '为 40 多名青少年独立设计并讲授 23 节 AI 应用与 Python 创意编程课，根据课堂反馈调整任务难度。' },
          { title: '教育科研工作坊 · 量化分析负责人', body: '指导 6 项实证研究，累计开展 26 次方法辅导，涵盖问卷设计、数据分析和结果解释。' },
        ],
        scrapeTarget: 0.42,
      },
      {
        id: 't-03',
        period: '03',
        phase: '走进 AI 产品',
        headline: 'Building with AI',
        entries: [
          {
            title: '阶跃星辰 · AI 产品运营实习生',
            detail: 'StepFun · 2026.08–2026.11',
            points: [
              { label: '模型邀测', text: '组织 2 次新模型邀测，招募 300+ 核心开发者，回收 100+ 条反馈，推动优化 10+ 项功能。' },
              { label: '用户调研', text: '结合 8 场深访、45 份问卷和 2,500+ 条反馈，归纳 15 类痛点，提出 21 条分级建议。' },
              { label: '模型评测', text: '完成 100+ 次单轮、多轮及竞品横评，结合执行日志和产物区分模型能力短板与工具链故障。' },
              { label: '社区运营', text: '整理 9 类开发者问题处理指引，搭建海外社区反馈自动收集与分发流程。' },
              { label: '活动运营', text: '推进 14 项赞助活动，整理出 1,271 名开发者的去重名单，策划 StepCLI 体验营等自办活动。' },
            ],
          },
          {
            title: 'XfluenceAI · AI 产品协作 / 内容运营实习生',
            detail: '2026.06–2026.08',
            points: [
              { label: 'AI 工具与看板', text: '协作开发 XHunt AI 插件、发文 Agent 和数据看板，支持 3 个主账号和 10 个矩阵号批量分发。' },
              { label: '海外账号运营', text: '发布 30+ 篇图文和 30+ 条 AI 视频，三个月总阅读 50 万+，主账号净增粉丝 2 万+。' },
            ],
          },
        ],
        scrapeTarget: 0.72,
      },
      {
        id: 't-04',
        period: '04',
        phase: '连接人与想法',
        headline: 'Bringing People Together',
        entries: [
          {
            title: '旦点 AI 社区 · 联合发起人',
            detail: '2026.07 至今',
            body: '联合发起跨校 AI 社区，汇聚 300 多名学生、创业者和行业从业者。邀请奇绩创坛创始成员等嘉宾，举办 3 期 AI After Hours，并推进 Founder Circle 创业陪跑系列，推动校企协同孵化。',
            links: [
              { label: 'AI After Hours Vol.4 · 高效学习与交付', url: 'https://mp.weixin.qq.com/s/0sG8YEpJCX3r3NHKb5Nt9g' },
              { label: 'Founder Circle Vol.1 · 创业 Demo Day', url: 'https://mp.weixin.qq.com/s/KiLkXelQsKikG8kbcLY7dw' },
              { label: 'AI After Hours Vol.3 · AI 创业落地', url: 'https://mp.weixin.qq.com/s/gC16bquD5gXArPO04AbRXQ' },
              { label: 'AI After Hours Vol.2 · 进入 AI 行业', url: 'https://mp.weixin.qq.com/s/ZpOH2yi9uQrbiPco6y3Nng' },
            ],
          },
          {
            title: 'EduLink 教育此间 · 联合创始人',
            body: '为 300 多名社区成员交替组织工作坊和直播。',
            points: [
              { label: '线下「此间造物」', text: '从真实教学需求出发，带参与者用 AI 制作教育小程序，现场展示作品、互相点评。' },
              { label: '线上「此间会客厅」', text: '邀请实践者直播拆解自己的 AI 工具，分享从发现问题到日常使用的过程。' },
              { label: '飞书知识库', text: '把两类活动的回放、参与者作品、操作指南和工具模板按主题归档，方便成员跟着案例动手实践。' },
            ],
            links: [{ label: 'EduLink 飞书知识库', url: 'https://my.feishu.cn/docx/Wh7cdUajlorYzpxgDTjcBSBAnvb' }],
          },
        ],
        scrapeTarget: 0.96,
      },
    ] as TimelineChapter[],
  },
  act4: {
    workshopBadge: '工坊 · 技术实践时间线',
    workshopHeadline: '从教育走向 AI',
    workshopCta: '阅读研究与随笔',
    workshopReflection: '边界往往不在事物之中，而在观看者的定见里。保持好奇，就是拒绝只透过同一扇窗注视世界，在视域的移动中重获自由。',
    workshopSteps: [
      { date: '2023', label: '探索新技术', body: '收集全国教育督导政策时，我参考 CSDN 示例，第一次用 GPT 写爬虫。' },
      { date: '2025', label: '探索 AI 工作流（Workflow）', body: '用 n8n 把海外教育政策的检索、筛选、撰稿和邮件投递串成一条自动化流程。' },
      { date: '2026 年初', label: '在清年阁系统学习大模型', body: '开始追问模型如何生成回答，为什么同一个问题换种问法，结果就不同。' },
      { date: '2026 年 3 月', label: '开始 Vibe Coding', body: '在 VS Code 里装上 AI 编程插件，把想法拆成一个个功能，边做原型边试用。' },
      { date: '2026 年下半年', label: '开发并上线产品', body: '上线 AI 整卷批改，供 13 位教师日常使用，按反馈优化同题复核。' },
    ],
    archiveSubtitle: 'Thoughts & Research',
    archiveHeadline: '研究手记',
    figCaptionTitle: 'FIG. 01 — 透视框',
    nextActTeaser: '继续滚动，前往书桌 ↓',
    publications: [
      {
        id: 'pub-01',
        category: '产品随笔',
        venue: '信息论与语言模型',
        title: 'AI 为什么容易写出相似的内容？',
        subtitle: '请几个模型分别为时间写一个比喻，为什么总能遇见一条河？',
        authors: '楼婧怡 · 《生成式 AI 的信息熵困境》',
        abstract: '如果一个写作助手给出十种措辞，却只提供一种理解，我们该怎样评价它？从生成机制、创作表现到学习场景，看看多样性在哪一步消失。',
        contributions: [
          '生成机制 · 模型如何在候选表达之间分配概率？',
          '创作表现 · 一篇故事写得更好了，一组故事会不会反而更像？',
          '学习与使用 · 改变受众、约束和视角，再比较答案背后的假设。',
        ],
        url: 'https://www.xiaohongshu.com/explore/6ad2e62e000000001b032f7e',
        fullText: '/notes/ai-entropy.html',
      },
      {
        id: 'pub-02',
        category: '产品随笔',
        venue: '教育 AI · 评测',
        title: 'AI 评语怎样评估才有用？',
        subtitle: '模拟学生改对了，真实学生换一道题还能独立完成吗？',
        authors: '楼婧怡 · 小红书',
        abstract: '一条评语可以让学生立刻改对答案。要知道学生是否理解了出错的原因，还要看看提示撤去之后发生了什么。',
        contributions: ['评语指出了哪一步出了问题？', '在新题里，学生能自己判断下一步怎么做吗？'],
        url: 'https://www.xiaohongshu.com/explore/6ad0d939000000001803890b',
      },
      {
        id: 'pub-03',
        category: '产品随笔',
        venue: '教育 AI · OmniEdu',
        title: '怎么训练一个懂教学的模型？',
        subtitle: '从 OmniEdu 看模型怎样发现学习困难，选择提示、追问或讲解。',
        authors: '楼婧怡 · 小红书',
        abstract: '学生卡在一道题上时，直接讲解、给一点提示和再追问一句，会把这堂课带向不同的方向。',
        contributions: ['模型怎样从作答中识别学习困难？', '学生回应之后，模型如何调整教学策略？'],
        url: 'https://www.xiaohongshu.com/explore/6aea8432000000001a0202ca',
      },
      {
        id: 'pub-04',
        category: '产品随笔',
        venue: '研究写作 · 工作流',
        title: '大修，请把审稿意见做成工作台',
        subtitle: '如何把一封长长的审稿信拆成可以逐条推进的修订任务？',
        authors: '楼婧怡 · 小红书',
        abstract: '从研究写作里的具体任务出发，把审稿意见、正文修改和回复放在一起看。',
        contributions: ['哪些意见需要一起处理？', '怎样核对每条回复对应的稿件改动？'],
        url: 'https://www.xiaohongshu.com/user/profile/5f142fc6000000000101c7b4/6b239be3000000000d0050d3',
      },
      {
        id: 'pub-05',
        category: '教育学研究',
        venue: '2026 · 全球教育展望 · C 刊',
        title: '智能时代STEM教育的国际经验与中国进路——第23届上海国际课程研讨会综述',
        subtitle: '第一作者 · 2026 年第 11 期，137–147 页',
        authors: '楼婧怡、刘芷萱',
        abstract: '围绕第 23 届上海国际课程研讨会，梳理智能时代 STEM 教育的国际经验及其对中国课程实践的启发。',
        contributions: ['不同教育情境下，STEM 课程如何回应技术变化？', '国际经验如何与中国学校的课堂实践衔接？'],
        url: 'https://wgjn.cbpt.cnki.net/portal/journal/portal/client/paper/1e2f9af28db430165a98e34231fcc61b',
      },
      {
        id: 'pub-06',
        category: '教育学研究',
        venue: '2026 · 华东师范大学学报（教育科学版）· C 刊',
        title: '超越“认知减负”：“理想困难”视角下的认知负荷再思考',
        subtitle: '第四作者 · 第 44 卷第 11 期，64–78 页',
        authors: '王哲、程超、朱天润、楼婧怡',
        abstract: '当学习变得更轻松，知识也会记得更牢吗？从“理想困难”的视角重新审视认知负荷与学习效果之间的关系。',
        contributions: ['哪些负担会妨碍理解？', '哪些需要付出努力的环节值得在教学设计中保留？'],
        url: 'https://xbjk.ecnu.edu.cn/CN/Y2026/V44/I11/64',
      },
      {
        id: 'pub-07',
        category: '教育学研究',
        venue: '2026 · Acta Psychologica · SSCI',
        title: 'Closed-book drawing enhances learning despite prior-knowledge differences',
        subtitle: '第二作者 · 271, 108147 · 2026 年 12 月 2 日在线发表',
        authors: 'Jingyi Lou · 第二作者',
        abstract: '合上书，凭记忆把刚学过的内容画出来。研究考察这种学习方式的作用，以及先前知识的差异是否影响它的效果。',
        contributions: ['从记忆中重建图像，需要学习者做哪些加工？', '已有知识水平不同的学习者，能否都从闭卷绘图中获益？'],
        url: 'https://pubmed.ncbi.nlm.nih.gov/43125799/',
      },
      {
        id: 'aera-2027',
        category: '国际会议',
        venue: 'AERA 2027',
        title: 'Beyond Recall and Comprehension: Seductive Details, Achievement Goals, and Logical Reasoning',
        subtitle: '第一作者 · AERA 2027 年会录用',
        authors: 'Jingyi Lou · 第一作者',
        abstract: '当材料里出现有趣却偏离主题的细节时，学习者的逻辑推理表现会怎样变化？',
        contributions: ['把观察范围从回忆与理解拓展到逻辑推理。', '考察成就目标与诱惑性细节之间的关系。'],
      },
      {
        id: 'note-farm',
        category: '产品随笔',
        venue: '编程学习',
        title: '编程农场 vs 编程星露谷',
        subtitle: '把编程学习放进农场，什么会让人愿意回来？',
        authors: '楼婧怡 · 小红书',
        abstract: '从两种农场体验出发，思考游戏与编程学习之间的关系。',
        contributions: ['学习者能自己决定今天做什么吗？', '代码的改变怎样在农场里被看见？'],
        url: 'https://xhslink.cn/o/6JJSSg5oHFG',
      },
      {
        id: 'note-story',
        category: '产品随笔',
        venue: '产品表达',
        title: '如何做好 AI 产品叙事？',
        subtitle: '用户第一次看见产品时，最需要听懂什么？',
        authors: '楼婧怡 · 小红书',
        abstract: '从使用场景讲起，让人看见 AI 改变了任务中的哪一步。',
        contributions: ['谁会遇到这个问题？', '用哪一次操作最能说明产品的价值？'],
        url: 'https://xhslink.cn/o/7IB1sIlZrbO',
      },
      {
        id: 'note-spec',
        category: '产品随笔',
        venue: 'AI 编程',
        title: '规范驱动的 Vibe Coding 全流程',
        subtitle: '从写清需求到验收结果，如何与 AI 一起做产品？',
        authors: '楼婧怡 · 小红书',
        abstract: '把想法写成可执行的规范，再回到真实的使用路径检查实现。',
        contributions: ['动手前，哪些边界需要写清？', '怎样判断生成的功能符合预期？'],
        url: 'https://xhslink.cn/o/37ep8178DjL',
      },
    ] as ResearchPublication[],
  },
  act5: {
    headlineTop: '楼婧怡',
    headlineBottom: 'Aloof',
    sublineTop: 'AI 产品 · 上海 / 杭州',
    writeCta: '写一封信',
    links: [
      { label: email, href: `mailto:${email}` },
      { label: 'GitHub', href: 'https://github.com/aaaloooooof' },
      { label: '小红书 @aaaloooooof', href: 'https://xhslink.cn/m/9AVXSTHRclc' },
    ],
  },
  dominoes: [
    {
      id: 'domino-1',
      workId: 'work-02',
      title: 'LearnLoop',
      year: '2024',
      image: '/assets/paintings/work-02-chromatic-field.png',
    },
    {
      id: 'domino-2',
      workId: 'work-01',
      title: 'AI 整卷批改',
      year: '2024',
      image: '/assets/paintings/domino-02-bedroom-study.png',
    },
    {
      id: 'domino-3',
      workId: 'work-04',
      title: 'MILOU 迷楼镜中人',
      year: '2025',
      image: '/assets/paintings/work-04-nocturne-archive.png',
    },
    {
      id: 'domino-4',
      workId: 'work-03',
      title: '五金公司 ERP',
      year: '2025',
      image: '/assets/paintings/work-03-perspective-frame.png',
    },
    {
      id: 'domino-5',
      workId: 'work-01',
      title: 'AI 整卷批改',
      year: '2025',
      image: '/assets/paintings/work-01-yellow-house.png',
    },
    {
      id: 'domino-6',
      workId: 'work-02',
      title: 'LearnLoop',
      year: '2026',
      image: '/assets/paintings/domino-06-sunflowers.png',
      isHalftoneBridge: true,
    },
  ] as DominoCanvasItem[],
  works: [
    {
      id: 'work-01',
      index: '01',
      category: '教育 AI',
      title: 'AI 整卷批改',
      role: '独立产品负责人',
      image: '/assets/paintings/work-01-yellow-house.png',
      cardImage: '/assets/paintings/card-01-yellow-house.png',
      accentColor: '#E3B448',
      summary: '把小学数学整卷批改、复核与登分串成一个教师工作台。',
      indexNote: '批改与登分从 3 小时降到约 30 分钟',
      problem: '两个班 80 余份试卷，老师要反复核对同一道题、逐卷加总分数，再把成绩录入表格，一轮下来约要 3 小时。部分市售批改系统收费较高，判分也不够稳定。老师如果还得逐题重看一遍，省下的时间就很有限。',
      decision: '我优先提高模型初判的准确率，再尽量减少老师需要复批的题量。比如，0.5 和 1/2 是否都给分、只写结果没列式能得几分，先由老师按题设定。系统按规则判分，有分歧的作答交给老师复核。',
      processTitle: '技术方案',
      steps: [
        { title: '扫描试卷，定位答题区', description: '在样卷上标出每道题的答题区域和分值。批量上传扫描件后，系统按模板定位每个答题空，保留对应的作答原图。' },
        { title: '多路识别，按规则判分', description: '比对多路识别结果，结合等价答案、列式要求和步骤分规则逐空判分。识别结果不一致或评分有分歧时，标记为待复核。' },
        { title: '同题复核，汇总登分', description: '把不同学生在同一道题上的作答并排展示，老师可对照原图改判或撤销。确认后，系统汇总分数，导出成绩表和错题名单，支持在原卷上套印批改结果。' },
      ],
      outcome: '一次考试共 6,059 个答题空，系统自动判定了约 90%，其中约 99% 的判分与教师终审一致。两个班 80 余份四年级数学试卷的批改与登分时间从约 3 小时缩短至约 30 分钟。',
      metrics: [
        { label: '每天使用', value: '13 位教师' },
        { label: '验证范围', value: '80 余份试卷' },
        { label: '批改与登分', value: '3 小时 → 30 分钟' },
      ],
      embedDemo: true,
      liveUrl: '/demos/ai-grader-tour/',
      linkLabel: '打开产品交互导览',
    },
    {
      id: 'work-02',
      index: '02',
      category: '学习工具',
      title: 'LearnLoop',
      role: '学习路径设计',
      image: '/assets/paintings/work-02-chromatic-field.png',
      cardImage: '/assets/paintings/work-02-chromatic-wide.png',
      imageAlt: '文森特·梵高《收获》，1888 年',
      accentColor: '#D9A243',
      summary: '把分散的资料排成每天的学习任务，安排新学和复习的节奏。',
      stage: '可演示 MVP',
      indexNote: '把分散的资料排成每天能完成的任务',
      embedDemo: true,
      problem: '打开资料准备自学，先要想上次学到哪儿、今天看哪一节、前几天的内容该不该复习。每天重做一遍规划，会占用有限的工作记忆。我想减少这部分认知负荷，把更多精力留给理解和练习。',
      decision: '我参考了多邻国的闯关路径，把「今天先做哪一关」放在首页。每一关只给出一个明确的学习目标和对应材料，想看全貌或调整计划时，再打开完整路径。',
      steps: [
        { title: '从目标拆到每一关', description: '根据学习目标和已有基础，排出知识点的先后顺序，把每一关直接连到要用的资料。' },
        { title: '把复习排进今日任务', description: '参考遗忘曲线，把学过的知识点隔一段时间再放回任务里。比如，昨天学完一个概念，今天先合上资料回想，再接着学下一节。' },
        { title: '用日历回看进度', description: '每完成一关，就在日历里留下记录。每周回看哪些任务完成了、哪些反复推迟，据此调整下一周的学习量。' },
      ],
      outcome: '我独立完成产品设计，借助 AI 搭建了 Django + Vue 原型。下一步会分别观察第一关完成率和到期复习完成率，验证学习者能否顺利开始，并按计划回来复习。',
      liveUrl: 'https://learnloop-8dc995b0-18pwnmpof.eazo.dev/',
      linkLabel: '打开 LearnLoop',
    },
    {
      id: 'work-03',
      index: '03',
      category: '企业应用',
      title: '五金公司 ERP',
      role: 'FDE（前线部署工程师）· 需求梳理、开发与上线交付',
      image: '/assets/paintings/work-03-perspective-frame.png',
      cardImage: '/assets/paintings/card-03-perspective-frame.png',
      accentColor: '#C9964E',
      summary: '把五金厂的收支台账原型做成能记账、查账、生成报表并同步到云端的 ERP。',
      stage: '付费交付',
      indexNote: '4 天交付，客户投入日常使用',
      problem: '客户已经做出了台账页面，但数据留在单台电脑上。换一台设备，怎么查到刚录入的收支？网络不稳定时，财务还能不能继续记账？这两件事决定了系统能否用于日常工作。',
      decision: '为了尽快交付，我保留了原来的录入界面和报表格式，按工作区同步整份台账。这样可以沿用现有的导入导出逻辑，但多人同时修改时，系统还不能自动合并冲突。',
      processTitle: 'FDE 交付过程',
      steps: [
        { title: '跟客户走一遍账务流程', description: '从录入一笔收支开始，逐项核对往来单位、应收应付、明细查询和报表导出，把日常操作整理成验收清单。' },
        { title: '设计数据库存储', description: '在 Supabase 的 PostgreSQL 数据库中建立 ledger_states 表。每个工作区对应一条记录，用 workspace_id 作主键，data 字段以 JSONB 保存整份台账，同时记录版本号和更新时间。' },
        { title: '接通本地保存和云端同步', description: '录入后先写入浏览器的 localStorage，再通过 Netlify Functions 的 /api/state 接口读写数据库。云端不可用时仍能在本地记账，恢复后可手动上传或拉取台账。' },
        { title: '上线与验收', description: '在 Netlify 部署前端和服务端接口，和客户一起复核录入、保存与查询结果，保留本地备份和报表打印功能。' },
      ],
      outcome: '约 4 天完成开发和付费交付。客户已将系统用于日常记账，使用约一个月后反馈良好。',
      liveUrl: 'https://github.com/aaaloooooof/work--system',
      linkLabel: '查看公开源码',
    },
    {
      id: 'work-04',
      index: '04',
      category: '数字展厅',
      title: 'MILOU 迷楼镜中人',
      role: '数字导览设计与访问分析',
      image: '/assets/paintings/work-04-nocturne-archive.png',
      cardImage: '/assets/paintings/work-04-nocturne-archive.png',
      accentColor: '#7FA9E8',
      summary: '为叶帆个展与儿童作品公益联展设计扫码导览。',
      stage: 'H5 已上线',
      demoPortrait: true,
      indexNote: '让线下展览可扫码访问，首轮 123 名访客',
      embedDemo: true,
      problem: '同一个数字展厅里，有叶帆的个展《迷楼镜中人》，也有儿童作品公益联展《鹦鹉与未来科技》。观众在现场扫完码，既要能找到眼前的作品，也要能从叶帆的展览走进孩子们的创作，了解背后的公益项目。',
      decision: '把二维码入口、精选作品、点亮和海报分享做成一条移动端路径。以「访问—浏览—互动—分享」记录行为，观察访客在哪一步继续参与。',
      steps: [
        { title: '把展览内容转成移动导览', description: '参与定义需求和信息架构，组织叶帆个展与儿童作品联展的内容。' },
        { title: '上线后读行为数据', description: '比较移动端占比、作品浏览和互动表现，识别高关注儿童作品。' },
        { title: '按数据提出迭代', description: '提出精选作品传播包、重点作品海报和公益入口优化方案。' },
      ],
      outcome: '首轮有 123 名独立访客，产生 1,091 次作品浏览和 1,159 次互动，移动端访问占 80%。我据此提出了 3 项优化建议，效果有待后续验证。',
      metrics: [
        { label: '首轮独立访客', value: '123 人' },
        { label: '作品浏览', value: '1,091 次' },
        { label: '移动端占比', value: '80%' },
      ],
      liveUrl: 'https://yefanmagicgallery.yuanbintech.com/',
      linkLabel: '进入数字展厅',
    },
  ] as PortfolioWork[],
};
