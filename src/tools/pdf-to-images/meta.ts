import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'pdf-to-images',
  name: 'PDF 转图片',
  seoTitle: 'PDF转图片 - 在线导出PNG与JPEG不上传',
  tagline: '每页导出成 PNG 或 JPEG',
  description:
    '免费在线 PDF 转图片工具，把 PDF 每页渲染成图片导出，支持 PNG 无损与 JPEG 小体积两种格式，可调清晰度倍率，1 倍约 96 DPI、2 倍约 144 DPI 满足打印需求。全部在浏览器本地用 pdf.js 完成，不上传。',
  keywords: ['PDF 转图片', '在线 PDF 转 PNG', 'PDF 转 JPG', 'PDF 导出图片', 'pdf to image'],
  category: 'pdf',
  tags: ['PDF', '图片', '转换'],
  icon: 'file-stack',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-13',
  updatedAt: '2026-12-13',
  priority: 8,
  faq: [
    {
      q: '转换后图片会模糊吗？',
      a: '不会。页面按原始矢量内容重新渲染成位图，清晰度取决于你选的倍率。2 倍（约 144 DPI）已经能满足打印需求，3 倍适合放大查看细节。',
    },
    {
      q: '文件会上传到服务器吗？',
      a: '不会。渲染过程在你自己的浏览器里用 pdf.js 完成，PDF 数据一步都没有离开设备。',
    },
    {
      q: '选 PNG 还是 JPEG？',
      a: '要清晰度选 PNG，文字边缘更干净，体积偏大。要体积小选 JPEG，照片类页面压缩明显，适合发微信或上传系统。',
    },
    {
      q: '能只转其中几页吗？',
      a: '可以。在页码框里写「1, 3, 5-8」这样的范围，或者点缩略图勾选，只导你指定的那些页。',
    },
  ],
  related: ['images-to-pdf', 'pdf-split'],
});
