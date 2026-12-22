import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'length', label: '自由皮带长度', default: '150', min: 10, step: 10, unit: 'mm', hint: '移动工具头，量出龙门架到惰轮之间的悬空长度' },
  { key: 'tension', label: '目标张力', default: '20', min: 0.1, step: 1, unit: 'N', hint: '约 20 牛顿 ≈ 4.5 lbf，常见 15–30 N' },
  { key: 'mass', label: '皮带类型与线密度', default: '0.0013', type: 'select', options: [{ value: '0.00125', label: 'GT2 6mm（1.25 g/m，标准）' }, { value: '0.0013', label: 'GT2 6mm（1.30 g/m，玻纤增强）' }, { value: '0.00195', label: 'GT2 9mm（1.95 g/m，Voron / 高速）' }, { value: '0.0026', label: 'GT2 12mm（2.60 g/m）' }] }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: 'CoreXY 150mm / 20N', patch: { length: '150', tension: '20', mass: '0.0013' } },
  { label: 'Voron 9mm 200mm / 25N', patch: { length: '200', tension: '25', mass: '0.00195' } },
  { label: '短跨度 100mm / 20N', patch: { length: '100', tension: '20', mass: '0.0013' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const L = num('length');
  const T = num('tension');
  const mu = num('mass');
  if (L <= 0 || T <= 0 || mu <= 0) return { rows: [], error: '自由长度、张力与线密度都必须大于 0。' };
  const meters = L / 1000;
  const hz = (1 / (2 * meters)) * Math.sqrt(T / mu);
  return {
    headline: { label: '目标拨弦频率', value: Math.round(hz) + ' Hz', sub: '把皮带调至该频率即可' },
    rows: [
      { label: '目标频率', value: Math.round(hz) + ' Hz', strong: true },
      { label: '目标张力换算', value: (T * 0.2248).toFixed(1) + ' lbf' },
      { label: '自由跨度', value: L.toFixed(0) + ' mm（' + meters.toFixed(3) + ' m）' },
      { label: '皮带线密度', value: (mu * 1000).toFixed(2) + ' g/m' },
      { label: '频率与张力的关系', value: '张力翻倍，频率提高约 ' + (Math.SQRT2 - 1).toFixed(0) + '%（乘 1.41）' },
    ],
    note: '用手机频谱仪测量拨动瞬间的峰值；CoreXY 的 A、B 两条皮带请调到同一频率以保证龙门方正。',
  };
}

export default function BeltTensionAudio() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"频率 = 1 ÷ (2 × 自由长度（米）) × √(张力（牛顿）÷ 线密度（千克/米）)。"}
      source={"3DPrintMetric 皮带张力音频计算器内联公式"}
    />
  );
}
