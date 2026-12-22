import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'original', label: '原始设计比例', default: '28', min: 1, step: 1, unit: 'mm' },
  { key: 'desired', label: '目标打印比例', default: '32', min: 1, step: 1, unit: 'mm' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: '28 → 32mm（英雄比例）', patch: { original: '28', desired: '32' } },
  { label: '32 → 28mm（标准比例）', patch: { original: '32', desired: '28' } },
  { label: '28 → 54mm（收藏家）', patch: { original: '28', desired: '54' } },
  { label: '28 → 75mm（展示件）', patch: { original: '28', desired: '75' } },
  { label: '28 → 150mm（雕像）', patch: { original: '28', desired: '150' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const orig = num('original');
  const dest = num('desired');
  if (orig <= 0 || dest <= 0) return { rows: [], error: '原始比例与目标比例都必须大于 0。' };
  const pct = dest / orig * 100;
  const change = pct - 100;
  return {
    headline: { label: '切片软件缩放百分比', value: pct.toFixed(2) + '%', sub: '填进 Cura / Chitubox / Lychee / Bambu Studio' },
    rows: [
      { label: '推荐缩放比例', value: pct.toFixed(2) + '%', strong: true },
      { label: '相对原尺寸变化', value: (change >= 0 ? '放大 +' : '缩小 ') + change.toFixed(2) + '%' },
      { label: '缩放系数', value: (dest / orig).toFixed(4) + ' 倍' },
      { label: '若原始模型高 100mm，缩放后高度', value: (100 * dest / orig).toFixed(1) + ' mm' },
    ],
    note: '缩放后体积按缩放系数的三次方变化，耗材与打印时间也会随之大幅增减。',
  };
}

export default function MiniatureRescaler() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"缩放百分比 = 目标比例 ÷ 原始比例 × 100。例如 28mm 转 32mm，32 ÷ 28 × 100 ≈ 114.29%。"}
      source={"3DPrintMetric 微缩模型缩放计算器"}
    />
  );
}
