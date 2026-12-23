import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'pdf-split',
  name: 'PDF 拆分',
  seoTitle: 'PDF拆分 - 按页码范围拆分导出PDF',
  tagline: '按页码范围或逐页拆成多个文件',
  description:
    '免费在线 PDF 拆分工具，按页码范围把 PDF 拆成多个文件或每页单独导出。输入 1-3, 5, 8-10 即可，也可在缩略图上直接点选页面。全部在浏览器本地用 pdf-lib 完成，文件不上传服务器，适合拆分合同与报告。',
  keywords: ['PDF 拆分', '在线拆分 PDF', 'PDF 分割', '提取 PDF 页面', 'pdf split'],
  category: 'pdf',
  tags: ['PDF', '拆分', '文档'],
  icon: 'scissors',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-13',
  updatedAt: '2026-12-13',
  priority: 9,
  faq: [
    {
      q: '拆分后原文件会被改动吗？',
      a: '不会。拆分只是从原文件里复制指定页面生成新文档，原文件在你电脑上原封不动。',
    },
    {
      q: '文件会上传到服务器吗？',
      a: '不会。整个拆分过程在你自己的浏览器里完成，PDF 数据一步都没有离开设备。',
    },
    {
      q: '能只提取其中几页吗？',
      a: '可以。在范围框里写「3, 7, 12-15」这样的组合，或者直接在缩略图上点选页面，工具会把这几页合成一个新 PDF 给你。',
    },
    {
      q: '拆出来的小文件为什么反而变大了？',
      a: '每个 PDF 都要自带一份字体子集和元数据。拆出的单页文件如果原文档字体很多，体积看起来会比预期大一些，这属于正常现象。',
    },
  ],
  related: ['pdf-merge', 'pdf-extract-pages'],
});
