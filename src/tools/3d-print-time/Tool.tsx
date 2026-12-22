import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'volume', label: '模型体积（实际体积）', default: '100', min: 0, step: 10, unit: 'cm³', hint: '可从切片软件的体积或耗材重量换算得到' },
  { key: 'infill', label: '填充率', default: '15', min: 0, max: 100, step: 5, unit: '%' },
  { key: 'speed', label: '打印速度', default: '60', min: 1, step: 10, unit: 'mm/s' },
  { key: 'layer', label: '层高', default: '0.20', min: 0.01, step: 0.04, unit: 'mm' },
  { key: 'nozzle', label: '喷嘴直径', default: '0.4', type: 'select', options: [{ value: '0.2', label: '0.2 mm' }, { value: '0.4', label: '0.4 mm（标准）' }, { value: '0.6', label: '0.6 mm' }, { value: '0.8', label: '0.8 mm' }] }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: '小摆件 30cm³ / 15%', patch: { volume: '30', infill: '15', speed: '60', layer: '0.20', nozzle: '0.4' } },
  { label: '手办 150cm³ / 20%', patch: { volume: '150', infill: '20', speed: '50', layer: '0.16', nozzle: '0.4' } },
  { label: '大件 0.6 喷嘴', patch: { volume: '400', infill: '20', speed: '90', layer: '0.28', nozzle: '0.6' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const vol = num('volume');
  const infill = Math.max(5, num('infill')) / 100;
  const speed = num('speed');
  const layer = num('layer');
  const nozzle = num('nozzle');
  const effWidth = nozzle * 1.1;
  const flow = effWidth * layer * speed;
  if (vol <= 0 || flow <= 0) return { rows: [], error: '请填写大于 0 的体积、速度、层高和喷嘴直径。' };
  const solidCm3 = vol * 0.15 + vol * 0.85 * infill;
  const seconds = (solidCm3 * 1000 / flow) * 1.3;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const fmt = (s: number) => {
    const hh = Math.floor(s / 3600);
    const mm = Math.floor((s % 3600) / 60);
    return hh + ' 小时 ' + mm + ' 分钟';
  };
  return {
    headline: { label: '预估打印时间', value: h + 'h ' + m + 'm', sub: '已包含约 30% 运动损耗余量' },
    rows: [
      { label: '有效实心体积', value: solidCm3.toFixed(1) + ' cm³' },
      { label: '体积流量', value: flow.toFixed(2) + ' mm³/s' },
      { label: '理论挤出耗时', value: fmt(seconds / 1.3) },
      { label: '含 30% 余量总耗时', value: fmt(seconds), strong: true },
      { label: '预计用电量（按 100W 估算）', value: (seconds / 3600 * 0.1).toFixed(2) + ' 度' },
    ],
    note: '不含支撑额外耗时、换色冲刷和冷却等待。大件或高填充打印请以切片软件结果为准。',
  };
}

export default function Print3dTime() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"体积流量公式为「喷嘴宽度 × 1.1 × 层高 × 打印速度」，即每秒挤出的塑料体积；有效体积按 15% 外壳加 85% 乘填充率估算，最后乘 1.3 补偿机械运动开销。"}
      source={"3DPrintMetric 打印时间计算器内联公式"}
    />
  );
}
