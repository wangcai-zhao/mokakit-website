import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'stepper-motor-calculator',
  name: '步进电机每毫米步数计算器',
  seoTitle: '步进电机计算器 - 皮带丝杠steps/mm与M92生成',
  tagline: '理论计算与卡尺实测双模式',
  description: '免费在线 3D 打印机步进电机每毫米步数计算器，支持皮带传动、丝杠传动与卡尺物理校准三种模式，按步距角、驱动器细分、皮带节距与带轮齿数或丝杠导程算出 steps/mm，并生成可复制的 M92 与 M500 命令。',
  keywords: ['步进电机计算器', 'steps per mm计算', '皮带传动步数', '丝杠导程细分'],
  category: 'calc',
  tags: ['3D打印', '步进电机', '校准', 'G代码'],
  icon: 'gauge',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 8,
  faq: [
    { q: '为什么 1.8° 电机配 1/16 细分、20 齿 GT2 带轮正好是 80 步每毫米？', a: '1.8° 电机每圈 200 全步，1/16 细分下每圈 3200 微步；GT2 皮带节距 2 毫米、20 齿带轮每圈走 40 毫米。3200 除以 40 等于 80 步每毫米。' },
    { q: '理论值和卡尺实测值不一致，该信哪个？', a: '实际装配中皮带拉伸、带轮公差和细分非线性都会带来偏差，最终应以卡尺实测校准为准。理论值适合装新机时设初始参数，实测值用于精调。' },
    { q: '丝杠导程和螺距有什么不同？', a: '单头螺纹的导程等于螺距；多头螺纹的总导程等于螺距乘螺纹头数。例如 TR8x8 常为螺距 2 毫米、4 头，总导程 8 毫米。' },
    { q: '细分设得越高越精准吗？', a: '细分提高运动平稳性与静音性，但微步定位精度受电机扭矩线性度限制，并非越高越准。3D 打印机常用 1/16 或 1/32，太高反而容易丢步。' }
  ],
  related: ['xyz-axis-calibration', 'e-step-calculator', 'z-axis-magic-number'],
});
