import { useMemo, useState } from 'preact/hooks';

const SPOOLS: { key: string; label: string; hint: string; grams: number | null }[] = [
  { key: 'plastic', label: '塑料轴 1kg', hint: '约 230 g', grams: 230 },
  { key: 'cardboard', label: '纸轴 1kg', hint: '约 150 g', grams: 150 },
  { key: 'refill', label: '无轴 / refill', hint: '0 g', grams: 0 },
  { key: 'small', label: '小卷 250 至 500g', hint: '约 110 g', grams: 110 },
  { key: 'big', label: '大卷 3kg', hint: '约 650 g', grams: 650 },
  { key: 'custom', label: '自己称过', hint: '手动填空轴重量', grams: null },
];

const MATERIALS: { label: string; density: number }[] = [
  { label: 'PLA', density: 1.24 },
  { label: 'PETG', density: 1.27 },
  { label: 'ABS', density: 1.04 },
  { label: 'ASA', density: 1.07 },
  { label: 'TPU', density: 1.21 },
  { label: '尼龙 / PA', density: 1.14 },
  { label: 'PC', density: 1.2 },
  { label: '碳纤维增强', density: 1.3 },
];

interface Values {
  w: string;
  dia: string;
  spool: string;
  empty: string;
  rho: string;
  need: string;
  margin: string;
}

const DEFAULTS: Values = {
  w: '610',
  dia: '1.75',
  spool: 'plastic',
  empty: '230',
  rho: '1.24',
  need: '',
  margin: '0.1',
};

type NumKey = 'w' | 'empty' | 'rho' | 'need';

interface Result {
  grams: number;
  metres: number;
  frac: number;
  verdict: { level: 'ok' | 'tight' | 'no' | 'error'; text: string };
}

function validate(raw: string, min: number, max: number, optional = false): string | null {
  const s = raw.trim();
  if (s === '') return optional ? null : '请输入数值';
  const n = Number(s);
  if (!Number.isFinite(n)) return '请输入有效数字';
  if (n < min) return `不能小于 ${min}`;
  if (n > max) return `不能大于 ${max}`;
  return null;
}

function compute(v: Values): { errors: Partial<Record<NumKey, string>>; result: Result | null } {
  const errors: Partial<Record<NumKey, string>> = {};
  const checks: [NumKey, string, number, number, boolean][] = [
    ['w', v.w, 0, 100000, false],
    ['empty', v.empty, 0, 100000, false],
    ['rho', v.rho, 0.5, 3, false],
    ['need', v.need, 0, 100000, true],
  ];
  for (const [key, raw, min, max, optional] of checks) {
    const err = validate(raw, min, max, optional);
    if (err) errors[key] = err;
  }
  if (Object.keys(errors).length > 0) return { errors, result: null };

  const w = Number(v.w);
  const empty = Number(v.empty);
  const rho = Number(v.rho);
  const d = Number(v.dia);
  const grams = Math.max(0, w - empty);
  const area = Math.PI * (d / 2) ** 2;
  const metres = (grams / rho / area); // g -> cm³ -> mm³ -> mm -> m，系数 1000 / 1000 抵消
  const frac = Math.min(1, grams / 1000);

  let verdict: Result['verdict'];
  if (w < empty) {
    verdict = { level: 'error', text: '秤上读数小于空轴重量。请检查线轴类型，或重新称一个空轴。' };
  } else if (v.need.trim() !== '') {
    const need = Number(v.need);
    const margin = Number(v.margin);
    const req = need * (1 + margin);
    if (need === 0) {
      verdict = { level: 'ok', text: '填入切片软件给出的用量后，可以判断是否够用。' };
    } else if (grams >= req) {
      verdict = { level: 'ok', text: `够用：本次打印后大约还剩 ${Math.round(grams - need)} 克。` };
    } else if (grams >= need) {
      verdict = {
        level: 'tight',
        text: `勉强够：还剩 ${Math.round(grams - need)} 克，低于你设定的 ${Math.round(margin * 100)}% 安全余量，长打印有风险。`,
      };
    } else {
      verdict = { level: 'no', text: `不够：还差 ${Math.round(need - grams)} 克。建议换轴或安排中途续料。` };
    }
  } else {
    verdict = { level: 'ok', text: '填入下一件的切片用量，可以提前判断是否够料。' };
  }

  return { errors, result: { grams, metres, frac, verdict } };
}

