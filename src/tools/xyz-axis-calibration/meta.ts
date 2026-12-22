import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'xyz-axis-calibration',
  name: 'XYZ 轴步进校准计算器',
  seoTitle: 'XYZ轴校准计算器 - 打印尺寸偏差修正M92',
  tagline: '按实测尺寸反推三轴步数',
  description: '免费在线 3D 打印机 XYZ 轴步进每毫米校准器，输入当前 steps/mm、设定打印距离与卡尺实测距离，瞬间算出新的校准步数与对应轴的 M92、M500 G 代码，修复校准方块打印偏大或偏小的问题。',
  keywords: ['XYZ轴校准', '步进每毫米计算', 'M92 X轴校准', '打印尺寸不准'],
  category: 'calc',
  tags: ['3D打印', 'XYZ校准', '步进电机', 'G代码'],
  icon: 'target',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 8,
  faq: [
    { q: '为什么打印 20 毫米方块量出来是 19.8 毫米？', a: '常见原因有三类：皮带张力或皮带轮误差导致每毫米步数偏差、过度挤出让外墙外凸、首层压扁造成底部外扩。先确认 E 步与流量已校准，再用本工具按实测尺寸调整轴步数。' },
    { q: 'Z 轴能直接用 20 毫米方块校准吗？', a: '不建议。首层过度挤压会让 Z 高度读数偏小，据此调 Z 轴步数反而会引入新误差。Z 轴通常按丝杠导程与电机细分理论计算，或打印更高的 100 毫米塔形件测量。' },
    { q: '不同材料要分别校准 X/Y 轴步数吗？', a: '不用。轴步数是皮带、带轮与电机的机械属性，与材料无关。ABS 或尼龙整体偏小属于材料收缩问题，应使用收缩缩放补偿，而不是改机械步数。' },
    { q: '算出的新步数怎么写入固件？', a: '通过终端发送 M92 X新值 Y新值 Z新值，再发 M500 保存；Klipper 则写入 printer.cfg 的 step_distance 或 rotation_distance。改完再打一次同款校准方块复测。' }
  ],
  related: ['e-step-calculator', 'stepper-motor-calculator', 'shrinkage-calculator'],
});
