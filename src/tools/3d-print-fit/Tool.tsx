import { useMemo, useState } from 'preact/hooks';

type FitKey = 'press' | 'snug' | 'slip' | 'run' | 'pip' | 'brg';
type MatKey = 'pla' | 'petg' | 'abs' | 'tpu' | 'nylon';
type Mode = 'hole' | 'shaft';
type Orient = 'v' | 'h';

interface FitDef {
  key: FitKey;
  label: string;
  desc: string;
  base: number;
  pip?: boolean;
  brg?: boolean;
}

/** 六种配合的基准间隙，与原页面一致 */
const FITS: FitDef[] = [
  { key: 'press', label: '压入', desc: '需要用力，装好不动', base: 0.05 },
  { key: 'snug', label: '紧配 / 手推', desc: '手推装入，不晃动', base: 0.15 },
  { key: 'slip', label: '滑动', desc: '轻松滑入', base: 0.30 },
  { key: 'run', label: '转动', desc: '在轴上自由旋转', base: 0.45 },
  { key: 'pip', label: '一体打印', desc: '两件一起打出来', base: 0.70, pip: true },
  { key: 'brg', label: '打印轴承', desc: '滚珠或滚柱轨道', base: 0.50, pip: true, brg: true },
];

const MATS: Record<MatKey, { label: string; factor: number; shrink: number }> = {
  pla: { label: 'PLA', factor: 1, shrink: 0 },
  petg: { label: 'PETG', factor: 1.15, shrink: 0 },
  abs: { label: 'ABS / ASA', factor: 1.1, shrink: 0.005 },
  tpu: { label: 'TPU', factor: 1.35, shrink: 0 },
  nylon: { label: '尼龙 / PA', factor: 1.2, shrink: 0.006 },
};

const NOZZLES = ['0.2', '0.4', '0.6', '0.8'];
const LAYERS = ['0.08', '0.12', '0.16', '0.2', '0.28'];

interface Values {
  fit: FitKey;
  mode: Mode;
  d: string;
  orient: Orient;
  noz: string;
  layer: string;
  mat: MatKey;
  cal: string;
}

const DEFAULTS: Values = {
  fit: 'slip',
  mode: 'hole',
  d: '8',
  orient: 'v',
  noz: '0.4',
  layer: '0.2',
  mat: 'pla',
  cal: '0',
};

type NumKey = 'd' | 'cal';

interface Result {
  out: number;
  clearance: number;
  smallHole: number;
  sag: number;
  shrink: number;
  cal: number;
  tips: string[];
}

const fmt = (n: number): string => (Math.round(n * 100) / 100).toFixed(2);

function validate(raw: string, min: number, max: number): string | null {
  const s = raw.trim();
  if (s === '') return '请输入数值';
  const n = Number(s);
  if (!Number.isFinite(n)) return '请输入有效数字';
  if (n < min) return `不能小于 ${min}`;
  if (n > max) return `不能大于 ${max}`;
  return null;
}

function compute(v: Values): { errors: Partial<Record<NumKey, string>>; result: Result | null } {
  const errors: Partial<Record<NumKey, string>> = {};
  const dErr = validate(v.d, 0.5, 500);
  const calErr = validate(v.cal, -2, 2);
  if (dErr) errors.d = dErr;
  if (calErr) errors.cal = calErr;
  if (dErr || calErr) return { errors, result: null };

  const d = Number(v.d);
  const noz = Number(v.noz);
  const layer = Number(v.layer);
  const cal = Number(v.cal);
  const F = FITS.find((x) => x.key === v.fit)!;
  const m = MATS[v.mat];

  // 总直径间隙：基准 × 喷嘴系数 × 材料系数，一体打印按层高追加
  let clearance = F.base * Math.sqrt(noz / 0.4) * m.factor;
  if (F.pip) clearance += Math.max(0, layer - 0.12) * 0.8;

  const smallHole = d < 12 ? (0.1 * (12 - d)) / 10 : 0;
  const sag = v.orient === 'h' ? 0.06 + layer * 0.25 : 0;
  const shrink = m.shrink * d;
  const comp = smallHole + sag + shrink + cal;
  const out = v.mode === 'hole' ? d + clearance + comp : d - clearance - comp;

  const tips: string[] = [];
  if (comp > 0.005) {
    const parts = [
      smallHole > 0 ? '小孔收缩' : '',
      sag > 0 ? '水平孔下垂' : '',
      shrink > 0 ? '材料收缩' : '',
      cal !== 0 ? '机器偏移' : '',
    ].filter(Boolean);
    tips.push(`已计入 ${fmt(comp)} 毫米补偿（${parts.join('、')}）。`);
  }
  if (v.orient === 'h') tips.push('水平孔建议画成带 45 度尖顶的水滴形，避免顶部下垂后变成椭圆。');
  if (v.fit === 'press') tips.push('压入配合：入口加 0.5 毫米 × 45 度倒角，孔周围至少三圈壁厚。');
  if (v.fit === 'run') tips.push('转动配合：加一滴 PTFE 或硅脂，比单纯放大间隙更有效。');
  if (F.pip && !F.brg) tips.push('一体打印：趁打印件还温热时立刻活动几下，避免粘死。');
  if (F.brg) tips.push('打印轴承：滚珠要有不小于丸径 0.65 倍的平脚，首层侧向间隙保持在 0.3 到 0.45 毫米。');
  if (layer > 0.2 && F.pip) tips.push('活动部位建议用高度区间修改器把层高降到 0.12 到 0.16 毫米，间隙更干净。');
  if (out <= 0) tips.push('这个尺寸配这种配合太小了，请换更大的零件或更松的配合。');

  return {
    errors,
    result: { out, clearance, smallHole, sag, shrink, cal, tips },
  };
}

