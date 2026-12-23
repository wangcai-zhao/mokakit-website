import { defineTool } from '../types';

export default defineTool({
  id: 'color-palette-generator',
  name: '配色方案生成器',
  seoTitle: '配色方案生成器 - 在线生成和谐配色与 Tailwind 色阶',
  tagline: '由主色生成整套配色',
  description:
    '免费在线配色方案生成器，输入主色即可生成同类、邻近、互补、分裂互补、三角等和谐配色，并派生 50 到 950 明度色阶，一键复制 HEX 与 Tailwind CSS 变量。帮助设计师和前端快速建立品牌色体系，不用凭感觉试色。',
  keywords: ['配色方案生成器', '配色工具', '调色板生成', 'color palette', 'Tailwind色阶'],
  category: 'dev',
  tags: ['颜色', '配色', '调色板', '设计', 'Tailwind'],
  icon: 'palette',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-11',
  updatedAt: '2026-12-11',
  priority: 7,
  related: ['color-converter', 'wcag-contrast'],
  faq: [
    {
      q: '互补色和分裂互补色有什么区别？',
      a: '互补色是色相环上正对面的两个颜色（相差 180 度），对比最强，容易显得刺眼。分裂互补是取互补色两侧各偏 30 度的两个颜色，对比依然明显但更柔和，是做强调色最常用也最不容易翻车的方案。',
    },
    {
      q: '50 到 950 的色阶是怎么来的？',
      a: '做法是保持色相不变，按固定规律调整明度与饱和度：浅色阶（50 到 200）降低饱和度、提高明度；中间色阶（400 到 600）接近原色；深色阶（700 到 950）提高饱和度、压低明度。这样派生出的整套颜色视觉一致，适合做按钮的默认、悬停、按下、禁用等状态。',
    },
    {
      q: '配色做完了怎么验证可读性？',
      a: '正文文字和背景的对比度至少要达到 4.5:1，大号标题至少 3:1，这是 WCAG AA 的要求。配色好看但对比度不够，实际用起来文字会很难看清。可以用站内的 WCAG 对比度检查工具把前景色和背景色输进去测一下。',
    },
  ],
});
