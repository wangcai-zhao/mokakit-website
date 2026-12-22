import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'oldExposure', label: '基准曝光时间', default: '2.5', min: 0.1, step: 0.1, unit: '秒' },
  { key: 'oldHeight', label: '基准层高', default: '0.05', min: 0.005, step: 0.01, unit: 'mm', hint: '50 微米 = 0.05 mm' },
  { key: 'newHeight', label: '目标层高', default: '0.03', min: 0.005, step: 0.01, unit: 'mm', hint: '30 微米 = 0.03 mm' },
  { key: 'model', label: '固化物理模型', default: 'beer', type: 'select', options: [{ value: 'beer', label: 'Beer-Lambert（推荐，0.75 次幂）' }, { value: 'linear', label: '线性比例缩放' }] },
  { key: 'bottomLayers', label: '底层层数', default: '5', min: 1, max: 20, step: 1, unit: '层' },
  { key: 'bottomMult', label: '底层曝光倍数', default: '10', type: 'select', options: [{ value: '8', label: '8 倍' }, { value: '10', label: '10 倍' }, { value: '12', label: '12 倍' }, { value: '15', label: '15 倍' }] }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: '50um → 30um', patch: { oldExposure: '2.5', oldHeight: '0.05', newHeight: '0.03', model: 'beer' } },
  { label: '50um → 20um', patch: { oldExposure: '2.5', oldHeight: '0.05', newHeight: '0.02', model: 'beer' } },
  { label: '30um → 50um', patch: { oldExposure: '1.8', oldHeight: '0.03', newHeight: '0.05', model: 'beer' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const E = num('oldExposure');
  const H0 = num('oldHeight');
  const H1 = num('newHeight');
  const mult = num('bottomMult');
  const layers = num('bottomLayers');
  if (E <= 0 || H0 <= 0 || H1 <= 0) return { rows: [], error: '基准曝光时间、旧层高与新层高都必须大于 0。' };
  const ratio = H1 / H0;
  const next = v.model === 'linear' ? E * ratio : E * Math.pow(ratio, 0.75);
  const bottom = next * mult;
  const delta = (next - E) / E * 100;
  return {
    headline: { label: '推荐新层曝光时间', value: next.toFixed(2) + ' 秒', sub: '底层曝光 ' + bottom.toFixed(1) + ' 秒 × ' + layers + ' 层' },
    rows: [
      { label: '新层曝光时间', value: next.toFixed(2) + ' s', strong: true },
      { label: '底层曝光时间', value: bottom.toFixed(1) + ' s（' + mult + ' 倍）' },
      { label: '底层层数', value: layers.toFixed(0) + ' 层' },
      { label: '相对基准变化', value: (delta >= 0 ? '+' : '') + delta.toFixed(1) + '%（' + (delta >= 0 ? '增加' : '减少') + '）' },
      { label: '使用模型', value: v.model === 'linear' ? '线性比例' : 'Beer-Lambert 0.75 次幂' },
    ],
    note: '换层高后可先打印曝光测试矩阵验证，再微调 0.1 到 0.2 秒；保持 LCD 屏幕与离型膜清洁以确保光照均匀。',
  };
}

export default function ResinExposureCalculator() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"线性模型：新曝光 = 旧曝光 × 新层高 ÷ 旧层高；Beer-Lambert 模型：新曝光 = 旧曝光 × (新层高 ÷ 旧层高) 的 0.75 次方。"}
      source={"3DPrintMetric 树脂曝光时间计算器内联公式"}
    />
  );
}