export default function Print3dFit() {
  const [values, setValues] = useState<Values>(DEFAULTS);
  const { errors, result } = useMemo(() => compute(values), [values]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const R = 62;
  const gap = result ? Math.min(18, Math.max(2, (result.clearance / 2) * 40)) : 4;
  const shaftR = R - gap;

  return (
    <div class="space-y-5">
      <div class="rounded-xl bg-base-200 p-3 sm:p-4">
        <div class="mb-3 text-sm font-medium">1. 希望零件怎么配合？</div>
        <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {FITS.map((f) => (
            <button
              type="button"
              aria-pressed={values.fit === f.key}
              class={`btn btn-sm h-auto flex-col items-start justify-start gap-0.5 whitespace-normal py-2 text-left ${
                values.fit === f.key ? 'btn-primary' : 'btn-outline'
              }`}
              onClick={() => set('fit', f.key)}
            >
              <b>{f.label}</b>
              <span class="text-xs font-normal opacity-70">{f.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <div class="rounded-xl bg-base-200 p-3 sm:p-4">
          <div class="mb-3 text-sm font-medium">2. 尺寸与方向</div>
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block">
              <span class="text-sm font-medium">求解目标</span>
              <select
                class="select select-bordered select-sm mt-1.5 w-full"
                value={values.mode}
                onChange={(e) => set('mode', (e.target as HTMLSelectElement).value as Mode)}
              >
                <option value="hole">求孔径（已知轴）</option>
                <option value="shaft">求轴径（已知孔）</option>
              </select>
            </label>
            <label class="block">
              <span class="text-sm font-medium">
                {values.mode === 'hole' ? '轴 / 销直径（毫米）' : '孔径（毫米）'}
              </span>
              <input
                type="number"
                inputMode="decimal"
                min="0.5"
                max="500"
                step="0.01"
                aria-invalid={Boolean(errors.d)}
                class={`input input-bordered input-sm mt-1.5 w-full font-mono ${errors.d ? 'input-error' : ''}`}
                value={values.d}
                onInput={(e) => set('d', (e.target as HTMLInputElement).value)}
              />
              {errors.d && <span class="mt-1 block text-xs text-error">{errors.d}</span>}
            </label>
            <label class="block sm:col-span-2">
              <span class="text-sm font-medium">孔的方向</span>
              <select
                class="select select-bordered select-sm mt-1.5 w-full"
                value={values.orient}
                onChange={(e) => set('orient', (e.target as HTMLSelectElement).value as Orient)}
              >
                <option value="v">垂直（轴线朝上）</option>
                <option value="h">水平（轴线平行于热床）</option>
              </select>
            </label>
          </div>
        </div>

        <div class="rounded-xl bg-base-200 p-3 sm:p-4">
          <div class="mb-3 text-sm font-medium">3. 打印机与材料</div>
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block">
              <span class="text-sm font-medium">喷嘴直径（毫米）</span>
              <select
                class="select select-bordered select-sm mt-1.5 w-full"
                value={values.noz}
                onChange={(e) => set('noz', (e.target as HTMLSelectElement).value)}
              >
                {NOZZLES.map((n) => <option value={n} key={n}>{n}</option>)}
              </select>
            </label>
            <label class="block">
              <span class="text-sm font-medium">层高（毫米）</span>
              <select
                class="select select-bordered select-sm mt-1.5 w-full"
                value={values.layer}
                onChange={(e) => set('layer', (e.target as HTMLSelectElement).value)}
              >
                {LAYERS.map((n) => <option value={n} key={n}>{n}</option>)}
              </select>
            </label>
            <label class="block">
              <span class="text-sm font-medium">材料</span>
              <select
                class="select select-bordered select-sm mt-1.5 w-full"
                value={values.mat}
                onChange={(e) => set('mat', (e.target as HTMLSelectElement).value as MatKey)}
              >
                {(Object.keys(MATS) as MatKey[]).map((k) => (
                  <option value={k} key={k}>{MATS[k].label}</option>
                ))}
              </select>
            </label>
            <label class="block">
              <span class="text-sm font-medium">机器偏移（毫米）</span>
              <input
                type="number"
                inputMode="decimal"
                min="-2"
                max="2"
                step="0.01"
                aria-invalid={Boolean(errors.cal)}
                class={`input input-bordered input-sm mt-1.5 w-full font-mono ${errors.cal ? 'input-error' : ''}`}
                value={values.cal}
                onInput={(e) => set('cal', (e.target as HTMLInputElement).value)}
              />
              {errors.cal && <span class="mt-1 block text-xs text-error">{errors.cal}</span>}
            </label>
          </div>
          <p class="mt-3 text-xs opacity-60">
            偏移：若测试件孔径比建模尺寸小 0.1 毫米，就填 0.1；没测过就保持 0。
          </p>
        </div>
      </div>

      {result ? (
        <div class="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4">
          <div class="grid gap-4 lg:grid-cols-2">
            <div>
              <div class="text-xs uppercase tracking-wide opacity-60">
                {values.mode === 'hole' ? '孔应该建模为' : '轴应该建模为'}
              </div>
              <div class="mt-1 font-mono text-4xl font-bold text-primary">{fmt(result.out)} mm</div>
              <div class="mt-1 text-sm opacity-60">
                {values.mode === 'hole'
                  ? `对应 ${fmt(Number(values.d))} 毫米的轴 · ${FITS.find((f) => f.key === values.fit)!.label}配合 · ${MATS[values.mat].label}`
                  : `对应 ${fmt(Number(values.d))} 毫米的孔 · ${FITS.find((f) => f.key === values.fit)!.label}配合 · ${MATS[values.mat].label}`}
              </div>
              <div class="mt-4 grid grid-cols-3 gap-2">
                <div class="rounded-lg bg-base-200 p-2 text-center">
                  <span class="block text-xs opacity-60">单侧间隙</span>
                  <b class="block font-mono text-base">{fmt(result.clearance / 2)}</b>
                </div>
                <div class="rounded-lg bg-base-200 p-2 text-center">
                  <span class="block text-xs opacity-60">总间隙</span>
                  <b class="block font-mono text-base">{fmt(result.clearance)}</b>
                </div>
                <div class="rounded-lg bg-base-200 p-2 text-center">
                  <span class="block text-xs opacity-60">补偿合计</span>
                  <b class="block font-mono text-base">
                    {fmt(result.smallHole + result.sag + result.shrink + result.cal)}
                  </b>
                </div>
              </div>
              <p class="mt-3 text-xs opacity-60">
                补偿明细：小孔收缩 {fmt(result.smallHole)} + 水平孔下垂 {fmt(result.sag)} + 材料收缩{' '}
                {fmt(result.shrink)} + 机器偏移 {fmt(result.cal)} 毫米。
              </p>
            </div>
            <svg
              viewBox="0 0 320 170"
              role="img"
              aria-label="孔轴配合剖面示意，间隙已放大绘制"
              class="mx-auto w-full max-w-sm"
            >
              <rect
                x={22} y={9} width={176} height={152} rx={8}
                style={{ fill: 'var(--color-base-200)', stroke: 'var(--color-primary)', strokeWidth: 1.2 }}
              />
              <circle
                cx={110} cy={85} r={R}
                style={{ fill: 'var(--color-base-100)', stroke: 'var(--color-primary)', strokeWidth: 1.6 }}
              />
              <circle
                cx={110} cy={85} r={shaftR}
                style={{ fill: 'var(--color-base-300)', stroke: 'var(--color-warning)', strokeWidth: 1.8 }}
              />
              <line
                x1={110 + shaftR} y1={85} x2={110 + R} y2={85}
                style={{ stroke: 'var(--color-success)', strokeWidth: 2 }}
              />
              <text
                x={110} y={90} textAnchor="middle" fontSize="12"
                style={{ fill: 'var(--color-warning)' }}
              >
                {values.mode === 'hole' ? 'SHAFT' : 'HOLE'} Ø{fmt(Number(values.d))}
              </text>
              <text x={250} y={72} textAnchor="middle" fontSize="15" style={{ fill: 'var(--color-success)' }}>
                单侧间隙 {fmt(result.clearance / 2)} mm
              </text>
              <text x={250} y={96} textAnchor="middle" fontSize="12" style={{ fill: 'var(--color-base-content)', opacity: 0.6 }}>
                （示意，间隙已放大）
              </text>
            </svg>
          </div>

          <ul class="mt-3 list-inside list-disc space-y-1 text-sm opacity-80">
            {result.tips.map((tip, i) => (
              <li class={tip.startsWith('这个尺寸') ? 'text-error' : ''} key={i}>{tip}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div class="rounded-xl border border-error/30 bg-error/10 p-4 text-sm text-error">
          请修正上方标红的输入项后再查看结果。直径需在 0.5 到 500 毫米之间，机器偏移需在 -2 到 2 毫米之间。
        </div>
      )}

      <p class="text-xs leading-relaxed opacity-55">
        结果是常见 FDM 打印机的经验起点，不是精度承诺。每台机器的挤出校准、温度、冷却和材料批次都不同，建议先打样再用「机器偏移」微调。全部计算在浏览器本地完成，不上传数据。
      </p>
    </div>
  );
}
