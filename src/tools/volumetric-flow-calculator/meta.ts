import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'volumetric-flow-calculator',
  name: '体积流量与挤出头上限计算器',
  seoTitle: '体积流量计算器 - 挤出头最大熔化能力与安全速度',
  tagline: '核对热端跟不跟得上速度',
  description: '免费在线 3D 打印体积流量计算器，按线宽、层高与打印速度算出所需体积流量，对照标准 V6、拓竹原装、Volcano、CHT 与自定义热端上限给出冗余度、安全诊断与允许的最大打印速度，避免高速打印挤出打滑。',
  keywords: ['体积流量计算器', '最大体积流量', '热端熔化能力', '挤出头速度上限'],
  category: 'calc',
  tags: ['3D打印', '体积流量', '热端', '打印速度'],
  icon: 'zap',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 9,
  faq: [
    { q: '体积流量为什么是高速打印的硬上限？', a: '打印头走多快不等于热端能熔多快。每秒进入加热块的塑料体积一旦超过熔化能力，挤出齿轮就会打滑发出咔哒声，模型出现挤出不足甚至断料。现代切片软件都提供「最大体积速度」参数来自动降速。' },
    { q: '常见挤出头大概能跑多少流量？', a: '经典 E3D V6 约 12 到 15 立方毫米每秒，拓竹原装与 Creality Spider 约 20 到 24，Volcano 与 Rapido HF 约 25 到 30，Bondtech CHT 约 35 到 45，SuperVolcano 或 Rapido UHF 可达 70 到 80。' },
    { q: '提高喷嘴温度能提升流量上限吗？', a: '可以。升温降低熔体黏度，通常能扩大 15% 到 30% 的流量上限，但会带来拉丝、垂挂和热降解风险，不能无限加温。' },
    { q: '安全冗余为什么建议留 20%？', a: '高流量下温度波动、材料批次差异和长时连续打印都会吃掉余量。把所需流量控制在热端上限的 80% 以内，稳定性明显更好。' }
  ],
  related: ['flow-rate-calibrator', 'line-width-calculator', 'acceleration-distance'],
});
