import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'target', label: '目标成品尺寸', default: '100', min: 0.01, step: 1, unit: 'mm' },
  { key: 'material', label: '材料预设', default: '1.2', type: 'select', options: [{ value: '0.2', label: 'PLA（约 0.2%）' }, { value: '0.5', label: 'PETG（约 0.5%）' }, { value: '1.2', label: 'ABS（约 1.2%）' }, { value: '1.3', label: 'ASA（约 1.3%）' }, { value: '1.8', label: '尼龙（约 1.8%）' }, { value: '2.5', label: 'SLA 树脂（约 2.5%）' }, { value: 'custom', label: '自定义收缩率' }] },
  { key: 'rate', label: '收缩率', default: '1.2', min: 0, max: 20, step: 0.1, unit: '%' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: 'ABS 100mm', patch: { target: '100', material: '1.2', rate: '1.2' } },
  { label: '尼龙 50mm', patch: { target: '50', material: '1.8', rate: '1.8' } },
  { label: '树脂 30mm', patch: { target: '30', material: '2.5', rate: '2.5' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const target = num('target');
  const rate = num('rate');
  if (target <= 0 || rate < 0 || rate >= 100) return { rows: [], error: '目标尺寸须大于 0，收缩率须在 0 到 100 之间。' };
  const remain = 1 - rate / 100;
  const scale = 100 / remain;
  const slicerSize = target * (scale / 100);
  const delta = slicerSize - target;
  const simple = target * (1 + rate / 100);
  return {
    headline: { label: '切片软件缩放比例', value: scale.toFixed(2) + '%', sub: '将 X、Y、Z 三轴统一设为该值' },
    rows: [
      { label: '切片模型尺寸', value: slicerSize.toFixed(2) + ' mm', strong: true },
      { label: '需要放大的差值', value: '+' + delta.toFixed(2) + ' mm' },
      { label: '实际收缩率', value: rate.toFixed(2) + '%' },
      { label: '简单加百分比的近似值', value: simple.toFixed(2) + ' mm（误差 ' + (simple - target).toFixed(3) + ' mm）' },
      { label: '按 0.2mm 层高约多出的层数', value: (delta / 0.2).toFixed(1) + ' 层' },
    ],
    note: '收缩率受腔室温度、喷嘴温度与冷却速度影响，紧密配合件建议先打 100mm 测试条实测校准。',
  };
}

function sync(key: string, raw: string): Record<string, string> {
  return key === 'material' && raw !== 'custom' ? { rate: raw } : {};
}

export default function ShrinkageCalculator() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      sync={sync}
      footer={"缩放比例 = 100 ÷ (1 − 收缩率 ÷ 100)。例如 ABS 收缩 1.2%，100 ÷ 0.988 ≈ 101.21%，即需把模型放大约 1.21%。"}
      source={"3DPrintMetric 收缩率与缩放计算器"}
    />
  );
}
