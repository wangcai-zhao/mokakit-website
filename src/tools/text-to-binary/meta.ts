import { defineTool } from '../types';

export default defineTool({
  id: 'text-to-binary',
  name: '文本转二进制',
  seoTitle: '文本转二进制 - 在线汉字英文互转 0 和 1 代码',
  tagline: '文字与 0/1 互转',
  description:
    '免费在线文本转二进制工具，支持中文、英文、符号与 emoji 同 0 和 1 代码双向互转，可选 UTF-8、ASCII、GBK 编码与字节分隔符，全部浏览器本地运算不上传。适合编码教学、CTF 分析与前端调试，无需安装软件。',
  keywords: ['文本转二进制', '二进制转换', '汉字转二进制', '二进制转文字', 'binary converter'],
  category: 'text',
  tags: ['二进制', '编码', '转换', '文本', 'CTF'],
  icon: 'binary',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-11',
  updatedAt: '2026-12-11',
  priority: 5,
  related: ['base-converter', 'base64', 'morse-code', 'unicode-escape'],
  faq: [
    {
      q: '为什么一个汉字要 24 位二进制？',
      a: '因为 UTF-8 编码下一个常用汉字占 3 个字节，3 乘 8 等于 24 位。比如「中」字的 UTF-8 编码是 E4 B8 AD，转成二进制就是三组 8 位。英文字母只占 1 个字节，所以是 8 位。',
    },
    {
      q: '二进制转回文字为什么可能乱码？',
      a: '最常见的原因是编码方式对不上：原文字用 UTF-8 编码，转回时按 ASCII 或 GBK 解码就会乱码。另外如果二进制位数不是 8 的整数倍，说明数据不完整或被截断了，解码必然失败。',
    },
    {
      q: 'ASCII 和 UTF-8 怎么选？',
      a: '只有纯英文、数字和常见符号时选 ASCII 即可，编码结果更短。包含中文、emoji 或任何非 ASCII 字符就必须选 UTF-8，否则超出范围的部分无法编码。日常使用直接选 UTF-8 最稳妥。',
    },
    {
      q: '二进制字符串里的空格要不要紧？',
      a: '不要紧。工具会自动忽略空格、逗号、换行这些分隔符，只提取 0 和 1。所以粘贴时带不带空格都能正常解码，方便从不同来源复制过来的数据。',
    },
  ],
});
