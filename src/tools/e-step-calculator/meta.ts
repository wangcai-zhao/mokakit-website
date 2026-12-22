import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'e-step-calculator',
  name: '挤出机 E 步校准计算器',
  seoTitle: 'E步校准计算器 - 挤出机M92步数与G代码生成',
  tagline: '校准挤出机每毫米步数',
  description: '免费在线 3D 打印机挤出机 E 步校准器，支持直接测量法与 120 毫米卡尺标记法，按目标挤出长度与实际长度算出新的 steps/mm 与流量偏差，一键生成可复制的 M92 与 M500 G 代码命令。',
  keywords: ['E步校准', '挤出机校准计算器', 'M92 E步', '3D打印挤出不足'],
  category: 'calc',
  tags: ['3D打印', 'E步', '校准', 'G代码'],
  icon: 'ruler',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 9,
  faq: [
    { q: 'E 步和切片软件里的流量倍率有什么区别？', a: 'E 步校准的是「电机转多少步送进多少毫米线材」这一机械比例，属于打印机固件设置；流量倍率校准的是挤出体积与线宽的关系，属于切片软件设置。先校准 E 步，再校准流量，顺序不要颠倒。' },
    { q: '为什么要用 120 毫米卡尺标记法？', a: '直接测量 100 毫米挤出丝时，弯折的线材不好拉直量准。标记法先在距入口 120 毫米处画线，挤出 100 毫米后量剩余距离，实际挤出量等于初始距离减去剩余距离，用卡尺读数更稳定。' },
    { q: 'M500 保存失败怎么办？', a: '部分厂商固件禁用了 EEPROM 写入，M500 会返回错误。此时需要把 M92 新值写进固件配置（如 Klipper 的 printer.cfg）或每次开机通过终端发送 M92。' },
    { q: '换 TPU 需要重新校准 E 步吗？', a: '不需要。E 步是电机与驱动齿轮的机械参数，与耗材软硬无关。柔性材料挤出量不同应调整切片软件的流量倍率，而不是改 E 步。' }
  ],
  related: ['xyz-axis-calibration', 'flow-rate-calibrator', 'stepper-motor-calculator'],
});
