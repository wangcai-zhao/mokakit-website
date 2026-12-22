import { useMemo, useState } from 'preact/hooks';

export interface CalcField {
  key: string;
  label: string;
  default: string;
  type?: 'number' | 'select';
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  hint?: string;
}

export interface CalcResult {
  headline?: { label: string; value: string; sub?: string };
  rows: { label: string; value: string; strong?: boolean }[];
  note?: string;
  error?: string;
  copyText?: string;
  copyLabel?: string;
}

export interface ThreeDpShellProps {
  fields: CalcField[];
  presets?: { label: string; patch: Record<string, string> }[];
  compute: (v: Record<string, string>) => CalcResult;
  /** 下拉预设联动：返回需要一并改写的字段值（如材料预设 → 密度） */
  sync?: (key: string, value: string, values: Record<string, string>) => Record<string, string>;
  footer?: string;
  source?: string;
}

function defaults(fields: CalcField[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fields) out[f.key] = f.default;
  return out;
}

export default function ThreeDpCalcShell({
  fields,
  presets,
  compute,
  sync,
  footer,
  source,
}: ThreeDpShellProps) {
  const [values, setValues] = useState<Record<string, string>>(() => defaults(fields));
  const [copied, setCopied] = useState(false);
  const result = useMemo(() => compute(values), [values]);

  const setField = (key: string, raw: string) => {
    setValues((prev) => {
      const next = { ...prev, [key]: raw };
      return sync ? { ...next, ...sync(key, raw, next) } : next;
    });
  };

  const copy = async () => {
    if (!result.copyText) return;
    try {
      await navigator.clipboard.writeText(result.copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt('复制下面的内容：', result.copyText);
    }
  };

  return (
    <div class="space-y-5">
      <div class="rounded-xl bg-base-200 p-3 sm:p-4">
        {presets && presets.length > 0 && (
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <span class="text-sm font-medium">常用预设：</span>
            {presets.map((p) => (
              <button
                type="button"
                class="btn btn-xs btn-outline"
                onClick={() => setValues((prev) => ({ ...prev, ...p.patch }))}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
        <div class="grid gap-3 sm:grid-cols-2">
          {fields.map((f) => (
            <label class="block" key={f.key}>
              <span class="text-sm font-medium">{f.label}</span>
              {f.type === 'select' ? (
                <select
                  class="select select-bordered select-sm mt-1.5 w-full"
                  value={values[f.key]}
                  onChange={(e) => setField(f.key, (e.target as HTMLSelectElement).value)}
                >
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : (
                <div class="relative mt-1.5">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={f.min}
                    max={f.max}
                    step={f.step}
                    class="input input-bordered input-sm w-full font-mono"
                    value={values[f.key]}
                    onInput={(e) => setField(f.key, (e.target as HTMLInputElement).value)}
                  />
                  {f.unit && (
                    <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs opacity-55">
                      {f.unit}
                    </span>
                  )}
                </div>
              )}
              {f.hint && <span class="mt-1 block text-xs opacity-55">{f.hint}</span>}
            </label>
          ))}
        </div>
      </div>

      {result.error ? (
        <div class="rounded-xl border border-error/30 bg-error/10 p-4 text-sm text-error">
          {result.error}
        </div>
      ) : (
        <div class="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4">
          {result.headline && (
            <div class="mb-3 rounded-lg bg-primary/10 p-3 text-center ring-1 ring-primary/30 sm:p-4">
              <span class="block text-xs opacity-70">{result.headline.label}</span>
              <b class="block text-2xl font-mono text-primary sm:text-3xl">{result.headline.value}</b>
              {result.headline.sub && (
                <span class="mt-1 block text-xs opacity-65">{result.headline.sub}</span>
              )}
            </div>
          )}
          <div class="overflow-x-auto">
            <table class="table table-sm">
              <tbody>
                {result.rows.map((r, i) => (
                  <tr key={i} class={r.strong ? 'bg-base-200 font-semibold' : ''}>
                    <th class={r.strong ? '' : 'opacity-70 font-normal'}>{r.label}</th>
                    <td class="text-right font-mono">{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.copyText && (
            <div class="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" class="btn btn-sm btn-primary" onClick={copy}>
                {copied ? '已复制' : (result.copyLabel || '复制结果')}
              </button>
              <code class="break-all rounded bg-base-200 px-2 py-1 text-xs">{result.copyText}</code>
            </div>
          )}
          {result.note && <p class="mt-3 text-xs opacity-65 leading-relaxed">{result.note}</p>}
        </div>
      )}

      {footer && <p class="text-xs opacity-55 leading-relaxed">{footer}</p>}
      {source && <p class="text-xs opacity-45 leading-relaxed">算法参考：{source}</p>}
    </div>
  );
}
