import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'resinPrice', label: '树脂每瓶价格', default: '150', min: 0, step: 10, unit: '¥' },
  { key: 'bottleMl', label: '单瓶容量', default: '1000', min: 1, step: 100, unit: 'ml' },
  { key: 'modelMl', label: '模型耗材体积', default: '30', min: 0, step: 5, unit: 'ml', hint: '从 Lychee / Chitubox 切片摘要读取' },
  { key: 'ipa', label: 'IPA / 清洗液（每次）', default: '1.5', min: 0, step: 0.5, unit: '¥' },
  { key: 'fep', label: 'FEP / ACF 离型膜（每次）', default: '1.0', min: 0, step: 0.5, unit: '¥' },
  { key: 'gloves', label: '手套与纸巾（每次）', default: '0.8', min: 0, step: 0.2, unit: '¥' },
  { key: 'machinePrice', label: '打印机价格', default: '1800', min: 0, step: 100, unit: '¥' },
  { key: 'machineLife', label: '预期寿命（LCD 约 2000h）', default: '2000', min: 1, step: 100, unit: 'h' },
  { key: 'printHours', label: '本次打印时长', default: '3', min: 0, step: 0.5, unit: 'h' },
  { key: 'hourly', label: '人工时薪', default: '30', min: 0, step: 5, unit: '¥/h' },
  { key: 'setupHours', label: '切片与准备时间', default: '0.2', min: 0, step: 0.1, unit: 'h' },
  { key: 'postHours', label: '清洗 / 固化 / 拆支撑', default: '0.5', min: 0, step: 0.1, unit: 'h' },
  { key: 'power', label: '打印机功率', default: '60', min: 0, step: 10, unit: 'W' },
  { key: 'kwh', label: '电费单价', default: '0.6', min: 0, step: 0.05, unit: '¥/度' },
  { key: 'extra', label: '额外费用 / 失败缓冲', default: '2', min: 0, step: 1, unit: '¥' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: '小微缩模型 30ml', patch: { modelMl: '30', printHours: '3', postHours: '0.5' } },
  { label: '批量 250ml / 8h', patch: { modelMl: '250', printHours: '8', postHours: '1.2' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const resin = num('resinPrice') / Math.max(1, num('bottleMl')) * num('modelMl');
  const consumables = num('ipa') + num('fep') + num('gloves');
  const wear = num('machinePrice') / Math.max(1, num('machineLife')) * num('printHours');
  const labor = num('hourly') * (num('setupHours') + num('postHours'));
  const power = num('power') / 1000 * num('printHours') * num('kwh');
  const extra = num('extra');
  const total = resin + consumables + wear + labor + power + extra;
  return {
    headline: { label: '单件总生产成本', value: '¥' + total.toFixed(2), sub: '尚未计入利润率与平台抽成' },
    rows: [
      { label: '树脂材料', value: '¥' + resin.toFixed(2) },
      { label: 'IPA / 离型膜 / 手套', value: '¥' + consumables.toFixed(2) },
      { label: '机器与 LCD 折旧', value: '¥' + wear.toFixed(2) },
      { label: '人工（切片 + 后处理）', value: '¥' + labor.toFixed(2) },
      { label: '电力', value: '¥' + power.toFixed(2) },
      { label: '额外费用 / 失败缓冲', value: '¥' + extra.toFixed(2) },
      { label: '总成本', value: '¥' + total.toFixed(2), strong: true },
      { label: '按 2 倍成本参考报价', value: '¥' + (total * 2).toFixed(2) },
    ],
    note: '树脂后处理涉及清洗与紫外线固化，请做好通风与个人防护；建议为失败率额外留出 5% 到 10% 缓冲。',
  };
}

export default function ResinCostCalculator() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"总成本 = 树脂 + 消耗品 + 机器折旧 + 人工 + 电费 + 额外费用；机器折旧 = 机器价格 ÷ 寿命小时 × 打印时长。"}
      source={"3DPrintMetric 树脂成本计算器内联公式"}
    />
  );
}
