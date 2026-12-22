import ThreeDpCalcShell, { type CalcField, type CalcResult } from '@/tools/_shared/ThreeDpCalcShell';

const FIELDS: CalcField[] = [
  { key: 'mode', label: '计算模式', default: 'belt', type: 'select', options: [{ value: 'belt', label: '皮带传动（X/Y 轴）' }, { value: 'screw', label: '丝杠传动（Z 轴）' }, { value: 'physical', label: '物理校准（卡尺实测）' }] },
  { key: 'angle', label: '电机步距角', default: '1.8', type: 'select', options: [{ value: '1.8', label: '1.8°（200 步/圈）' }, { value: '0.9', label: '0.9°（400 步/圈）' }] },
  { key: 'micro', label: '驱动器细分', default: '16', type: 'select', options: [{ value: '1', label: '1（整步）' }, { value: '2', label: '1/2' }, { value: '4', label: '1/4' }, { value: '8', label: '1/8' }, { value: '16', label: '1/16（常见默认）' }, { value: '32', label: '1/32' }, { value: '64', label: '1/64' }, { value: '128', label: '1/128' }, { value: '256', label: '1/256' }] },
  { key: 'pitch', label: '皮带节距', default: '2', min: 0.1, step: 0.1, unit: 'mm', hint: 'GT2 = 2mm' },
  { key: 'teeth', label: '带轮齿数', default: '20', min: 1, step: 1, unit: '齿', hint: '常见 16 或 20 齿' },
  { key: 'screwLead', label: '丝杠总导程', default: '8', min: 0.1, step: 0.1, unit: 'mm/圈', hint: 'TR8x8 = 8，TR8x4 = 4，M8 螺纹 = 1.25' },
  { key: 'curSteps', label: '当前 steps/mm（M92）', default: '80', min: 0.01, step: 0.1, unit: '步/mm' },
  { key: 'commanded', label: '指令移动距离', default: '100', min: 1, step: 10, unit: 'mm' },
  { key: 'measured', label: '卡尺实测距离', default: '98.5', min: 0.01, step: 0.1, unit: 'mm' }
];

const PRESETS: { label: string; patch: Record<string, string> }[] = [
  { label: 'GT2 20齿 / 1/16 细分', patch: { mode: 'belt', angle: '1.8', micro: '16', pitch: '2', teeth: '20' } },
  { label: 'TR8x8 / 1/16 Z轴', patch: { mode: 'screw', angle: '1.8', micro: '16', screwLead: '8' } },
  { label: '实测 100→98.5mm', patch: { mode: 'physical', curSteps: '80', commanded: '100', measured: '98.5' } }
];

function compute(v: Record<string, string>): CalcResult {
  const num = (k: string, d = 0): number => {
    const n = Number(v[k]);
    return Number.isFinite(n) ? n : d;
  };
  const angle = num('angle');
  if (angle <= 0) return { rows: [], error: '步距角必须大于 0。' };
  const stepsPerRev = 360 / angle;
  const micro = num('micro');
  let steps = 0;
  let axis = 'X';
  let formula = '';
  if (v.mode === 'belt') {
    const travel = num('pitch') * num('teeth');
    steps = stepsPerRev * micro / travel;
    axis = 'X';
    formula = '(' + stepsPerRev + ' × ' + micro + ') ÷ (' + num('pitch') + ' × ' + num('teeth') + ')';
  } else if (v.mode === 'screw') {
    const lead = num('screwLead');
    steps = stepsPerRev * micro / lead;
    axis = 'Z';
    formula = '(' + stepsPerRev + ' × ' + micro + ') ÷ ' + lead;
  } else {
    const meas = num('measured');
    steps = meas > 0 ? num('commanded') / meas * num('curSteps') : 0;
    axis = 'X';
    formula = '(' + num('commanded') + ' ÷ ' + meas + ') × ' + num('curSteps');
  }
  if (!(steps > 0)) return { rows: [], error: '请检查输入参数，导程、齿数与实测距离都必须大于 0。' };
  const shown = Number.isInteger(steps) ? String(steps) : steps.toFixed(2);
  return {
    headline: { label: '每毫米步数 (steps/mm)', value: shown, sub: 'M92 ' + axis + shown + '  ·  M500 保存到 EEPROM' },
    rows: [
      { label: '计算模式', value: v.mode === 'belt' ? '皮带传动理论值' : v.mode === 'screw' ? '丝杠传动理论值' : '卡尺实测校准值' },
      { label: '电机每圈微步数', value: (stepsPerRev * micro).toFixed(0) + ' 步/圈' },
      { label: '计算式', value: formula },
      { label: '每毫米步数', value: shown, strong: true },
      { label: 'G 代码命令', value: 'M92 ' + axis + shown + ' ; M500' },
    ],
    copyText: 'M92 ' + axis + shown + '\nM500',
    copyLabel: '复制 G 代码命令',
    note: '理论计算适合设定初始值；实际装配误差请用卡尺实测模式或 XYZ 轴校准工具精调。',
  };
}

export default function StepperMotorCalculator() {
  return (
    <ThreeDpCalcShell
      fields={FIELDS}
      presets={PRESETS}
      compute={compute}
      footer={"皮带每毫米步数 = 每圈微步数 ÷ (皮带节距 × 带轮齿数)；丝杠每毫米步数 = 每圈微步数 ÷ 总导程；物理校准 = 指令距离 ÷ 实测距离 × 当前步数。"}
      source={"3DPrintMetric 步进电机计算器内联公式"}
    />
  );
}
