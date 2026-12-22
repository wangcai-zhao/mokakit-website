import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'resin-exposure-calculator',
  name: '树脂曝光时间计算器',
  seoTitle: '光固化树脂曝光时间计算器 - 层高换算与Beer-Lambert',
  tagline: '切换层高时换算曝光秒数',
  description: '免费在线光固化 3D 打印树脂曝光时间计算器，按线性比例或 Beer-Lambert 指数吸收模型，把已校准的基准曝光时间换算到新层高，并同步算出底层曝光时间与层数，支持 SLA、MSLA、DLP 打印层高切换。',
  keywords: ['树脂曝光时间计算器', 'Beer-Lambert固化', '光固化层高换算', '底层曝光时间'],
  category: 'calc',
  tags: ['3D打印', '光固化', '树脂', '曝光'],
  icon: 'sun',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 9,
  faq: [
    { q: '为什么推荐 Beer-Lambert 模型而不是线性缩放？', a: '紫外线穿过液态树脂时会被光引发剂逐级吸收，光强随深度指数衰减。用 0.75 次幂的经验指数比简单线性比例更符合实际固化深度，尤其在大跨度层高切换时更准。' },
    { q: '底层曝光为什么要设成正常层的 8 到 12 倍？', a: '底层要牢牢粘住打印平台，并抵抗剥离 FEP 离型膜时的吸力；同时首层往往要覆盖平台整个截面，曝光不足会直接整版脱落。常用 8 到 15 倍，具体看树脂与平台材质。' },
    { q: '换深色树脂后为什么还要加曝光？', a: '深色颜料会吸收更多紫外线、阻碍深层固化，同样层高下通常需要比透明或浅色树脂多 20% 到 50% 曝光。先用曝光测试矩阵校准再套用换算。' },
    { q: '环境温度对曝光影响大吗？', a: '明显。低于 20 摄氏度时光聚合速度下降，可能需要延长多达 50% 曝光；把树脂和料槽维持在 25 到 30 摄氏度，固化表现最稳定。' }
  ],
  related: ['resin-calculator', 'art-resin-calculator', 'resin-vs-fdm'],
});
