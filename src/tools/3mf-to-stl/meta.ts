import { defineTool } from '@/tools/types';

export default defineTool({
  id: '3mf-to-stl',
  name: '3MF 转 STL 提取器',
  seoTitle: '3MF转STL - 本地解包多网格提取工具',
  tagline: '把 3MF 项目里的网格拆成 STL',
  description: '免费在线 3MF 转 STL 工具，本地解包 Bambu Studio、OrcaSlicer 等 3MF 项目，提取全部网格为独立二进制 STL，支持按声明单位换算毫米与 ZIP 批量下载，文件不上传。',
  keywords: ['3MF转STL', '3MF解包', 'Bambu Studio 导出 STL', '多网格提取'],
  category: 'convert',
  tags: ['3MF', 'STL', '3D打印', '格式转换'],
  icon: 'files',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 9,
  faq: [
    { q: '为什么一个 3MF 文件会导出好几个 STL？', a: '3MF 是完整的项目容器，能把多个独立零件、多色组件和多打印板对象打包在一起。工具会把每个包含网格的 object 单独拆出来，方便您分别切片、单独修改或只打印其中某一件。' },
    { q: '转换后会丢失哪些信息？', a: 'STL 只保存三角面片坐标，因此 3MF 里的多色涂绘、材质、纹理、摆放位置、打印参数与支撑设置都会丢失，几何分辨率本身不会下降。需要保留这些信息时请继续使用 3MF 或切片软件原生项目。' },
    { q: '3MF 里声明的不是毫米怎么办？', a: '3MF 规范会在 model 根节点标注 unit（如 millimeter、inch、meter、feet）。工具读取该字段，并默认把坐标换算成切片软件通用的毫米后写出 STL；如果您想保留原始坐标数值，可以关掉换算开关。' },
    { q: '解包失败提示找不到 3D/3dmodel.model？', a: '请确认上传的是标准 .3mf 文件而不是改了后缀的 ZIP 或压缩过的其他归档。标准 3MF 容器内部一定有 3D/3dmodel.model 主描述文件，部分软件导出的项目还可能包含额外的辅助模型文件。' },
    { q: '我的模型会被上传到云端吗？', a: '不会。ZIP 解包、XML 解析、STL 二进制写入和 ZIP 打包全部在浏览器本地完成，不依赖任何 CDN 或远程服务。' }
  ],
  related: ['stl-checker', 'stl-unit-converter', '3d-print-spool'],
});
