import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'method', label: '校准方法', default: 'diameter', type: 'select', options: [{ value: 'diameter', label: '耗材直径偏差法' }, { value: 'wall', label: '空心方块壁厚法' }] },
  { key: 'nominal', label: '标称线径', default: '1.75', type: 'select', options: [{ value: '1.75', label: '1.75 mm' }, { value: '2.85', label: '2.85 mm' }, { value: '3.00', label: '3.00 mm' }] },
  { key: 'measuredDia', label: '实测平均线径', default: '1.72', min: 0.1, step: 0.01, unit: 'mm', hint: '三个不同位置卡尺读数的平均值' },
  { key: 'currentFlow1', label: '当前流量倍率（线径法）', default: '1.0', min: 0.1, step: 0.01, unit: '倍' },
  { key: 'expectedWall', label: '切片预期壁厚', default: '0.8', min: 0.01, step: 0.05, unit: 'mm', hint: '例如 2 层墙 × 0.4mm 线宽 = 0.8mm' },
  { key: 'measuredWall', label: '卡尺实测壁厚', default: '0.78', min: 0.01, step: 0.01, unit: 'mm' },
  { key: 'currentFlow2', label: '当前流量倍率（壁厚法）', default: '1.0', min: 0.1, step: 0.01, unit: '倍' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: '线径偏细 1.72mm', patch: { method: 'diameter', nominal: '1.75', measuredDia: '1.72', currentFlow1: '1.0' } },
  { label: '壁厚不足 0.78/0.80', patch: { method: 'wall', expectedWall: '0.8', measuredWall: '0.78', currentFlow2: '1.0' } },
  { label: '2.85mm 线材校准', patch: { method: 'diameter', nominal: '2.85', measuredDia: '2.82', currentFlow1: '1.0' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  let next = 1;
  let formula = '';
  let diag = '';
  if (v.method === 'diameter') {
    const nom = num('nominal');
    const meas = num('measuredDia');
    const cur = num('currentFlow1');
    if (nom <= 0 || meas <= 0) return { rows: [], error: '标称线径与实测线径都必须大于 0。' };
    next = Math.pow(nom / meas, 2) * cur;
    formula = '新流量 = (' + nom + ' ÷ ' + meas + ')² × ' + cur.toFixed(2);
    const pct = (next - cur) * 100;
    diag = Math.abs(pct) < 0.3 ? '线径基本符合规格，维持当前流量即可。' : pct > 0 ? '线材略偏细，需要提高约 ' + pct.toFixed(1) + '% 流量以避免挤出不足。' : '线材略偏粗，需要降低约 ' + Math.abs(pct).toFixed(1) + '% 流量以避免过度挤出。';
  } else {
    const exp = num('expectedWall');
    const meas = num('measuredWall');
    const cur = num('currentFlow2');
    if (exp <= 0 || meas <= 0) return { rows: [], error: '预期壁厚与实测壁厚都必须大于 0。' };
    next = (exp / meas) * cur;
    formula = '新流量 = (' + exp + ' ÷ ' + meas + ') × ' + cur.toFixed(2);
    const pct = (next - cur) * 100;
    diag = Math.abs(pct) < 0.3 ? '壁厚与预期一致，流量已经校准。' : pct > 0 ? '实测壁偏薄，需要提高约 ' + pct.toFixed(1) + '% 流量。' : '实测壁偏厚，需要降低约 ' + Math.abs(pct).toFixed(1) + '% 流量。';
  }
  return {
    headline: { label: '推荐切片软件流量', value: next.toFixed(3) + ' 倍（' + (next * 100).toFixed(1) + '%）' },
    rows: [
      { label: '推荐流量倍率', value: next.toFixed(3), strong: true },
      { label: '百分比写法', value: (next * 100).toFixed(1) + '%' },
      { label: '校准公式', value: formula },
      { label: '诊断', value: diag },
    ],
    note: 'PrusaSlicer / Bambu Studio 填「挤出倍率」，Cura 填「流量」。改完建议再打一次校准件验证。',
  };
}

export default function FlowRateCalibrator() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"线径法按截面积平方比计算；空心壁厚法按预期壁厚与实测壁厚线性比计算。"}
      source={"3DPrintMetric 流量校准器内联公式"}
    />
  );
}
