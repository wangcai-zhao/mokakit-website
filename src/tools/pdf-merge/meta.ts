import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'pdf-merge',
  name: 'PDF 合并',
  seoTitle: 'PDF合并 - 在线合并多个PDF文件不上传',
  tagline: '多个 PDF 合成一个，顺序可调',
  description:
    '免费在线 PDF 合并工具，把多个 PDF 按排好的顺序合成一个文档。拖入文件后可上下调序，实时查看页数与缩略图，合并后保留原有页面尺寸与内容。全部在浏览器本地用 pdf-lib 完成，文件不上传服务器，适合合同、报告与发票。',
  keywords: ['PDF 合并', '在线合并 PDF', 'PDF 拼接', '多个 PDF 合成一个', 'pdf merge'],
  category: 'pdf',
  tags: ['PDF', '合并', '文档'],
  icon: 'files',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-13',
  updatedAt: '2026-12-13',
  priority: 9,
  faq: [
    {
      q: '合并后的 PDF 会变模糊或丢内容吗？',
      a: '不会。合并是直接把原文件的页面对象复制到新文档里，文字、图片、矢量图形都是原样搬运，不经过重新渲染，所以清晰度和原来完全一致。',
    },
    {
      q: '文件会上传到服务器吗？',
      a: '不会。整个合并过程在你自己的浏览器里完成，PDF 数据一步都没有离开设备。合同、身份证扫描件、发票这类文件都可以放心处理。',
    },
    {
      q: '合并后的文件为什么比几个原文件加起来还大一点？',
      a: '因为每个 PDF 都会带一份字体子集和元数据，合并后这些不会再去重。体积差通常在百分之几以内，属于正常现象。',
    },
    {
      q: '加密的 PDF 能合并吗？',
      a: '不能。带密码保护的 PDF 读不出页面内容，工具会明确提示。请先用阅读器导出成无密码版本，再拖进来合并。',
    },
  ],
  related: ['pdf-split', 'pdf-rotate'],
});
