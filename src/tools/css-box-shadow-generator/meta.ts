import { defineTool } from '../types';

export default defineTool({
  id: 'css-box-shadow-generator',
  name: 'CSS 阴影生成器',
  seoTitle: 'CSS 阴影生成器 - box-shadow 在线可视化调节代码',
  tagline: '拖滑块生成 box-shadow',
  description:
    '免费在线 CSS 阴影生成器，可视化调整 box-shadow 的水平偏移、垂直偏移、模糊半径、扩散距离与颜色透明度，支持多层阴影与内阴影，实时预览并一键复制代码。快速做出卡片悬浮、按钮按下等效果，不用反复刷新试参数。',
  keywords: ['CSS阴影生成器', 'box-shadow', 'box-shadow生成器', '内阴影', '多层阴影'],
  category: 'dev',
  tags: ['CSS', '阴影', 'box-shadow', '设计', '前端'],
  icon: 'layers',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-11',
  updatedAt: '2026-12-11',
  priority: 7,
  faq: [
    {
      q: 'box-shadow 四个数值分别是什么意思？',
      a: '按顺序是水平偏移、垂直偏移、模糊半径、扩散距离。水平偏移正值向右、负值向左；垂直偏移正值向下、负值向上；模糊半径越大边缘越柔和，0 就是硬边；扩散距离让阴影整体变大（正值）或缩小（负值），不影响模糊程度。',
    },
    {
      q: '内阴影怎么写？',
      a: '在 box-shadow 最前面加 inset 关键字，阴影就会画在元素内部，看起来像元素被挖空、有凹陷感。常用于输入框、进度条槽、拟物按钮的按下状态。注意 inset 和数值之间要有空格。',
    },
    {
      q: '多层阴影怎么叠加？',
      a: '用逗号分隔多组阴影即可，浏览器会把它们一层层叠起来。实际项目里常用两层：一层小而深的阴影做「接触阴影」，一层大而淡的阴影做「环境阴影」，这样立体感比单层真实得多。多个阴影按书写顺序，先写的在上层。',
    },
  ],
});