export default function Print3dSpool() {
  const [values, setValues] = useState<Values>(DEFAULTS);
  const { errors, result } = useMemo(() => compute(values), [values]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const pickSpool = (key: string) => {
    const s = SPOOLS.find((x) => x.key === key)!;
    setValues((prev) => ({
      ...prev,
      spool: key,
      empty: s.grams === null ? prev.empty : String(s.grams),
    }));
  };

  const matLabel = MATERIALS.find((m) => Math.abs(m.density - Number(values.rho)) < 0.001)?.label ?? '自定义';
  const spoolLabel = SPOOLS.find((s) => s.key === values.spool)?.label ?? '自定义';
  const circumference = 2 * Math.PI * 52;

  const field = (
    key: NumKey,
    label: string,
    opts: { step?: string; min?: string; max?: string; placeholder?: string }
  ) => (
    <label class="block">
      <span class="text-sm font-medium">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        step={opts.step ?? '1'}
        min={opts.min}
        max={opts.max}
        placeholder={opts.placeholder}
        aria-invalid={Boolean(errors[key])}
        class={`input input-bordered input-sm mt-1.5 w-full font-mono ${errors[key] ? 'input-error' : ''}`}
        value={values[key]}
        onInput={(e) => set(key, (e.target as HTMLInputElement).value)}
      />
      {errors[key] && <span class="mt-1 block text-xs text-error">{errors[key]}</span>}
    </label>
  );

  return (
    <div class="space-y-5">
      <div class="grid gap-4 lg:grid-cols-2">
        <div class="space-y-4 rounded-xl bg-base-200 p-3 sm:p-4">
          <div>
            <div class="mb-3 text-sm font-medium">1. 称整轴</div>
            <div class="grid gap-3 sm:grid-cols-2">
              {field('w', '线轴 + 线材（克）', { step: '1', min: '0' })}
              <label class="block">
                <span class="text-sm font-medium">线径（毫米）</span>
                <select
                  class="select select-bordered select-sm mt-1.5 w-full"
                  value={values.dia}
                  onChange={(e) => set('dia', (e.target as HTMLSelectElement).value)}
                >
                  <option value="1.75">1.75</option>
                  <option value="2.85">2.85</option>
                </select>
              </label>
            </div>
          </div>

          <div>
            <div class="mb-3 text-sm font-medium">2. 选空轴</div>
            <div class="flex flex-wrap gap-2">
              {SPOOLS.map((s) => (
                <button
                  type="button"
                  aria-pressed={values.spool === s.key}
                  class={`btn btn-xs ${values.spool === s.key ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => pickSpool(s.key)}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div class="mt-3">{field('empty', '空轴重量（克）', { step: '1', min: '0' })}</div>
            <p class="mt-2 text-xs opacity-60">品牌之间空轴重量差别不小，称一个同款空轴最准。</p>
          </div>

          <div>
            <div class="mb-3 text-sm font-medium">3. 选材料</div>
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block">
                <span class="text-sm font-medium">材料预设</span>
                <select
                  class="select select-bordered select-sm mt-1.5 w-full"
                  value={values.rho}
                  onChange={(e) => set('rho', (e.target as HTMLSelectElement).value)}
                >
                  {MATERIALS.map((m) => (
                    <option value={String(m.density)} key={m.label}>{m.label}</option>
                  ))}
                </select>
              </label>
              {field('rho', '密度（克/立方厘米）', { step: '0.01', min: '0.5', max: '3' })}
            </div>
          </div>

          <div>
            <div class="mb-3 text-sm font-medium">4. 下一件打印（可选）</div>
            <div class="grid gap-3 sm:grid-cols-2">
              {field('need', '切片软件给出的用量（克）', {
                step: '1', min: '0', placeholder: '如 85',
              })}
              <label class="block">
                <span class="text-sm font-medium">安全余量</span>
                <select
                  class="select select-bordered select-sm mt-1.5 w-full"
                  value={values.margin}
                  onChange={(e) => set('margin', (e.target as HTMLSelectElement).value)}
                >
                  <option value="0.05">5%</option>
                  <option value="0.1">10%</option>
                  <option value="0.2">20%</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        {result ? (
          <div class="h-fit rounded-xl border border-base-300 bg-base-100 p-4 lg:sticky lg:top-4" aria-live="polite">
            <div class="text-xs uppercase tracking-wide opacity-60">线材剩余</div>
            <div class="mt-1 font-mono text-4xl font-bold text-primary">{Math.round(result.grams)} g</div>
            <div class="mt-1 text-sm opacity-60">
              约 {Math.round(result.metres)} 米 {values.dia} 毫米线材 · {matLabel}
            </div>

            <svg viewBox="0 0 320 170" role="img" aria-label="线轴剩余量示意" class="mx-auto w-full max-w-sm">
              <circle cx="110" cy="85" r="78" style={{ fill: 'var(--color-base-200)', stroke: 'var(--color-base-300)', strokeWidth: 2 }} />
              <circle
                cx="110" cy="85" r="52"
                transform="rotate(-90 110 85)"
                style={{
                  fill: 'none',
                  stroke: 'var(--color-warning)',
                  strokeWidth: 40,
                  strokeDasharray: `${(result.frac * circumference).toFixed(1)} ${circumference.toFixed(1)}`,
                }}
              />
              <circle cx="110" cy="85" r="30" style={{ fill: 'var(--color-base-100)', stroke: 'var(--color-primary)', strokeWidth: 2 }} />
              <circle cx="110" cy="85" r="9" style={{ fill: 'var(--color-base-200)', stroke: 'var(--color-primary)', strokeWidth: 1.5 }} />
              <text x="250" y="82" textAnchor="middle" font-size="26" style={{ fill: 'var(--color-warning)' }}>
                {Math.round(result.frac * 100)}%
              </text>
              <text x="250" y="104" textAnchor="middle" font-size="13" style={{ fill: 'var(--color-base-content)', opacity: 0.6 }}>
                占满轴 1kg
              </text>
            </svg>

            <div class="mt-2 grid grid-cols-3 gap-2">
              <div class="rounded-lg bg-base-200 p-2 text-center">
                <span class="block text-xs opacity-60">剩余米数</span>
                <b class="block font-mono text-base">{Math.round(result.metres)}</b>
              </div>
              <div class="rounded-lg bg-base-200 p-2 text-center">
                <span class="block text-xs opacity-60">材料</span>
                <b class="block text-sm">{matLabel}</b>
              </div>
              <div class="rounded-lg bg-base-200 p-2 text-center">
                <span class="block text-xs opacity-60">线轴</span>
                <b class="block truncate text-sm">{spoolLabel}</b>
              </div>
            </div>

            <div
              class={`alert mt-3 ${
                result.verdict.level === 'ok'
                  ? 'alert-success'
                  : result.verdict.level === 'tight'
                    ? 'alert-warning'
                    : 'alert-error'
              }`}
            >
              <span class="text-sm">{result.verdict.text}</span>
            </div>
          </div>
        ) : (
          <div class="rounded-xl border border-error/30 bg-error/10 p-4 text-sm text-error">
            请修正上方标红的输入项后再查看结果。重量不能为负，密度需在 0.5 到 3 之间。
          </div>
        )}
      </div>

      <p class="text-xs leading-relaxed opacity-55">
        线材米数按圆柱体积估算，忽略线径公差与卷绕间隙；空轴重量和材料密度都是典型值，精度以实测为准。全部计算在浏览器本地完成，不上传数据。
      </p>
    </div>
  );
}
