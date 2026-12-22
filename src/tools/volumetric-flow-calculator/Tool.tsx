import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'width', label: '挤出线宽', default: '0.45', min: 0.05, step: 0.01, unit: 'mm', hint: '通常比喷嘴直径宽 10–20%' },
  { key: 'layer', label: '层高', default: '0.20', min: 0.01, step: 0.02, unit: 'mm', hint: '一般不超过喷嘴直径的 75%' },
  { key: 'speed', label: '打印速度', default: '150', min: 1, step: 10, unit: 'mm/s' },
  { key: 'hotend', label: '挤出头 / 硬件上限', default: '15', type: 'select', options: [{ value: '12', label: '短熔区 V6 保守（12 mm³/s）' }, { value: '15', label: '标准 V6 / Revo（15 mm³/s）' }, { value: '24', label: '拓竹原装 / Volcano（24 mm³/s）' }, { value: '45', label: '高流量 CHT（45 mm³/s）' }, { value: '80', label: 'SuperVolcano / UHF（80 mm³/s）' }, { value: 'custom', label: '自定义流量上限' }] },
  { key: 'customLimit', label: '自定义流量上限', default: '15', min: 0.1, step: 1, unit: 'mm³/s' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: 'V6 标准 0.45×0.2×150', patch: { width: '0.45', layer: '0.20', speed: '150', hotend: '15' } },
  { label: '拓竹 0.45×0.2×250', patch: { width: '0.45', layer: '0.20', speed: '250', hotend: '24' } },
  { label: 'CHT 0.6×0.3×200', patch: { width: '0.60', layer: '0.30', speed: '200', hotend: '45' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const w = num('width');
  const h = num('layer');
  const s = num('speed');
  const limit = v.hotend === 'custom' ? num('customLimit') : num('hotend');
  if (w <= 0 || h <= 0 || s <= 0 || limit <= 0) return { rows: [], error: '线宽、层高、速度与流量上限都必须大于 0。' };
  const flow = w * h * s;
  const ratio = flow / limit;
  const headroom = (1 - ratio) * 100;
  const maxSpeed = limit / (w * h);
  const status = ratio <= 0.8 ? '安全' : ratio <= 1 ? '接近上限（建议降速）' : '超出上限（挤出失败风险）';
  return {
    headline: { label: '所需体积流量', value: flow.toFixed(2) + ' mm³/s', sub: '热端上限 ' + limit.toFixed(1) + ' mm³/s · ' + status },
    rows: [
      { label: '所需体积流量', value: flow.toFixed(2) + ' mm³/s', strong: true },
      { label: '当前热端上限', value: limit.toFixed(1) + ' mm³/s' },
      { label: '剩余冗余量', value: headroom >= 0 ? headroom.toFixed(1) + '%' : '超出 ' + Math.abs(headroom).toFixed(1) + '%' },
      { label: '安全诊断', value: status, strong: true },
      { label: '该热端允许的最大速度', value: maxSpeed.toFixed(1) + ' mm/s' },
      { label: '留 20% 余量的推荐速度', value: (maxSpeed * 0.8).toFixed(1) + ' mm/s' },
    ],
    note: '把「留 20% 余量的推荐速度」填进切片软件的最大体积速度或打印速度，可在高速与稳定之间取得平衡。',
  };
}

export default function VolumetricFlowCalculator() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"所需流量 = 线宽 × 层高 × 打印速度；最大安全速度 = 0.8 × 热端流量上限 ÷（线宽 × 层高）。"}
      source={"3DPrintMetric 体积流量计算器内联公式"}
    />
  );
}
