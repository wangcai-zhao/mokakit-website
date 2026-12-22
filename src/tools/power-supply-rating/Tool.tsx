import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'bed', label: '热床瓦数（直流供电）', default: '220', min: 0, step: 10, unit: 'W', hint: 'AC 市电加热床填 0' },
  { key: 'hotend', label: '热端加热器瓦数', default: '40', min: 0, step: 5, unit: 'W', hint: '高流量热端常见 50–70W' },
  { key: 'motors', label: '步进电机数量', default: '4', min: 0, max: 12, step: 1, unit: '个' },
  { key: 'motorW', label: '单个步进电机功率', default: '15', min: 0, step: 1, unit: 'W' },
  { key: 'accessory', label: '主板 / 风扇 / 屏幕等配件', default: '15', min: 0, step: 5, unit: 'W' },
  { key: 'margin', label: '安全余量', default: '20', min: 0, max: 100, step: 5, unit: '%' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: 'Ender 3 经典配置', patch: { bed: '220', hotend: '40', motors: '4', motorW: '15', accessory: '15', margin: '20' } },
  { label: 'CoreXY 双热端', patch: { bed: '350', hotend: '80', motors: '6', motorW: '15', accessory: '25', margin: '20' } },
  { label: 'AC 加热床 + 小电源', patch: { bed: '0', hotend: '60', motors: '5', motorW: '15', accessory: '20', margin: '20' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const bed = num('bed');
  const hotend = num('hotend');
  const motors = num('motors') * num('motorW');
  const acc = num('accessory');
  const total = bed + hotend + motors + acc;
  const target = total * (1 + num('margin') / 100);
  const rec = Math.ceil(target / 10) * 10;
  return {
    headline: { label: '推荐 PSU 额定功率', value: rec + ' W', sub: '含 ' + num('margin') + '% 安全余量，向上取整到 10W' },
    rows: [
      { label: '热床负载', value: bed.toFixed(0) + ' W' },
      { label: '热端负载', value: hotend.toFixed(0) + ' W' },
      { label: '步进电机负载', value: motors.toFixed(0) + ' W' },
      { label: '主板 / 风扇 / 配件', value: acc.toFixed(0) + ' W' },
      { label: '理论最大耗电量', value: total.toFixed(0) + ' W' },
      { label: '推荐额定功率', value: rec + ' W', strong: true },
      { label: '12V 所需电流', value: (rec / 12).toFixed(1) + ' A' },
      { label: '24V 所需电流', value: (rec / 24).toFixed(1) + ' A', strong: true },
    ],
    note: '选购时优先选明纬等可靠品牌的 24V 电源，并确认额定输出电流不低于表中 24V 安培数。',
  };
}

export default function PowerSupplyRating() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"总负载 = 热床 + 热端 + 电机数量 × 单电机功率 + 配件；推荐功率 = 总负载 × (1 + 安全余量) 后向上取整到 10W。"}
      source={"3DPrintMetric 电源额定功率计算器内联公式"}
    />
  );
}
