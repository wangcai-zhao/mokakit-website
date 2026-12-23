import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'pdf-delete-pages',
  name: 'PDF 删除页面',
  seoTitle: 'PDF删除页面 - 在线删掉指定PDF页不上传',
  tagline: '点缩略图勾选要删的页',
  description:
    '免费在线 PDF 删除页面工具，在缩略图上点选要删掉的页面，或直接输入页码范围，删完下载新文件。原文件不会被改动。全部在浏览器本地用 pdf-lib 完成，文件不上传服务器，适合删掉合同里的空白页、报告里的草稿页等。',
  keywords: ['PDF 删除页面', '在线 PDF 删页', 'PDF 删除空白页', 'PDF 去掉某页', 'delete pdf pages'],
  category: 'pdf',
  tags: ['PDF', '删除', '文档'],
  icon: 'trash-2',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-13',
  updatedAt: '2026-12-13',
  priority: 7,
  faq: [
    {
      q: '删除后原文件还在吗？',
      a: '在。工具只读原文件，生成一份删掉指定页面的新 PDF 给你下载。原文件在你电脑上一动不动。',
    },
    {
      q: '文件会上传到服务器吗？',
      a: '不会。整个删除过程在你自己的浏览器里完成，PDF 数据一步都没有离开设备。',
    },
    {
      q: '删错了怎么办？',
      a: '删除只发生在导出的新文件里，原文件没动。重新选一次页面再导出就行。',
    },
    {
      q: '能一次删多个不连续的页吗？',
      a: '可以。点多个缩略图，或者在范围框里写「2, 5, 9-11」这样，工具会把这几页全删掉。',
    },
  ],
  related: ['pdf-extract-pages', 'pdf-split'],
});
