import { defineTool } from '../types';

export default defineTool({
  id: 'css-grid-generator',
  name: 'CSS 网格生成器',
  seoTitle: 'CSS 网格生成器 - Grid 布局在线可视化生成代码',
  tagline: '可视化生成 Grid 布局',
  description:
    '免费在线 CSS 网格生成器，可视化设置 Grid 的行列数量、列宽、行高与间距，实时预览并一键复制 grid-template 代码。支持 fr 弹性单位、固定像素与自动填充，生成可直接粘贴的 CSS，快速搭出响应式卡片网格。',
  keywords: ['CSS网格生成器', 'Grid布局', 'grid-template', 'grid generator', 'CSS栅格布局'],
  category: 'dev',
  tags: ['CSS', 'Grid', '布局', 'grid-template', '前端'],
  icon: 'grid',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-11',
  updatedAt: '2026-12-11',
  priority: 6,
  faq: [
    {
      q: 'fr 单位和百分比有什么区别？',
      a: 'fr（fraction）是 Grid 专用的弹性单位，它会先扣除掉固定尺寸和间距，剩下的空间按份数分配。比如 1fr 2fr 表示两列按 1 比 2 分剩余空间。百分比是相对容器宽度算的，遇到间距（gap）容易算出总宽超过 100% 导致溢出，所以 Grid 里优先用 fr。',
    },
    {
      q: 'repeat(auto-fill, minmax()) 是干什么的？',
      a: '这是做响应式网格最常用的写法。auto-fill 会根据容器宽度自动决定放几列，minmax(200px, 1fr) 保证每列最窄 200px、有多余空间就平分。容器变窄时列数自动减少，不用写媒体查询就能自适应。',
    },
    {
      q: 'gap 和 margin 哪个更适合做网格间距？',
      a: '用 gap。gap 只在网格项之间产生间距，容器边缘不会有多余空白；而用 margin 的话每项四周都有外边距，还得靠负边距或 nth-child 规则去抵消边缘那一圈，写起来麻烦且容易出错。gap 在 Flexbox 里也支持，可以放心用。',
    },
  ],
});
