import { useEffect, useMemo, useRef, useState } from 'preact/hooks';

type FieldKey =
  | 'price' | 'grams' | 'hours' | 'watt' | 'power'
  | 'machine' | 'life' | 'fail' | 'minutes' | 'labor' | 'ship';

type Values = Record<FieldKey, string>;

interface FieldDef {
  key: FieldKey;
  label: string;
  min: number;
  max?: number;
  step: number;
}

/** 与原页面一致的 11 个字段、顺序、默认值与步长 */
const FIELDS: FieldDef[] = [
  { key: 'price', label: '耗材单价（元/kg）', min: 0, step: 1 },
  { key: 'grams', label: '模型用量（g）', min: 0, step: 1 },
  { key: 'hours', label: '打印时长（小时）', min: 0, step: 0.1 },
  { key: 'watt', label: '机器功率（W）', min: 0, step: 10 },
  { key: 'power', label: '电价（元/度）', min: 0, step: 0.05 },
  { key: 'machine', label: '机器价格（元）', min: 0, step: 100 },
  { key: 'life', label: '机器寿命（小时）', min: 1, step: 100 },
  { key: 'fail', label: '失败率（%）', min: 0, max: 90, step: 1 },
  { key: 'minutes', label: '后处理（分钟）', min: 0, step: 5 },
  { key: 'labor', label: '人工时薪（元）', min: 0, step: 5 },
  { key: 'ship', label: '包装+快递（元）', min: 0, step: 1 },
];

const DEFAULTS: Values = {
  price: '90',
  grams: '50',
  hours: '4',
  watt: '100',
  power: '0.6',
  machine: '2500',
  life: '2400',
  fail: '10',
  minutes: '15',
  labor: '30',
  ship: '0',
};

/** URL 短键，与原页面的 p/g/h/w/e/m/l/f/mi/la/s 完全对应 */
const KEYMAP: Record<FieldKey, string> = {
  price: 'p', grams: 'g', hours: 'h', watt: 'w', power: 'e',
  machine: 'm', life: 'l', fail: 'f', minutes: 'mi', labor: 'la', ship: 's',
};

const PRESETS: { label: string; patch: Partial<Values> }[] = [
  { label: '小摆件 20g / 1.5h', patch: { price: '90', grams: '20', hours: '1.5', fail: '8', minutes: '5' } },
  { label: '手办 120g / 9h', patch: { price: '120', grams: '120', hours: '9', fail: '15', minutes: '30' } },
  { label: '小批量 400g / 26h', patch: { price: '85', grams: '400', hours: '26', fail: '10', minutes: '60' } },
];

const money = (n: number): string => '¥' + (Math.round(n * 100) / 100).toFixed(2);

function validate(def: FieldDef, raw: string): string | null {
  const s = raw.trim();
  if (s === '') return '请输入数值';
  const n = Number(s);
  if (!Number.isFinite(n)) return '请输入有效数字';
  if (n < def.min) return `不能小于 ${def.min}`;
  if (def.max !== undefined && n > def.max) return `不能大于 ${def.max}`;
  return null;
}

interface Result {
  mat: number;
  elec: number;
  dep: number;
  failCost: number;
  laborCost: number;
  ship: number;
  total: number;
  perGram: number | null;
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

  const mat = (nums.price / 1000) * nums.grams;
  const elec = (nums.watt / 1000) * nums.hours * nums.power;
  const dep = (nums.machine / nums.life) * nums.hours;
  const base = mat + elec + dep;
  const failCost = base * (nums.fail / 100);
  const laborCost = (nums.minutes / 60) * nums.labor;
  const total = base + failCost + laborCost + nums.ship;
  return {
    errors,
    result: {
      mat, elec, dep, failCost, laborCost, ship: nums.ship, total,
      perGram: nums.grams > 0 ? total / nums.grams : null,
    },
  };
}

