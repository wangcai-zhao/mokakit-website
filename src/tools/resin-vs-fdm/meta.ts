import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'resin-vs-fdm',
  name: '树脂与 FDM 材料成本对比计算器',
  seoTitle: '树脂vsFDM成本计算器 - 同体积材料单价对比',
  tagline: '同一模型哪种工艺更省料',
  description: '免费在线 SLA 树脂与 FDM 耗材材料成本对比计算器，按模型体积、树脂瓶价格与容量、耗材卷价格与重量及材料密度，分别算出两种工艺的材料成本、每立方厘米单价与更省钱的方案。',
  keywords: ['树脂vsFDM成本', '光固化与FDM对比', '每立方厘米材料成本', '3D打印工艺选型'],
  category: 'calc',
  tags: ['3D打印', '成本对比', '树脂', 'FDM'],
  icon: 'scale',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 7,
  faq: [
    { q: '为什么按体积比较而不是按重量？', a: '同一个模型的几何体积是固定的，SLA 树脂按毫升（等于立方厘米）消耗，FDM 线材按克消耗但能按密度换算成立方厘米。统一到每立方厘米单价，才能公平比较同体积下的纯材料成本。' },
    { q: '这个对比包含后处理与设备损耗吗？', a: '不包含，只比较原材料成本。树脂打印还要算 IPA、离型膜、LCD 折旧和更多人工，FDM 则要算喷嘴磨损与电费，完整报价请使用各自的成本计算器。' },
    { q: 'PLA、PETG、ABS 的密度分别是多少？', a: 'PLA 约 1.24、PETG 约 1.27、ABS 约 1.04 克每立方厘米。ABS 更轻，同样 1 千克能打印出更大的实心体积，单看材料略占优势。' },
    { q: '支撑和废料要算进去吗？', a: '建议在模型体积里加上支撑与裙边的估算体积。树脂打印的支撑通常更细密但清洗会损耗未固化树脂，FDM 的裙边、擦料塔与多色冲刷也都是额外耗材。' }
  ],
  related: ['resin-calculator', '3d-print-cost', 'grams-to-volume'],
});
