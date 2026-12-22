import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'belt-tension-audio',
  name: '皮带张力音频调校计算器',
  seoTitle: '3D打印机皮带张力计算器 - 拨弦音频频率调校',
  tagline: '像调吉他一样校准皮带',
  description: '免费在线 3D 打印机皮带张力音频计算器，按弦振动公式把自由皮带长度、目标张力与皮带线密度换算成目标频率（Hz），配合手机频谱仪拨动皮带即可精准调校 GT2 与 CoreXY 皮带张力，避免过紧损伤轴承。',
  keywords: ['皮带张力计算器', '3D打印皮带频率', 'GT2皮带调校', 'CoreXY皮带张力'],
  category: 'calc',
  tags: ['3D打印', '皮带张力', '音频调校', 'CoreXY'],
  icon: 'activity',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 7,
  faq: [
    { q: '为什么要用频率而不是手感调皮带？', a: '手感非常主观，而且普遍倾向拧得过紧。过紧的皮带会持续压榨步进电机轴承与惰轮，导致早期磨损、运动卡顿；用频率调校可以让皮带恰好处在防跳齿又不伤轴承的区间。' },
    { q: 'GT2 6 毫米皮带的线密度是多少？', a: '常见玻璃纤维增强 GT2 6 毫米皮带约 1.25 到 1.3 克每米，即 0.00125 到 0.0013 千克每米。9 毫米约 1.95 克每米，12 毫米约 2.6 克每米。' },
    { q: '为什么建议量 150 毫米自由跨度？', a: '跨度太短时皮带偏硬，拨动后衰减快、峰值不明显，手机麦克风很难捕捉；150 毫米左右最容易得到清晰稳定的基频读数，A 皮带与 B 皮带也方便调到同一频率。' },
    { q: '手机 App 需要哪种？', a: '频谱分析仪类应用最合适，例如 Spectroid 或 Spectrum，能看到拨动瞬间的峰值频率；普通吉他调音器有时抓不住橡胶皮带的短促低频。' }
  ],
  related: ['acceleration-distance', 'xyz-axis-calibration', 'stepper-motor-calculator'],
});