export default function Print3dCost() {
  const [values, setValues] = useState<Values>(DEFAULTS);
  const [urlLoaded, setUrlLoaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);

  // 静态站构建期读不到 URL 参数，必须等客户端水合后再读
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const next: Values = { ...DEFAULTS };
    let changed = false;
    for (const def of FIELDS) {
      const v = q.get(KEYMAP[def.key]);
      if (v !== null && v !== '' && Number.isFinite(Number(v))) {
        next[def.key] = v;
        changed = true;
      }
    }
    if (changed) setValues(next);
    setUrlLoaded(true);
  }, []);

  // 参数变化后 400ms 防抖写回地址栏，方便复制给客户复算
  useEffect(() => {
    if (!urlLoaded) return;
    const timer = window.setTimeout(() => {
      const q = new URLSearchParams();
      for (const def of FIELDS) q.set(KEYMAP[def.key], values[def.key]);
      window.history.replaceState(null, '', window.location.pathname + '?' + q.toString());
    }, 400);
    return () => window.clearTimeout(timer);
  }, [values, urlLoaded]);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const { errors, result } = useMemo(() => compute(values), [values]);

  const setField = (key: FieldKey, raw: string) => {
    setValues((prev) => ({ ...prev, [key]: raw }));
  };

  const applyPreset = (patch: Partial<Values>) => {
    setValues((prev) => ({ ...prev, ...patch }));
  };

  const copyLink = async () => {
    const q = new URLSearchParams();
    for (const def of FIELDS) q.set(KEYMAP[def.key], values[def.key]);
    const url = window.location.origin + window.location.pathname + '?' + q.toString();
    const done = () => {
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
    };
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(url);
      done();
    } catch {
      window.prompt('复制这个链接：', url);
    }
  };

  /** 与原页面一致的 1080×1350 报价单卡片 */
  const drawCard = () => {
    if (!result) return;
    const W = 1080;
    const H = 1350;
    const pad = 84;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d');
    if (!g) return;

    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0b0e14');
    bg.addColorStop(1, '#12161f');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    const bar = g.createLinearGradient(0, 0, W, 0);
    bar.addColorStop(0, '#ff8a4c');
    bar.addColorStop(1, '#38bdf8');
    g.fillStyle = bar;
    g.fillRect(0, 0, W, 8);

    const date = new Date().toLocaleDateString('sv-SE');
    g.fillStyle = '#e8eaee';
    g.font = '600 46px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText('3D 打印报价单', pad, 150);
    g.fillStyle = '#8b94a3';
    g.font = '24px ui-monospace, Menlo, monospace';
    g.fillText(date, pad, 196);

    const rows: [string, number][] = [
      ['材料', result.mat],
      ['电费', result.elec],
      ['机器折旧', result.dep],
      ['失败摊薄', result.failCost],
      ['人工', result.laborCost],
      ['包装/快递', result.ship],
    ];
    g.font = '28px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    let y = 280;
    for (const [label, value] of rows) {
      g.fillStyle = '#b9c0cb';
      g.textAlign = 'left';
      g.fillText(label, pad, y);
      g.fillStyle = '#e8eaee';
      g.textAlign = 'right';
      g.fillText(money(value), W - pad, y);
      g.strokeStyle = 'rgba(255,255,255,.07)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(pad, y + 20);
      g.lineTo(W - pad, y + 20);
      g.stroke();
      y += 76;
    }

    y += 10;
    g.textAlign = 'left';
    g.fillStyle = '#8b94a3';
    g.font = '28px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText('单件成本', pad, y);
    g.fillStyle = '#ff8a4c';
    g.font = '600 68px ui-monospace, Menlo, monospace';
    g.textAlign = 'right';
    g.fillText(money(result.total), W - pad, y + 12);

    y += 110;
    g.textAlign = 'left';
    g.fillStyle = '#8b94a3';
    g.font = '24px ui-monospace, Menlo, monospace';
    g.fillText('建议报价（×1.8 / ×2.2 / ×2.8）', pad, y);
    y += 34;
    const tiers = [
      { label: '保底', value: money(result.total * 1.8), highlight: false },
      { label: '常规', value: money(result.total * 2.2), highlight: true },
      { label: '定制', value: money(result.total * 2.8), highlight: false },
    ];
    const boxW = (W - pad * 2 - 32) / 3;
    tiers.forEach((tier, i) => {
      const x = pad + i * (boxW + 16);
      g.fillStyle = 'rgba(255,255,255,.04)';
      g.fillRect(x, y, boxW, 150);
      g.strokeStyle = 'rgba(255,255,255,.08)';
      g.strokeRect(x, y, boxW, 150);
      g.fillStyle = '#8b94a3';
      g.font = '22px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      g.textAlign = 'center';
      g.fillText(tier.label, x + boxW / 2, y + 48);
      g.fillStyle = tier.highlight ? '#38bdf8' : '#e8eaee';
      g.font = '600 40px ui-monospace, Menlo, monospace';
      g.fillText(tier.value, x + boxW / 2, y + 108);
    });

    g.textAlign = 'left';
    g.fillStyle = '#5b6472';
    g.font = '24px ui-monospace, Menlo, monospace';
    g.fillText('mokakit.com/tools/3d-print-cost', pad, H - 96);
    g.fillText('参数可复算 · 不含平台抽成与税费', pad, H - 56);

    const a = document.createElement('a');
    a.download = '3d-print-quote-' + date + '.png';
    a.href = cv.toDataURL('image/png');
    a.click();
  };

  return (
    <div class="space-y-5">
      <div class="rounded-xl bg-base-200 p-3 sm:p-4">
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <span class="text-sm font-medium">常见场景：</span>
          {PRESETS.map((preset) => (
            <button
              type="button"
              class="btn btn-xs btn-outline"
              onClick={() => applyPreset(preset.patch)}
            >
              {preset.label}
            </button>
          ))}
          <button type="button" class="btn btn-xs btn-ghost" onClick={copyLink}>
            {copied ? '已复制' : '复制结果链接'}
          </button>
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((def) => (
            <label class="block">
              <span class="text-sm font-medium">{def.label}</span>
              <input
                type="number"
                inputMode="decimal"
                min={def.min}
                max={def.max}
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
      </div>

      {result ? (
        <div class="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4">
          <div class="overflow-x-auto">
            <table class="table table-sm">
              <tbody>
                <tr><th class="opacity-70 font-normal">材料</th><td class="text-right font-mono">{money(result.mat)}</td></tr>
                <tr><th class="opacity-70 font-normal">电费</th><td class="text-right font-mono">{money(result.elec)}</td></tr>
                <tr><th class="opacity-70 font-normal">机器折旧</th><td class="text-right font-mono">{money(result.dep)}</td></tr>
                <tr><th class="opacity-70 font-normal">失败摊薄</th><td class="text-right font-mono">{money(result.failCost)}</td></tr>
                <tr><th class="opacity-70 font-normal">人工</th><td class="text-right font-mono">{money(result.laborCost)}</td></tr>
                <tr><th class="opacity-70 font-normal">包装/快递</th><td class="text-right font-mono">{money(result.ship)}</td></tr>
                <tr class="bg-base-200 font-semibold">
                  <th>单件成本</th>
                  <td class="text-right font-mono text-lg text-primary">{money(result.total)}</td>
                </tr>
                <tr>
                  <th class="opacity-70 font-normal">每克成本</th>
                  <td class="text-right font-mono">{result.perGram === null ? '—' : money(result.perGram)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="mt-3 grid grid-cols-3 gap-2">
            <div class="rounded-lg bg-base-200 p-2 text-center sm:p-3">
              <span class="block text-xs opacity-60">成本×1.8</span>
              <b class="block text-base font-mono sm:text-lg">{money(result.total * 1.8)}</b>
            </div>
            <div class="rounded-lg bg-primary/10 p-2 text-center ring-1 ring-primary/30 sm:p-3">
              <span class="block text-xs opacity-60">成本×2.2</span>
              <b class="block text-base font-mono text-primary sm:text-lg">{money(result.total * 2.2)}</b>
            </div>
            <div class="rounded-lg bg-base-200 p-2 text-center sm:p-3">
              <span class="block text-xs opacity-60">成本×2.8</span>
              <b class="block text-base font-mono sm:text-lg">{money(result.total * 2.8)}</b>
            </div>
          </div>

          <p class="mt-3 text-xs opacity-60">
            不含平台抽成、税费和设计成本。售价倍数是经验值，接单前建议先按 ×2.2 报价。
          </p>
          <div class="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" class="btn btn-sm btn-primary" onClick={drawCard}>生成报价单图片</button>
            <span class="text-xs opacity-60">可直接发给客户或发到群里</span>
          </div>
        </div>
      ) : (
        <div class="rounded-xl border border-error/30 bg-error/10 p-4 text-sm text-error">
          请修正上方标红的输入项后再查看结果。失败率需在 0 到 90 之间，机器寿命至少为 1 小时。
        </div>
      )}

      <p class="text-xs opacity-55 leading-relaxed">
        机器功率按标称值估算：查机身铭牌、说明书规格页，或用带功率显示的插座实测；打 ABS/ASA 时热床温度更高，功耗会上浮 20% 到 30%。全部计算在浏览器本地完成，不上传数据。
      </p>
    </div>
  );
}
