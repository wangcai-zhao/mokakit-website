import { defineTool } from '@/tools/types';

export default defineTool({
  id: 'power-supply-rating',
  name: '3D 打印机电源 PSU 额定功率计算器',
  seoTitle: '3D打印机电源功率计算器 - PSU瓦数与安培数下限',
  tagline: '算清组装机型该买多大电源',
  description: '免费在线 3D 打印机电源额定功率计算器，汇总热床、热端、步进电机与主板风扇的最大负载，按 20% 安全余量向上取整给出推荐 PSU 瓦数与 12V、24V 所需安培数，防止电压突降与过热风险。',
  keywords: ['3D打印机电源计算器', 'PSU额定功率', '24V电源安培数', '热床功率核算'],
  category: 'calc',
  tags: ['3D打印', '电源', '功率', '装机'],
  icon: 'plug',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  priority: 7,
  faq: [
    { q: '为什么要在理论最大负载上再加 20%？', a: '电源长时间满载运行会持续发热、缩短寿命，电机加速和加热瞬间还会出现短时峰值。20% 余量让电源工作在更凉快高效的区间，也避免电压突降导致主板重启。' },
    { q: '交流 AC 加热床要不要算进直流电源？', a: '不用。如果硅胶加热垫通过固态继电器直接接市电，它不消耗直流 PSU 的功率，填 0 即可，此时一个小功率直流电源就能带动电机与热端。' },
    { q: '换个更大瓦数的电源会更费电吗？', a: '不会。电源按需输出，接一台峰值 200 瓦的机器，1000 瓦电源也只从插座取用实际所需功率加少量转换损耗，大电源只是留出更多安全余量。' },
    { q: '12V 和 24V 该选哪个？', a: '优先 24V。同样功率下 24V 电流只有 12V 的一半，线损更低、加热更快，也更容易配到合适线径；计算出的安培数可直接用来选电源和导线规格。' }
  ],
  related: ['3d-print-electricity', 'belt-tension-audio', 'volumetric-flow-calculator'],
});
