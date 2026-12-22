import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'acceleration-distance',
  name: '加速度与速度距离计算器',
  seoTitle: '3D打印机加速度距离计算器 - 能否达到目标速度',
  tagline: '算清加速到目标速度需要多长',
  description: '免费在线 3D 打印机加速度距离计算器，按运动学公式算出从起步速度加速到目标打印速度所需的距离与时间，以及加减速合计的最短直线长度，内置 Ender 3、Klipper、CoreXY 常见加速度预设，解释为何高速设置没生效。',
  keywords: ['加速度距离计算器', '3D打印加速度', '目标速度跑道', 'Klipper加速度设置'],
  category: 'calc',
  tags: ['3D打印', '加速度', '打印速度', '运动学'],
  icon: 'gauge',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 8,
  faq: [
    { q: '为什么切片设了 300 毫米每秒，实际却跑不到？', a: '打印头需要一段直线距离才能加速到目标速度。以 500 毫米每二次方秒的加速度为例，从静止加到 300 毫米每秒需要 90 毫米，再减速又需要 90 毫米；如果模型上最长直线只有 40 毫米，就永远到不了 300。' },
    { q: '加速度越高越好吗？', a: '不是。加速度提高能缩短小线段密集模型的耗时，但超过机架刚性承受范围会引起抖动、丢步和振纹。CoreXY 机器可上到 5000 到 20000，普通抛床机器多在 500 到 1500。' },
    { q: 'Jerk 或方角速度在这里起什么作用？', a: 'Marlin 的 Jerk 与 Klipper 的方角速度允许转角处保留一定起步速度，相当于给加速公式一个非零初速度，从而缩短达到目标速度的距离。本工具默认从静止起步，给出保守上界。' },
    { q: '怎么知道该调固件还是切片？', a: '固件里的 M201 或 printer.cfg 是加速度上限，切片软件里的打印加速度是实际请求值。请求值超过上限会被固件截断，两边都要匹配才能生效。' }
  ],
  related: ['volumetric-flow-calculator', 'belt-tension-audio', '3d-print-time'],
});
