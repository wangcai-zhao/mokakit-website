import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'angle', label: '步进电机步距角', default: '1.8', type: 'select', options: [{ value: '1.8', label: '1.8°（200 步/圈，最常见）' }, { value: '0.9', label: '0.9°（400 步/圈，高精度）' }] },
  { key: 'lead', label: '丝杠导程（每圈位移）', default: '8', type: 'select', options: [{ value: '8', label: '8 mm（T8x8，Ender 3 / Prusa）' }, { value: '4', label: '4 mm（T8x4）' }, { value: '2', label: '2 mm（T8x2，高扭矩）' }, { value: '1.25', label: '1.25 mm（M8 标准螺纹）' }, { value: '1', label: '1 mm（M8 细牙）' }] }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: 'Ender 3 / T8x8', patch: { angle: '1.8', lead: '8' } },
  { label: '0.9° 电机 / T8x8', patch: { angle: '0.9', lead: '8' } },
  { label: 'T8x2 高扭矩', patch: { angle: '1.8', lead: '2' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const angle = num('angle');
  const lead = num('lead');
  if (angle <= 0 || lead <= 0) return { rows: [], error: '步距角与丝杠导程都必须大于 0。' };
  const perRev = 360 / angle;
  const magic = lead / perRev;
  let best = 0;
  let bestDiff = Infinity;
  for (let i = 1; i <= 8; i++) {
    const diff = Math.abs(magic * i - 0.2);
    if (diff < bestDiff) { bestDiff = diff; best = i - 1; }
  }
  const heights: { label: string; value: string; strong: boolean }[] = [];
  for (let i = 1; i <= 8; i++) {
    heights.push({
      label: (i + 1) + ' 个全步' + (i - 1 === best ? '（最接近 0.20mm 标准层高）' : ''),
      value: (magic * i).toFixed(2) + ' mm',
      strong: i - 1 === best,
    });
  }
  return {
    headline: { label: '基础魔法数字（1 个全步）', value: magic.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + ' mm', sub: '每圈 ' + perRev + ' 全步，导程 ' + lead + ' mm' },
    rows: [
      ...heights,
    ],
    note: '把列表中任意一档填进切片软件的层高设置，Z 轴每次抬升都落在整步位置，有助于消除周期性 Z 轴纹路。',
  };
}

export default function ZAxisMagicNumber() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"魔法数字 = 丝杠导程 ÷ 每圈全步数。1.8° 电机每圈 200 步、T8x8 导程 8 毫米，基础魔法数字为 0.04 毫米。"}
      source={"3DPrintMetric Z 轴魔法数字计算器"}
    />
  );
}
