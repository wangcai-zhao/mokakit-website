import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'pdf-rotate',
  name: 'PDF 旋转',
  seoTitle: 'PDF旋转 - 在线旋转PDF页面方向不上传',
  tagline: '每页单独转 90 度，实时预览',
  description:
    '免费在线 PDF 旋转工具，把扫描反了或方向不对的 PDF 页面转正。每页可单独旋转 90 度，也可全部一起转，缩略图实时显示效果。全部在浏览器本地用 pdf-lib 完成，文件不上传服务器，适合处理扫描件与敏感文档。',
  keywords: ['PDF 旋转', '在线旋转 PDF', 'PDF 页面转正', '扫描件旋转', 'pdf rotate'],
  category: 'pdf',
  tags: ['PDF', '旋转', '文档'],
  icon: 'rotate-cw',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-13',
  updatedAt: '2026-12-13',
  priority: 8,
  faq: [
    {
      q: '旋转后保存的文件会变模糊吗？',
      a: '不会。旋转只是给页面加一个旋转角度标记，内容本身不做任何渲染，文字和图片清晰度与原文件完全一致。',
    },
    {
      q: '文件会上传到服务器吗？',
      a: '不会。整个旋转过程在你自己的浏览器里完成，PDF 数据一步都没有离开设备。',
    },
    {
      q: '能只转其中一页吗？',
      a: '可以。点一下那一页的缩略图就转 90 度，点四下转回原样。每页独立记录角度，互不影响。',
    },
    {
      q: '为什么我旋转后打开看还是原样？',
      a: '有些阅读器会忽略 PDF 里记录的旋转标记，直接按页面原始尺寸显示。换一个阅读器（Chrome 浏览器、Adobe Reader）打开就是转正后的效果。',
    },
  ],
  related: ['pdf-merge', 'pdf-split'],
});
