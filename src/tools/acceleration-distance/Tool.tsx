import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'speed', label: '目标打印速度', default: '150', min: 0.1, step: 10, unit: 'mm/s' },
  { key: 'accel', label: '机器加速度', default: '3000', min: 0.1, step: 100, unit: 'mm/s²', hint: 'Marlin 用 M201 查看，Klipper 看 printer.cfg' },
  { key: 'start', label: '起步速度（Jerk / 方角速度）', default: '0', min: 0, step: 1, unit: 'mm/s', hint: '从静止算填 0；填 5–10 可近似转角起步' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: 'Ender 3 标准 500', patch: { speed: '100', accel: '500', start: '0' } },
  { label: 'Klipper / Prusa 3000', patch: { speed: '150', accel: '3000', start: '0' } },
  { label: 'CoreXY 高速 10000', patch: { speed: '300', accel: '10000', start: '10' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const spd = num('speed');
  const a = num('accel');
  const v0 = num('start');
  if (spd <= 0 || a <= 0) return { rows: [], error: '目标速度与加速度都必须大于 0。' };
  const effV = Math.max(spd, v0);
  const dist = (effV * effV - v0 * v0) / (2 * a);
  const time = (effV - v0) / a;
  const minLine = dist * 2;
  return {
    headline: { label: '加速到目标速度所需距离', value: dist.toFixed(1) + ' mm', sub: '耗时 ' + time.toFixed(3) + ' 秒' },
    rows: [
      { label: '加速距离', value: dist.toFixed(2) + ' mm', strong: true },
      { label: '加速时间', value: time.toFixed(3) + ' s' },
      { label: '加减速合计最短直线', value: minLine.toFixed(1) + ' mm', strong: true },
      { label: '实际可达最高速度（40mm 直线内）', value: Math.min(spd, Math.sqrt(v0 * v0 + 2 * a * 20)).toFixed(1) + ' mm/s' },
      { label: '实际可达最高速度（100mm 直线内）', value: Math.min(spd, Math.sqrt(v0 * v0 + 2 * a * 50)).toFixed(1) + ' mm/s' },
    ],
    note: '最短直线长度按先加速再对称减速估算；短于该长度的线段永远不会达到目标速度。',
  };
}

export default function AccelerationDistance() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"加速距离 = （目标速度² − 起步速度²）÷（2 × 加速度）；加减速完成所需的最短直线约为加速距离的两倍。"}
      source={"3DPrintMetric 加速度与速度距离计算器"}
    />
  );
}
