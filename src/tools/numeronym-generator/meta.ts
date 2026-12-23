import { defineTool } from '../types';

export default defineTool({
  id: 'numeronym-generator',
  name: '缩写词生成器',
  seoTitle: '缩写词生成器 - i18n、a11y、k8s 这类数字缩写在线生成',
  tagline: 'internationalization → i18n',
  description:
    '免费在线数字缩写词生成器，输入任意英文单词自动生成 i18n、a11y、k8s、l10n 这类「首字母 + 中间字母数 + 尾字母」形式的缩写，并可批量处理多个词。适合技术文档写作、无障碍与国际化术语规范、变量命名场景，全部浏览器本地计算。',
  keywords: ['缩写词生成器', 'numeronym', 'i18n', 'a11y', 'k8s缩写'],
  category: 'text',
  tags: ['缩写', 'numeronym', 'i18n', 'a11y', '文本'],
  icon: 'type',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-11',
  updatedAt: '2026-12-11',
  priority: 4,
  related: ['case-converter', 'slug-generator', 'text-counter'],
  faq: [
    {
      q: 'i18n 这个缩写是怎么来的？',
      a: 'i18n 是 internationalization 的缩写：首字母 i，加上中间 18 个字母，再加上尾字母 n，所以叫 i18n。这种写法叫 numeronym（数字缩写），好处是缩写本身不会和别的词撞车，而且看得出是哪个词缩来的。',
    },
    {
      q: 'a11y 和 k8s 也是同一个规则吗？',
      a: '是。a11y 是 accessibility（无障碍），首字母 a、中间 11 个字母、尾字母 y。k8s 是 kubernetes，首字母 k、中间 8 个字母、尾字母 s。规则完全一致，只是 k8s 里 kubernetes 本身已经是简写后的词了。',
    },
    {
      q: '多短的词不适合缩写？',
      a: '四个字母以内的词缩写后反而更长或一样长，比如 code 缩成 c2e 还是四个字符，纯属多余。一般五个字母以上才有缩写价值，本工具会标出「无需缩写」的词。',
    },
    {
      q: '数字缩写会拼进代码里吗？',
      a: '通常不会。numeronym 主要出现在文档、注释、演讲和聊天里，用作术语的简写。代码里的标识符还是建议用完整单词或常见的语义化缩写（i18n、a11y 这两个因为太常用，出现在代码里也合理）。',
    },
  ],
});
