import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'flow-rate-calibrator',
  name: '切片软件流量校准器',
  seoTitle: '3D打印流量校准器 - 挤出倍率与壁厚偏差计算',
  tagline: '算出切片软件该用的流量倍率',
  description: '免费在线 3D 打印切片流量校准器，支持耗材直径偏差法与空心方块壁厚法两种校准方式，按平方比或线性比公式算出推荐流量倍率与百分比，并给出卡尺读数诊断，解决挤出不足与过度挤出。',
  keywords: ['流量校准器', '挤出倍率计算', '线材直径偏差', '空心方块壁厚校准'],
  category: 'calc',
  tags: ['3D打印', '流量', '校准', '挤出倍率'],
  icon: 'droplets',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 9,
  faq: [
    { q: 'E 步和流量倍率都校准，会不会重复补偿？', a: '不会，两者管的是不同环节。E 步先保证固件送进的线材长度准确，流量倍率再修正线径公差、熔体膨胀与材料特性造成的体积偏差。务必先校准 E 步，再调流量。' },
    { q: '为什么线径偏差要用平方比？', a: '切片软件按线材横截面积计算挤出体积，而圆截面积与直径平方成正比。实测 1.72 毫米而非 1.75 毫米时，截面积只有标称的约 96.6%，因此流量要乘 1.75 平方除以 1.72 平方，约 1.035。' },
    { q: '空心方块法怎么量壁宽？', a: '切片时用 0% 填充、0 顶底、2 层外墙，打印 20 毫米空心方块，在顶部边缘用卡尺量四个面的壁厚取平均，避开底部 elephant foot 区域。预期壁宽等于线宽乘墙层数。' },
    { q: '流量倍率在哪个软件里改？', a: 'PrusaSlicer 与 Bambu Studio 叫「挤出倍率 / Extrusion Multiplier」，Cura 叫「流量 / Flow」，OrcaSlicer 在耗材设置里，通常按百分比填写，如 1.035 等于 103.5%。' }
  ],
  related: ['e-step-calculator', 'volumetric-flow-calculator', 'line-width-calculator'],
});
