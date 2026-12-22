import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'axis', label: '目标轴', default: 'X', type: 'select', options: [{ value: 'X', label: 'X 轴' }, { value: 'Y', label: 'Y 轴' }, { value: 'Z', label: 'Z 轴' }] },
  { key: 'current', label: '当前步进/毫米', default: '80', min: 0.01, step: 0.1, unit: '步/mm', hint: '发送 M503 可从固件读回' },
  { key: 'target', label: '设定距离（目标尺寸）', default: '20', min: 1, step: 1, unit: 'mm' },
  { key: 'actual', label: '卡尺实测距离', default: '19.85', min: 0.01, step: 0.05, unit: 'mm' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: '20mm 方块偏小 19.85', patch: { axis: 'X', current: '80', target: '20', actual: '19.85' } },
  { label: '20mm 方块偏大 20.20', patch: { axis: 'Y', current: '80', target: '20', actual: '20.20' } },
  { label: 'Z 轴 400 步/mm', patch: { axis: 'Z', current: '400', target: '20', actual: '19.90' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const axis = v.axis;
  const cur = num('current');
  const target = num('target');
  const actual = num('actual');
  if (cur <= 0 || target <= 0 || actual <= 0) return { rows: [], error: '当前步数、目标距离与实测距离都必须大于 0。' };
  const next = target / actual * cur;
  const err = (actual - target) / target * 100;
  const gcode = 'M92 ' + axis + next.toFixed(2) + '\nM500';
  return {
    headline: { label: '新的 ' + axis + ' 轴步进/毫米', value: next.toFixed(2) + ' 步/mm', sub: '设定 ' + target + ' mm，实测 ' + actual + ' mm' },
    rows: [
      { label: '尺寸误差', value: (err >= 0 ? '+' : '') + err.toFixed(2) + '%（' + (err > 0 ? '偏大' : err < 0 ? '偏小' : '准确') + '）' },
      { label: '相对当前值调整', value: (next >= cur ? '+' : '') + (next - cur).toFixed(2) + ' 步/mm' },
      { label: '校准后等效尺寸（理论）', value: target.toFixed(2) + ' mm', strong: true },
      { label: '推荐 G 代码', value: 'M92 ' + axis + next.toFixed(2) + ' ; M500' },
    ],
    copyText: gcode,
    copyLabel: '复制 G 代码命令',
    note: axis === 'Z' ? 'Z 轴偏短常由首层挤压过量造成，建议先检查首层高度再决定是否调整 Z 步数。' : '调整后请重新打印同款校准方块，冷却至室温再测量确认。',
  };
}

export default function XyzAxisCalibration() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"新步数 = 设定距离 ÷ 实测距离 × 当前步数。例如 80 步每毫米、设定 20 毫米实测 19.5 毫米，新值约 82.05。"}
      source={"3DPrintMetric XYZ 轴校准计算器内联公式"}
    />
  );
}
