import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'resin-calculator',
  name: '光敏树脂打印成本计算器',
  seoTitle: '光敏树脂3D打印成本计算器 - LCD损耗与IPA消耗核算',
  tagline: '算清树脂打印的隐形损耗',
  description: '免费在线 SLA/MSLA 光敏树脂打印成本计算器，逐项核算树脂、IPA 清洗液、FEP/ACF 离型膜、手套、LCD 屏幕折旧、人工、电力与额外费用，给出完整报价明细，避免只按树脂毫升数报价导致亏本。',
  keywords: ['树脂打印成本计算器', '光固化成本核算', 'LCD屏幕折旧', 'IPA清洗液成本'],
  category: 'calc',
  tags: ['3D打印', '光固化', '成本核算', '报价'],
  icon: 'palette',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 8,
  faq: [
    { q: '为什么只算树脂钱一定会亏？', a: '一瓶 30 美元树脂打 30 毫升模型，材料只要 0.9 美元，但树脂打印还要消耗 IPA 清洗液、FEP 离型膜、手套纸巾，经历大量清洗固化人工，并且 LCD 屏幕每约 2000 小时就会老化需要更换。这些都摊进单件才是真实成本。' },
    { q: '机器折旧为什么要按 2000 小时算？', a: '单色 LCD 屏幕在 405 纳米紫外光持续照射下会物理老化，消费级机型常见寿命约 2000 小时。把整机价格除以预期寿命再乘打印时长，就能把屏幕更换和机械磨损摊到每件里。' },
    { q: 'IPA 和离型膜按每次打印填多少？', a: '统计一段时间内的实际消耗再除以打印次数更准，例如一桶 IPA 用 40 次就填「桶价 ÷ 40」，一张 FEP 膜用 30 次就填「膜价 ÷ 30」。' },
    { q: '这个报价包含平台抽成和利润吗？', a: '不包含。结果给出的是总生产成本，定价时还需自行加上利润率、平台手续费与税费缓冲。' }
  ],
  related: ['3d-print-cost', 'resin-exposure-calculator', 'resin-vs-fdm'],
});
