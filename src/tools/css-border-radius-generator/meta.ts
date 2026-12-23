import { defineTool } from '../types';

export default defineTool({
  id: 'css-border-radius-generator',
  name: 'CSS 圆角生成器',
  seoTitle: 'CSS 圆角生成器 - border-radius 在线可视化调异形圆角',
  tagline: '四角独立调圆角',
  description:
    '免费在线 CSS 圆角生成器，可视化调整 border-radius 的四个圆角，支持全部统一、椭圆圆角与八值异形圆角，实时预览并一键复制代码。帮助前端开发者快速做出卡片圆角、胶囊按钮、水滴形、叶子形等特殊圆角造型，不用手算水平和垂直半径。',
  keywords: ['CSS圆角生成器', 'border-radius', 'border-radius生成器', '异形圆角', '椭圆圆角'],
  category: 'dev',
  tags: ['CSS', '圆角', 'border-radius', '设计', '前端'],
  icon: 'maximize',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-11',
  updatedAt: '2026-12-11',
  priority: 6,
  faq: [
    {
      q: 'border-radius 四个值按什么顺序？',
      a: '顺序是左上、右上、右下、左下，也就是从左上角开始顺时针走一圈。写两个值时是「左上右下、右上左下」对角配对；写三个值时是「左上、右上左下、右下」；写一个值就是四角统一。这个顺序记起来容易混，本工具预览区可以直接对照。',
    },
    {
      q: 'border-radius 写百分比是怎么算的？',
      a: '百分比是相对元素自身的宽高分别计算的，所以 50% 在正方形上得到正圆，在长方形上得到椭圆。给正方形元素设 border-radius: 50% 是做圆形头像、圆形按钮的常用写法。',
    },
    {
      q: '八值的 border-radius 是什么？',
      a: '斜杠分隔的八值写法（四个水平半径 / 四个垂直半径），可以让每个角的圆弧变成椭圆弧而不是正圆弧。四个角可以各不相同，配合起来能做出水滴、叶子、对话气泡这类不规则形状，这是单值或四值写法做不到的。',
    },
  ],
});
