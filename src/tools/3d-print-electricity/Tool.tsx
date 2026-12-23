import { useMemo, useState } from 'preact/hooks';

type FieldKey = 'watt' | 'price' | 'hours' | 'month';
type Values = Record<FieldKey, string>;

interface FieldDef {
  key: FieldKey;
  label: string;
  min: number;
  step: number;
}

/** 与原页面一致的 4 个字段、顺序、默认值与步长 */
const FIELDS: FieldDef[] = [
  { key: 'watt', label: '整机功率（W）', min: 10, step: 10 },
  { key: 'price', label: '电价（元/度）', min: 0, step: 0.05 },
  { key: 'hours', label: '单次打印时长（小时）', min: 0, step: 0.5 },
  { key: 'month', label: '每月打印时长（小时）', min: 0, step: 10 },
];

const DEFAULTS: Values = {
  watt: '100',
  price: '0.6',
  hours: '4',
  month: '100',
};

/** 与原页面一致：预设只改功率 */
const PRESETS = [
  { label: '开放机 · PLA', watt: '80' },
  { label: '封闭机 · PLA', watt: '130' },
  { label: '封闭机 · ABS', watt: '200' },
];

const money = (n: number): string => '¥' + (Math.round(n * 100) / 100).toFixed(2);
const kwhText = (n: number): string => (Math.round(n * 1000) / 1000).toFixed(3) + ' 度';

function validate(def: FieldDef, raw: string): string | null {
  const s = raw.trim();
  if (s === '') return '请输入数值';
  const n = Number(s);
  if (!Number.isFinite(n)) return '请输入有效数字';
  if (n < def.min) return `不能小于 ${def.min}`;
  return null;
}

interface Result {
  once: number;
  onceKwh: number;
  monthCost: number;
  yearCost: number;
  per100: number;
}

function compute(values: Values): { errors: Partial<Record<FieldKey, string>>; result: Result | null } {
  const errors: Partial<Record<FieldKey, string>> = {};
  const nums = {} as Record<FieldKey, number>;
  for (const def of FIELDS) {
    const err = validate(def, values[def.key]);
    if (err) errors[def.key] = err;
    else nums[def.key] = Number(values[def.key]);
  }
  if (Object.keys(errors).length > 0) return { errors, result: null };

  const onceKwh = (nums.watt / 1000) * nums.hours;
  const monthCost = (nums.watt / 1000) * nums.month * nums.price;
  return {
    errors,
    result: {
      once: onceKwh * nums.price,
      onceKwh,
      monthCost,
      yearCost: monthCost * 12,
      per100: (nums.watt / 1000) * 100 * nums.price,
    },
  };
}

export default function Print3dElectricity() {
  const [values, setValues] = useState<Values>(DEFAULTS);
  const { errors, result } = useMemo(() => compute(values), [values]);

  const setField = (key: FieldKey, raw: string) => {
    setValues((prev) => ({ ...prev, [key]: raw }));
  };

  return (
    <div class="space-y-5">
      <div class="rounded-xl bg-base-200 p-3 sm:p-4">
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <span class="text-sm font-medium">按机型填：</span>
          {PRESETS.map((preset) => (
            <button
              type="button"
              class="btn btn-xs btn-outline"
              onClick={() => setField('watt', preset.watt)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((def) => (
            <label class="block">
              <span class="text-sm font-medium">{def.label}</span>
              <input
                type="number"
                inputMode="decimal"
                min={def.min}
                step={def.step}
                aria-invalid={Boolean(errors[def.key])}
                class={`input input-bordered input-sm mt-1.5 w-full font-mono ${errors[def.key] ? 'input-error' : ''}`}
                value={values[def.key]}
                onInput={(e) => setField(def.key, (e.target as HTMLInputElement).value)}
              />
              {errors[def.key] && <span class="mt-1 block text-xs text-error">{errors[def.key]}</span>}
            </label>
          ))}
        </div>

        {result ? (
          <div class="mt-4 overflow-x-auto">
            <table class="table table-sm">
              <tbody>
                <tr><th class="opacity-70 font-normal">单次电费</th><td class="text-right font-mono text-lg text-primary">{money(result.once)}</td></tr>
                <tr><th class="opacity-70 font-normal">单次用电</th><td class="text-right font-mono">{kwhText(result.onceKwh)}</td></tr>
                <tr><th class="opacity-70 font-normal">每月电费</th><td class="text-right font-mono">{money(result.monthCost)}</td></tr>
                <tr><th class="opacity-70 font-normal">每年电费</th><td class="text-right font-mono">{money(result.yearCost)}</td></tr>
                <tr class="bg-base-100 font-semibold">
                  <th>每 100 小时成本</th>
                  <td class="text-right font-mono">{money(result.per100)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div class="mt-4 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error">
            请修正上方标红的输入项后再查看结果。功率至少为 10W，其余字段不能为负数。
          </div>
        )}
      </div>

      <p class="text-xs opacity-55 leading-relaxed">
        功率按机器标称值估算；实际功耗随材料温度波动（打 ABS 热床更热，功耗会上浮 20% 到 30%）。全部计算在浏览器本地完成，不上传数据。
      </p>
    </div>
  );
}
