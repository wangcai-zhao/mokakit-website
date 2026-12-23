import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'pdf-extract-pages',
  name: 'PDF 提取页面',
  seoTitle: 'PDF提取页面 - 在线导出指定PDF页',
  tagline: '点选要留的页，另存成新文件',
  description:
    '免费在线 PDF 提取页面工具，在缩略图上点选想保留的页面，或输入页码范围，把这些页单独导出成一个新 PDF。适合从长报告里只取结论页、从合同里只取签字页发给对方。全部在浏览器本地用 pdf-lib 完成，文件不上传服务器。',
  keywords: ['PDF 提取页面', '在线 PDF 提取', 'PDF 抽取某几页', 'PDF 导出指定页', 'extract pdf pages'],
  category: 'pdf',
  tags: ['PDF', '提取', '文档'],
  icon: 'crop',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-13',
  updatedAt: '2026-12-13',
  priority: 7,
  faq: [
    {
      q: '提取后原文件会变吗？',
      a: '不会。工具只读原文件，把选中的页面复制到一个新文档里下载给你。原文件原封不动。',
    },
    {
      q: '文件会上传到服务器吗？',
      a: '不会。整个提取过程在你自己的浏览器里完成，PDF 数据一步都没有离开设备。',
    },
    {
      q: '提取出来的页面顺序能改吗？',
      a: '页面顺序按原文档的顺序保留。如果需要重新排列，可以先提取再用合并工具调整。',
    },
    {
      q: '和「PDF 拆分」里的提取指定页有什么区别？',
      a: '功能是一样的。拆分工具把三种拆法放在一起，提取工具专注做「留这几页」这一件事，界面更直接。挑顺手那个用。',
    },
  ],
  related: ['pdf-delete-pages', 'pdf-split'],
});
