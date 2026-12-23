import { defineTool } from '../types';

export default defineTool({
  id: 'ulid-generator',
  name: 'ULID 生成器',
  seoTitle: 'ULID 生成器 - 在线批量生成按时间排序的唯一标识符',
  tagline: '比 UUID 更适合做主键',
  description:
    '免费在线 ULID 生成器，一键批量生成按时间字典序排序的唯一标识符，可指定时间戳，查看 48 位时间戳与 80 位随机数构成，并提供大小写与分隔符选项。ULID 兼容 UUID 存储且天然按时间有序，适合数据库主键与追踪 ID。',
  keywords: ['ULID生成器', 'ULID', 'UUID替代', '有序唯一ID', '数据库主键'],
  category: 'dev',
  tags: ['ULID', 'UUID', 'ID生成', '数据库', '开发'],
  icon: 'list',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-11',
  updatedAt: '2026-12-11',
  priority: 6,
  related: ['uuid-generator', 'api-key-gen'],
  faq: [
    {
      q: 'ULID 和 UUID 有什么区别？',
      a: 'UUID v4 完全随机，不含时间信息，做数据库主键时插入顺序随机会导致索引频繁分裂、写入变慢。ULID 前 48 位是毫秒时间戳、后 80 位随机，生成的 ID 天然按时间递增排序，写入是追加式的，对索引友好。ULID 长度同样是 26 个字符（比 UUID 的 36 个短），且二进制格式与 UUID 完全兼容。',
    },
    {
      q: 'ULID 会不会重复？',
      a: '同一个毫秒内，80 位随机数提供约 1.2 乘 10 的 24 次方种组合，碰撞概率极低。但严格来说 ULID 不保证绝对唯一——如果在同一毫秒内生成超过这个量级的 ID 才会出问题，实际场景可以忽略。需要绝对唯一保证时选 UUID v1 或数据库自增主键。',
    },
    {
      q: 'ULID 里的时间戳能读出来吗？',
      a: '能。ULID 前 10 个字符是 Crockford Base32 编码的毫秒时间戳，可以用工具或库直接解码出创建时间。本工具生成后会显示对应的时间，方便核对。',
    },
    {
      q: '为什么 ULID 用 Crockford Base32 而不是十六进制？',
      a: 'Base32 每字符携带 5 位信息，26 个字符正好装下 128 位，比 UUID 的 36 个字符短。选 Crockford 变体是因为它去掉了容易混淆的字母 I、L、O 和数字 0、1，人工抄写和口头传达时不容易出错。',
    },
  ],
});
