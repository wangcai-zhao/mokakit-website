import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'images-to-pdf',
  name: '图片转 PDF',
  seoTitle: '图片转PDF - 多张图片在线合成PDF不上传',
  tagline: '多张图按顺序合成一个 PDF',
  description:
    '免费在线图片转 PDF 工具，把多张图片按顺序合成一个 PDF，支持 JPEG、PNG、WebP，可选 A4、Letter、原图尺寸、方向与页边距。全部在浏览器本地用 pdf-lib 完成，图片不上传服务器，适合整理证件照、发票与扫描件。',
  keywords: ['图片转 PDF', '在线图片转 PDF', '多张图片合成 PDF', '照片转 PDF', 'image to pdf'],
  category: 'pdf',
  tags: ['PDF', '图片', '转换'],
  icon: 'image-down',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-13',
  updatedAt: '2026-12-13',
  priority: 8,
  faq: [
    {
      q: '图片会上传到服务器吗？',
      a: '不会。整个转换过程在你自己的浏览器里完成，图片数据一步都没有离开设备。身份证、发票、合同扫描件都可以放心用。',
    },
    {
      q: '转换后图片会变模糊吗？',
      a: '不会。图片按原始像素嵌入 PDF，不做缩放压缩（除非图片比纸张还大，需要等比缩小以适应页面）。',
    },
    {
      q: '支持哪些图片格式？',
      a: 'JPEG、PNG、WebP。WebP 会先转成 JPEG 再嵌入，因为 PDF 标准不直接支持 WebP。',
    },
    {
      q: '怎么把多张图合成一个 PDF？',
      a: '一次选中多张图或分批拖进来，用上下箭头调整顺序，点转换就得到一个按顺序排列的 PDF。',
    },
  ],
  related: ['pdf-to-images', 'pdf-merge'],
});
