import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'shape', label: '浇注形状', default: 'rectangle', type: 'select', options: [{ value: 'rectangle', label: '矩形 / 正方形' }, { value: 'circle', label: '圆形' }, { value: 'custom', label: '自定义表面积' }] },
  { key: 'units', label: '输入单位', default: 'cm', type: 'select', options: [{ value: 'cm', label: '厘米（cm）' }, { value: 'in', label: '英寸（in）' }] },
  { key: 'length', label: '长度', default: '30', min: 0, step: 1, unit: 'cm' },
  { key: 'width', label: '宽度', default: '20', min: 0, step: 1, unit: 'cm' },
  { key: 'diameter', label: '直径（圆形）', default: '20', min: 0, step: 1, unit: 'cm' },
  { key: 'area', label: '总表面积（自定义）', default: '600', min: 0, step: 10, unit: 'cm²' },
  { key: 'depth', label: '浇注深度 / 涂层厚度', default: '0.5', min: 0, step: 0.1, unit: 'cm' },
  { key: 'ratio', label: 'A:B 混合比例', default: '1:1', type: 'select', options: [{ value: '1:1', label: '1:1（薄涂层 / 桌面）' }, { value: '2:1', label: '2:1（深浇注 / 铸造）' }, { value: '3:1', label: '3:1（慢固化配方）' }] },
  { key: 'outUnit', label: '输出单位', default: 'ml', type: 'select', options: [{ value: 'ml', label: '毫升（ml）' }, { value: 'oz', label: '液量盎司（fl oz）' }] }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: '30×20cm 薄涂 5mm', patch: { shape: 'rectangle', units: 'cm', length: '30', width: '20', depth: '0.5', ratio: '1:1' } },
  { label: '圆形杯垫 10cm / 1cm', patch: { shape: 'circle', units: 'cm', diameter: '10', depth: '1', ratio: '1:1' } },
  { label: '河流桌深浇 2:1', patch: { shape: 'rectangle', units: 'cm', length: '120', width: '60', depth: '3', ratio: '2:1' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const unit = v.units === 'in' ? 'in' : 'cm';
  const depth = num('depth');
  let area = 0;
  if (v.shape === 'rectangle') area = num('length') * num('width');
  else if (v.shape === 'circle') area = Math.PI * Math.pow(num('diameter') / 2, 2);
  else area = num('area');
  const volInput = area * depth;
  const ml = unit === 'in' ? volInput * 16.387064 : volInput;
  const total = v.outUnit === 'oz' ? ml * 0.033814 : ml;
  const suffix = v.outUnit === 'oz' ? ' fl oz' : ' ml';
  const [ra, rb] = v.ratio.split(':').map(Number);
  const sum = (ra || 1) + (rb || 1);
  const partA = total * ((ra || 1) / sum);
  const partB = total * ((rb || 1) / sum);
  return {
    headline: { label: '所需混合总量', value: total.toFixed(1) + suffix, sub: 'A 组分 ' + partA.toFixed(1) + suffix + ' ＋ B 组分 ' + partB.toFixed(1) + suffix },
    rows: [
      { label: '投影面积', value: area.toFixed(1) + ' ' + unit + '²' },
      { label: 'A 组分（树脂）', value: partA.toFixed(1) + suffix, strong: true },
      { label: 'B 组分（固化剂）', value: partB.toFixed(1) + suffix, strong: true },
      { label: '混合总量', value: total.toFixed(1) + suffix, strong: true },
      { label: '约合毫升', value: ml.toFixed(1) + ' ml' },
      { label: '建议预留损耗', value: (total * 1.1).toFixed(1) + suffix + '（含约 10% 杯壁挂料）' },
    ],
    note: '1:1 适合薄层涂覆，2:1 与 3:1 多用于深浇注以防放热失控；按重量混合前请核对树脂与固化剂密度。',
  };
}

export default function ArtResinCalculator() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"体积 = 投影面积 × 浇注深度；英寸立方按 16.387064 换算为毫升，再按 A:B 比例分配两组分。"}
      source={"3DPrintMetric 工艺树脂计算器内联公式"}
    />
  );
}
