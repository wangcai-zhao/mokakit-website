import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'direction', label: '换算方向', default: 'weight', type: 'select', options: [{ value: 'weight', label: '重量（克）→ 长度（米）' }, { value: 'length', label: '长度（米）→ 重量（克）' }] },
  { key: 'input', label: '输入数值', default: '1000', min: 0, step: 10, unit: 'g / m' },
  { key: 'material', label: '材料与密度', default: '1.24', type: 'select', options: [{ value: '1.24', label: 'PLA（1.24 g/cm³）' }, { value: '1.27', label: 'PETG（1.27 g/cm³）' }, { value: '1.04', label: 'ABS（1.04 g/cm³）' }, { value: '1.07', label: 'ASA（1.07 g/cm³）' }, { value: '1.21', label: 'TPU（1.21 g/cm³）' }, { value: '1.14', label: '尼龙 PA（1.14 g/cm³）' }, { value: '1.20', label: 'PC 聚碳酸酯（1.20 g/cm³）' }, { value: '1.30', label: '碳纤维 PLA（1.30 g/cm³）' }, { value: 'custom', label: '自定义密度' }] },
  { key: 'density', label: '材料密度', default: '1.24', min: 0.1, step: 0.01, unit: 'g/cm³' },
  { key: 'diameter', label: '耗材直径', default: '1.75', type: 'select', options: [{ value: '1.75', label: '1.75 mm（标准）' }, { value: '2.85', label: '2.85 mm' }, { value: 'custom', label: '自定义直径' }] },
  { key: 'customDia', label: '自定义直径', default: '1.75', min: 0.1, step: 0.01, unit: 'mm' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: '1kg PLA 1.75mm', patch: { direction: 'weight', input: '1000', material: '1.24', density: '1.24', diameter: '1.75' } },
  { label: '1kg PETG 1.75mm', patch: { direction: 'weight', input: '1000', material: '1.27', density: '1.27', diameter: '1.75' } },
  { label: '1kg ABS 1.75mm', patch: { direction: 'weight', input: '1000', material: '1.04', density: '1.04', diameter: '1.75' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const dir = v.direction;
  const rho = num('density');
  const d = num('customDia');
  if (rho <= 0 || d <= 0) return { rows: [], error: '密度与线径都必须大于 0。' };
  const areaMm2 = Math.PI * d * d / 4;
  const gramsPerMeter = areaMm2 * rho;
  const raw = num('input');
  const grams = dir === 'weight' ? raw : raw * gramsPerMeter;
  const meters = dir === 'weight' ? (gramsPerMeter > 0 ? raw / gramsPerMeter : 0) : raw;
  return {
    headline: { label: dir === 'weight' ? '可打印长度' : '对应耗材重量', value: dir === 'weight' ? meters.toFixed(2) + ' m' : grams.toFixed(1) + ' g' },
    rows: [
      { label: '线材截面积', value: areaMm2.toFixed(3) + ' mm²' },
      { label: '每米重量', value: gramsPerMeter.toFixed(2) + ' g/m' },
      { label: '耗材净重', value: grams.toFixed(1) + ' g' },
      { label: '可打印长度', value: meters.toFixed(2) + ' m', strong: true },
      { label: '线材总体积', value: (meters * areaMm2).toFixed(1) + ' cm³' },
      { label: '约合缠绕圈数（按 90mm 平均半径）', value: '~' + Math.round(meters / (2 * Math.PI * 0.09)).toLocaleString() + ' 圈' },
      { label: '约合 Benchy 小船（按 20g/个）', value: '~' + (grams / 20).toFixed(1) + ' 个' },
    ],
    note: '重量只填塑料净重，不要包含空料盘。选择材料预设时密度会自动同步到密度输入框。',
  };
}

function sync(key: string, raw: string): Record<string, string> {
  if (key === 'material' && raw !== 'custom') return { density: raw };
  if (key === 'diameter' && raw !== 'custom') return { customDia: raw };
  return {};
}

export default function FilamentWeightToLength() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      sync={sync}
      footer={"每米重量等于线材截面积（平方毫米）乘密度（克每立方厘米）。1.75 毫米 PLA 约 2.98 克每米，1 千克约 335 米。"}
      source={"3DPrintMetric 耗材重量与长度转换器"}
    />
  );
}
