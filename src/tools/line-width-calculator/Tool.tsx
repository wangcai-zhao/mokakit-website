import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'nozzle', label: '喷嘴直径', default: '0.4', min: 0.1, max: 2, step: 0.05, unit: 'mm' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: '0.2 mm 精细喷嘴', patch: { nozzle: '0.2' } },
  { label: '0.4 mm 标准喷嘴', patch: { nozzle: '0.4' } },
  { label: '0.6 mm 高速喷嘴', patch: { nozzle: '0.6' } },
  { label: '0.8 mm 大喷嘴', patch: { nozzle: '0.8' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const n = num('nozzle');
  if (n <= 0) return { rows: [], error: '喷嘴直径必须大于 0。' };
  const f = (k: number) => (n * k).toFixed(2) + ' mm';
  return {
    headline: { label: '推荐标准线宽（110%）', value: f(1.1), sub: '适合大部分墙体与外观面' },
    rows: [
      { label: '标准墙体（推荐值）', value: f(1.1), strong: true },
      { label: '标准墙体（取值范围 100–110%）', value: f(1.0) + ' – ' + f(1.1) },
      { label: '首层线宽（推荐值 125%）', value: f(1.25) },
      { label: '首层线宽（取值范围 120–150%）', value: f(1.2) + ' – ' + f(1.5) },
      { label: '填充线宽（推荐值 120%）', value: f(1.2) },
      { label: '填充线宽（取值范围 110–120%）', value: f(1.1) + ' – ' + f(1.2) },
      { label: '顶面/底面实心层（100%）', value: f(1.0) },
      { label: '最大极限参考（150–200%）', value: f(1.5) + ' – ' + f(2.0) },
    ],
    note: '线宽超过喷嘴约 150% 到 200% 后，塑料容易在喷嘴周围卷起并破坏表面，不建议继续加大。',
  };
}

export default function LineWidthCalculator() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"推荐系数：标准墙体 110%、首层 125%、填充 120%、顶底实心层 100%，均相对于喷嘴直径。"}
      source={"3DPrintMetric 线宽计算器内联公式"}
    />
  );
}
