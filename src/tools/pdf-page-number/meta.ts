import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'pdf-page-number',
  name: 'PDF 加页码',
  seoTitle: 'PDF加页码 - 在线设置页码位置与格式',
  tagline: '位置起始号格式都能调',
  description:
    '免费在线 PDF 页码工具，给 PDF 每页加上页码，支持页脚居中、左下、右下、页眉居中等位置，可设置起始页码与格式（1、1/20、第 1 页）。可选跳过首页，适合封面页不需要页码的文档。全部在浏览器本地完成，文件不上传服务器。',
  keywords: ['PDF 页码', '在线 PDF 加页码', 'PDF 添加页码', 'PDF 页脚页码', 'pdf page number'],
  category: 'pdf',
  tags: ['PDF', '页码', '文档'],
  icon: 'list-ordered',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-13',
  updatedAt: '2026-12-13',
  priority: 7,
  faq: [
    {
      q: '页码会盖住原来的内容吗？',
      a: '默认加在页面底部边缘留白处，不会压到正文。如果原文档内容一直排到页面最底部，可以把字号调小或把边距调大一点。',
    },
    {
      q: '文件会上传到服务器吗？',
      a: '不会。页码计算和写入都在你自己的浏览器里完成，PDF 数据一步都没有离开设备。',
    },
    {
      q: '能跳过封面不加页码吗？',
      a: '可以。勾选「跳过首页」后第一页不加页码，第二页显示的页码仍然是 2，编号不会因为跳过而错位。',
    },
    {
      q: '能改成「第 1 页」这种中文格式吗？',
      a: '可以。格式里选「第 N 页」，或者选「1 / 20」这种带总数的样式，都不需要额外设置。',
    },
  ],
  related: ['pdf-watermark', 'pdf-merge'],
});
