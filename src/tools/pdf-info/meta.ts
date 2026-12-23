import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'pdf-info',
  name: 'PDF 信息查看',
  seoTitle: 'PDF信息查看 - 在线读取页数尺寸与元数据',
  tagline: '页数尺寸元数据一目了然',
  description:
    '免费在线 PDF 信息查看工具，读出一个 PDF 的页数、每页尺寸、文件大小、是否加密，以及标题、作者、主题、关键词、创建程序等元数据。可选查看每页的宽高与纸张规格。全部在浏览器本地用 pdf-lib 完成，文件不上传服务器。',
  keywords: ['PDF 信息', 'PDF 查看器', 'PDF 页数查询', 'PDF 元数据', 'pdf metadata'],
  category: 'pdf',
  tags: ['PDF', '信息', '查询'],
  icon: 'info',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-13',
  updatedAt: '2026-12-13',
  priority: 6,
  faq: [
    {
      q: '文件会上传到服务器吗？',
      a: '不会。整个读取过程在你自己的浏览器里完成，PDF 数据一步都没有离开设备。',
    },
    {
      q: '能看到 PDF 有没有被加密吗？',
      a: '能。加密的文档工具会直接标出，但读不出里面的页数和内容 —— 加密文档的页面数据读不到，这是格式本身的限制。',
    },
    {
      q: '元数据里的作者信息能改吗？',
      a: '这个工具只读不改。需要改元数据的话得用专业的 PDF 编辑软件。',
    },
    {
      q: '为什么有的 PDF 元数据是空的？',
      a: '很多 PDF 生成工具不写入标题和作者。文档本身没问题，只是没有这些信息可读。',
    },
  ],
  related: ['pdf-merge', 'pdf-split'],
});
