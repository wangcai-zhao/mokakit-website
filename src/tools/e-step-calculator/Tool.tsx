import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'method', label: '校准方法', default: 'direct', type: 'select', options: [{ value: 'direct', label: '直接测量法' }, { value: 'caliper', label: '卡尺标记法（120mm 技术）' }] },
  { key: 'current', label: '当前 E 步值', default: '93', min: 0.01, step: 0.1, unit: '步/mm', hint: '发送 M503 或在打印机菜单查看' },
  { key: 'target', label: '目标挤出长度', default: '100', min: 1, step: 10, unit: 'mm' },
  { key: 'directActual', label: '实际挤出长度（直接法）', default: '95', min: 0, step: 0.1, unit: 'mm' },
  { key: 'initialMark', label: '初始标记距离（卡尺法）', default: '120', min: 1, step: 5, unit: 'mm' },
  { key: 'remainingMark', label: '挤出后剩余距离（卡尺法）', default: '20', min: 0, step: 0.1, unit: 'mm' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: '挤出不足 95/100mm', patch: { method: 'direct', current: '93', target: '100', directActual: '95' } },
  { label: '卡尺法剩 18mm', patch: { method: 'caliper', current: '93', target: '100', initialMark: '120', remainingMark: '18' } },
  { label: 'BMG 双齿轮 415', patch: { method: 'direct', current: '415', target: '100', directActual: '100' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const cur = num('current');
  const target = num('target');
  const markInit = num('initialMark');
  const markRemain = num('remainingMark');
  const actual = v.method === 'direct' ? num('directActual') : Math.max(0, markInit - markRemain);
  if (cur <= 0 || target <= 0 || actual <= 0) return { rows: [], error: '当前 E 步、目标长度与实际挤出长度都必须大于 0。' };
  const next = target / actual * cur;
  const dev = (actual - target) / target * 100;
  const gcode = 'M92 E' + next.toFixed(2) + '\nM500';
  return {
    headline: { label: '推荐 E 步值', value: next.toFixed(2) + ' 步/mm', sub: '目标 ' + target.toFixed(1) + ' mm，实际 ' + actual.toFixed(1) + ' mm' },
    rows: [
      { label: '实际挤出长度', value: actual.toFixed(1) + ' mm' },
      { label: '流量偏差', value: (dev >= 0 ? '+' : '') + dev.toFixed(1) + '%（' + (dev > 0.1 ? '挤出过量' : dev < -0.1 ? '挤出不足' : '已校准') + '）' },
      { label: '新 E 步值', value: next.toFixed(2) + ' 步/mm', strong: true },
      { label: '相对原值调整', value: (next >= cur ? '+' : '') + (next - cur).toFixed(2) + ' 步/mm' },
    ],
    copyText: gcode,
    copyLabel: '复制 G 代码命令',
    note: '执行挤出前先预热喷嘴，避免触发固件冷挤出保护。挤出建议用慢速 G1 F100 E100，防止压力积聚。',
  };
}

export default function EStepCalculator() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"直接法：新 E 步 = 当前 E 步 × 目标长度 ÷ 实际长度。卡尺法：实际长度 = 初始标记距离 − 剩余距离。"}
      source={"3DPrintMetric E 步校准计算器内联公式"}
    />
  );
}
