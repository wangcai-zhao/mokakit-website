import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'weight', label: '打印件重量', default: '50', min: 0, step: 1, unit: 'g' },
  { key: 'density', label: '材料密度', default: '1.24', min: 0.01, step: 0.01, unit: 'g/cm³' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: 'PLA 1.24', patch: { density: '1.24' } },
  { label: 'PETG 1.27', patch: { density: '1.27' } },
  { label: 'ABS 1.04', patch: { density: '1.04' } },
  { label: '标准树脂 1.11', patch: { density: '1.11' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const w = num('weight');
  const rho = num('density');
  if (rho <= 0) return { rows: [], error: '材料密度必须大于 0。' };
  const cm3 = w / rho;
  return {
    headline: { label: '换算体积', value: cm3.toFixed(2) + ' cm³', sub: '等于 ' + cm3.toFixed(2) + ' 毫升' },
    rows: [
      { label: '立方厘米（cm³ / mL）', value: cm3.toFixed(2), strong: true },
      { label: '立方毫米（mm³）', value: Math.round(cm3 * 1000).toLocaleString() },
      { label: '所用密度', value: rho.toFixed(2) + ' g/cm³' },
      { label: '同体积 PLA 约重', value: (cm3 * 1.24).toFixed(1) + ' g' },
      { label: '同体积 ABS 约重', value: (cm3 * 1.04).toFixed(1) + ' g' },
    ],
    note: '结果反映实际塑料体积，不代表带填充的零件外轮廓体积。',
  };
}

export default function GramsToVolume() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"体积等于质量除以密度。1 立方厘米等于 1000 立方毫米，也等于 1 毫升。"}
      source={"3DPrintMetric 克数到体积计算器"}
    />
  );
}
