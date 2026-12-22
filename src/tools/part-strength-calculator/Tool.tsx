import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'width', label: '截面宽度 (X)', default: '20', min: 0.1, step: 1, unit: 'mm' },
  { key: 'depth', label: '截面深度 (Y)', default: '10', min: 0.1, step: 1, unit: 'mm' },
  { key: 'wall', label: '壁厚', default: '1.2', min: 0, step: 0.4, unit: 'mm', hint: '例如 3 层墙 × 0.4mm 喷嘴 = 1.2mm' },
  { key: 'infill', label: '填充率', default: '20', min: 0, max: 100, step: 5, unit: '%' },
  { key: 'uts', label: '材料拉伸强度', default: '35', min: 1, step: 5, unit: 'MPa', hint: '1 MPa = 1 N/mm²' },
  { key: 'direction', label: '承载方向', default: '1', type: 'select', options: [{ value: '1', label: 'X/Y 平面（沿层拉伸，较强）' }, { value: '0.5', label: 'Z 轴（分离层间，弱约 50%）' }] }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: 'PLA 20×10 / 3墙 / 20%', patch: { width: '20', depth: '10', wall: '1.2', infill: '20', uts: '35', direction: '1' } },
  { label: 'PETG 同规格', patch: { width: '20', depth: '10', wall: '1.2', infill: '20', uts: '45', direction: '1' } },
  { label: 'Z 轴受力折减', patch: { width: '20', depth: '10', wall: '1.2', infill: '20', uts: '35', direction: '0.5' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const w = num('width');
  const d = num('depth');
  const wall = num('wall');
  const infill = num('infill') / 100;
  const uts = num('uts');
  const dir = num('direction', 1);
  if (w <= 0 || d <= 0) return { rows: [], error: '截面宽度与深度都必须大于 0。' };
  const totalArea = w * d;
  const innerW = Math.max(0, w - wall * 2);
  const innerD = Math.max(0, d - wall * 2);
  const coreArea = innerW * innerD;
  const perimeterArea = totalArea - coreArea;
  const effArea = perimeterArea + coreArea * infill;
  const breakN = effArea * uts * dir;
  const breakKg = breakN / 9.81;
  return {
    headline: { label: '估算拉伸断裂载荷', value: breakKg.toFixed(1) + ' kg', sub: '≈ ' + Math.round(breakN).toLocaleString() + ' N 拉力' },
    rows: [
      { label: '有效实体截面积', value: effArea.toFixed(1) + ' mm²', strong: true },
      { label: '其中周边实心壁面积', value: perimeterArea.toFixed(1) + ' mm²' },
      { label: '其中填充折算面积', value: (coreArea * infill).toFixed(1) + ' mm²' },
      { label: '理论断裂载荷', value: breakKg.toFixed(1) + ' kg（' + Math.round(breakN) + ' N）', strong: true },
      { label: '安全工作载荷（安全系数 2）', value: (breakKg / 2).toFixed(1) + ' kg' },
      { label: '承载方向系数', value: dir === 1 ? 'XY 面内（100%）' : 'Z 轴层间（50%）' },
    ],
    note: '仅为纯拉伸理论近似，未计弯曲、冲击、蠕变与应力集中。请勿用于攀岩、吊装、车辆悬挂等安全关键场景。',
  };
}

export default function PartStrengthCalculator() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"有效截面积 = 外轮廓面积 − 内部空心面积 × (1 − 填充率)；断裂载荷 = 有效截面积 × 材料抗拉强度 × 方向系数，再除以 9.81 换算为公斤力。"}
      source={"3DPrintMetric 零件强度与承载力计算器内联公式"}
    />
  );
}
