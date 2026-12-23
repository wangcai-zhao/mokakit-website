import { defineTool } from '../types';

export default defineTool({
  id: 'css-gradient-generator',
  name: 'CSS 渐变生成器',
  seoTitle: 'CSS 渐变生成器 - 在线可视化调线性径向渐变代码',
  tagline: '拖滑块生成渐变 CSS',
  description:
    '免费在线 CSS 渐变生成器，可视化调整线性渐变与径向渐变的方向、角度与色标位置，实时预览效果并一键复制 background 代码。支持多色标、自定义角度与重复渐变，帮助前端开发者与设计师快速做出想要的背景，告别手写渐变反复试错。',
  keywords: ['CSS渐变生成器', '线性渐变', '径向渐变', 'gradient generator', 'CSS背景渐变'],
  category: 'dev',
  tags: ['CSS', '渐变', 'gradient', '设计', '前端'],
  icon: 'palette',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-11',
  updatedAt: '2026-12-11',
  priority: 7,
  faq: [
    {
      q: 'linear-gradient 和 radial-gradient 有什么区别？',
      a: 'linear-gradient 是线性渐变，颜色沿一条直线（由角度或方向决定）过渡，适合做背景条、按钮底色；radial-gradient 是径向渐变，颜色从一个中心点向外扩散，适合做聚光、圆形光晕效果。两者语法结构相同，只是过渡方向不同。',
    },
    {
      q: '渐变角度 0deg 是朝哪个方向？',
      a: 'CSS 渐变角度 0deg 表示从下往上过渡（颜色从底部开始往顶部走），90deg 是从左往右，180deg 是从上往下，270deg 是从右往左。这和数学上的角度定义不同，是 CSS 的惯例，很多新手会搞反，本工具的预览区可以直接对照看效果。',
    },
    {
      q: '色标位置可以不写吗？',
      a: '可以。不写位置时浏览器会把色标平均分布在 0% 到 100% 之间，比如两个颜色各占一半，三个颜色各占三分之一。写上位置（如 30%）可以精确控制过渡点，做出「前面纯色、后面才开始过渡」这类效果。',
    },
  ],
});
