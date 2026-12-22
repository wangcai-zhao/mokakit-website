import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'volume', label: '模型体积', default: '50', min: 0, step: 5, unit: 'cm³', hint: '1 cm³ = 1 ml，可从切片软件读取' },
  { key: 'resinPrice', label: 'SLA 树脂单瓶价格', default: '150', min: 0, step: 10, unit: '¥' },
  { key: 'resinLiters', label: '单瓶容量', default: '1', min: 0.01, step: 0.1, unit: 'L' },
  { key: 'fdmPrice', label: 'FDM 耗材单卷价格', default: '90', min: 0, step: 5, unit: '¥' },
  { key: 'fdmKg', label: '单卷净重', default: '1', min: 0.01, step: 0.1, unit: 'kg' },
  { key: 'density', label: 'FDM 材料密度', default: '1.24', min: 0.1, step: 0.01, unit: 'g/cm³', hint: 'PLA 1.24 / PETG 1.27 / ABS 1.04' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: '50cm³ · PLA vs 标准树脂', patch: { volume: '50', resinPrice: '150', resinLiters: '1', fdmPrice: '90', fdmKg: '1', density: '1.24' } },
  { label: '实心小微缩 10cm³', patch: { volume: '10', resinPrice: '150', resinLiters: '1', fdmPrice: '90', fdmKg: '1', density: '1.24' } },
  { label: '大件 500cm³', patch: { volume: '500', resinPrice: '150', resinLiters: '1', fdmPrice: '90', fdmKg: '1', density: '1.24' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const vol = num('volume');
  const resPerCm3 = num('resinPrice') / (Math.max(0.001, num('resinLiters')) * 1000);
  const fdmPerGram = num('fdmPrice') / (Math.max(0.001, num('fdmKg')) * 1000);
  const fdmPerCm3 = fdmPerGram * num('density');
  const resCost = vol * resPerCm3;
  const fdmCost = vol * fdmPerCm3;
  const diff = Math.abs(resCost - fdmCost);
  const winner = resCost < fdmCost ? 'SLA 树脂材料更便宜' : fdmCost < resCost ? 'FDM 耗材材料更便宜' : '两种工艺材料成本持平';
  return {
    headline: { label: winner, value: '节省 ¥' + diff.toFixed(2), sub: '按 ' + vol.toFixed(0) + ' cm³ 纯材料成本对比' },
    rows: [
      { label: 'SLA 树脂成本', value: '¥' + resCost.toFixed(2), strong: resCost < fdmCost },
      { label: 'SLA 每立方厘米单价', value: '¥' + resPerCm3.toFixed(4) + '/cm³' },
      { label: 'FDM 耗材成本', value: '¥' + fdmCost.toFixed(2), strong: fdmCost < resCost },
      { label: 'FDM 每立方厘米单价', value: '¥' + fdmPerCm3.toFixed(4) + '/cm³' },
      { label: 'FDM 所需耗材重量', value: (vol * num('density')).toFixed(1) + ' g' },
      { label: '差价比例', value: Math.max(resCost, fdmCost) > 0 ? (diff / Math.max(resCost, fdmCost) * 100).toFixed(1) + '%' : '—' },
    ],
    note: '仅比较原材料。实际选择还要考虑细节精度、后处理人工、设备折旧与支撑损耗。',
  };
}

export default function ResinVsFdm() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"SLA 单价 = 瓶价 ÷ 瓶容量毫升数；FDM 单价 = 每克价格 × 材料密度。两者乘模型体积即为纯材料成本。"}
      source={"3DPrintMetric 树脂 vs FDM 成本对比计算器"}
    />
  );
}
