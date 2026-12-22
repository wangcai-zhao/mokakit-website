import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'miniature-rescaler',
  name: '微缩模型比例缩放计算器',
  seoTitle: '微缩模型缩放计算器 - 28mm/32mm/54mm/75mm比例换算',
  tagline: '桌面战棋模型比例一键换算',
  description: '免费在线 3D 打印微缩模型缩放计算器，输入原始雕刻比例与目标比例，立刻算出切片软件应设置的缩放百分比，内置 28mm 到 32mm、54mm、75mm、150mm 等常用桌面游戏与收藏模型快捷预设。',
  keywords: ['微缩模型缩放计算器', '28mm转32mm', '战棋模型比例换算', '切片缩放百分比'],
  category: 'calc',
  tags: ['3D打印', '微缩模型', '缩放', '比例'],
  icon: 'scale',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 7,
  faq: [
    { q: '28mm 和 32mm 比例到底差在哪？', a: '28mm 常指经典战棋与 RPG 比例（脚底到头顶约 28 毫米），32mm 则是英雄比例，头、手与武器被适度夸张，便于涂装和辨识。把 28mm 模型放大到 32mm 需要约 114.29% 缩放。' },
    { q: '什么是真实比例与英雄比例？', a: '真实比例按真实人体解剖结构雕刻，细长修长；英雄比例夸张头手肩与装备，看起来更结实有力、更容易上色，也更适合桌面游戏远距离辨认。' },
    { q: '缩放会影响模型细节吗？', a: '放大模型时层纹和锯齿会被等比放大，建议配合更小层高打印；缩小模型则可能让薄武器、细支撑变脆，必要时改用树脂打印。' },
    { q: '这个缩放和收缩补偿能一起用吗？', a: '可以，两者是乘法关系。先把模型按比例缩放得到期望尺寸，再按材料收缩率乘上补偿系数，合并后填进切片软件的缩放设置。' }
  ],
  related: ['shrinkage-calculator', '3d-print-fit', 'stl-unit-converter'],
});
