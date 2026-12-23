import { useState, useMemo, useRef } from 'preact/hooks';
import { copyText } from '@/tools/_shared/copy';

interface Stop {
  id: number;
  color: string;
  pos: number;
}

type Mode = 'linear' | 'radial';

const PRESETS: { name: string; stops: [string, number][] }[] = [
  { name: '日落', stops: [['#ff9a56', 0], ['#ff5e62', 50], ['#6a3093', 100]] },
  { name: '海洋', stops: [['#2193b0', 0], ['#6dd5ed', 100]] },
  { name: '薄荷', stops: [['#11998e', 0], ['#38ef7d', 100]] },
  { name: '樱粉', stops: [['#fbc2eb', 0], ['#a6c1ee', 100]] },
  { name: '暗夜', stops: [['#0f2027', 0], ['#203a43', 50], ['#2c5364', 100]] },
  { name: '暖阳', stops: [['#f6d365', 0], ['#fda085', 100]] },
];

const DIRECTIONS: { label: string; value: string }[] = [
  { label: '向上', value: 'to top' },
  { label: '向右', value: 'to right' },
  { label: '向下', value: 'to bottom' },
  { label: '向左', value: 'to left' },
  { label: '右上', value: 'to top right' },
  { label: '右下', value: 'to bottom right' },
  { label: '左下', value: 'to bottom left' },
  { label: '左上', value: 'to top left' },
];

function sorted(stops: Stop[]): Stop[] {
  return [...stops].sort((a, b) => a.pos - b.pos);
}

function buildCss(mode: Mode, angle: number, direction: string, stops: Stop[], repeating: boolean): string {
  const list = sorted(stops)
    .map((s) => `${s.color} ${s.pos}%`)
    .join(', ');
  const fn = (repeating ? 'repeating-' : '') + (mode === 'linear' ? 'linear-gradient' : 'radial-gradient');
  const head = mode === 'linear' ? `${direction ? direction : `${angle}deg`}` : 'circle at center';
  return `${fn}(${head}, ${list})`;
}

export default function CssGradientGenerator() {
  const [mode, setMode] = useState<Mode>('linear');
  const [angle, setAngle] = useState(135);
  const [direction, setDirection] = useState('');
  const [repeating, setRepeating] = useState(false);
  const [stops, setStops] = useState<Stop[]>([
    { id: 1, color: '#667eea', pos: 0 },
    { id: 2, color: '#764ba2', pos: 100 },
  ]);
  const [copied, setCopied] = useState<string | null>(null);
  const nextId = useRef(3);
  const timer = useRef<number | undefined>(undefined);

  const css = useMemo(
    () => buildCss(mode, angle, direction, stops, repeating),
    [mode, angle, direction, stops, repeating],
  );

  const copy = async (text: string, key: string) => {
    await copyText(text);
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  const update = (id: number, patch: Partial<Stop>) => {
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const addStop = () => {
    if (stops.length >= 8) return;
    const list = sorted(stops);
    // 在最大空隙中间插一个色标
    let bestGap = -1;
    let at = 50;
    for (let i = 0; i < list.length - 1; i++) {
      const gap = list[i + 1].pos - list[i].pos;
      if (gap > bestGap) {
        bestGap = gap;
        at = Math.round((list[i].pos + list[i + 1].pos) / 2);
      }
    }
    setStops((prev) => [...prev, { id: nextId.current++, color: '#ffffff', pos: at }]);
  };

  const removeStop = (id: number) => {
    if (stops.length <= 2) return;
    setStops((prev) => prev.filter((s) => s.id !== id));
  };

  const applyPreset = (p: { stops: [string, number][] }) => {
    setStops(p.stops.map(([color, pos]) => ({ id: nextId.current++, color, pos })));
  };

  const fullCode = `background: ${css};`;

  return (
    <div class="space-y-4">
      {/* 预览 */}
      <div
        class="w-full h-40 rounded-xl border border-base-300"
        style={`background:${css}`}
        role="img"
        aria-label="渐变效果预览"
      />

      {/* 类型与预设 */}
      <div class="flex flex-wrap items-center gap-2">
        <div class="join">
          <button
            type="button"
            class={`btn btn-sm join-item ${mode === 'linear' ? 'btn-primary' : ''}`}
            onClick={() => setMode('linear')}
          >
            线性
          </button>
          <button
            type="button"
            class={`btn btn-sm join-item ${mode === 'radial' ? 'btn-primary' : ''}`}
            onClick={() => setMode('radial')}
          >
            径向
          </button>
        </div>
        <label class="label cursor-pointer gap-2 ml-1">
          <input
            type="checkbox"
            class="checkbox checkbox-sm"
            checked={repeating}
            onChange={(e) => setRepeating((e.target as HTMLInputElement).checked)}
          />
          <span class="text-sm">重复渐变</span>
        </label>
      </div>

      <div class="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            type="button"
            class="btn btn-xs btn-ghost border border-base-300"
            onClick={() => applyPreset(p)}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* 线性方向 */}
      {mode === 'linear' && (
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label class="label py-1">
              <span class="label-text text-sm">方向关键字</span>
            </label>
            <select
              class="select select-bordered select-sm w-full"
              value={direction}
              onChange={(e) => setDirection((e.target as HTMLSelectElement).value)}
            >
              <option value="">用角度（默认）</option>
              {DIRECTIONS.map((d) => (
                <option value={d.value}>{d.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label class="label py-1">
              <span class="label-text text-sm">角度 {angle}°</span>
            </label>
            <input
              type="range"
              min="0"
              max="360"
              step="1"
              class="range range-sm"
              value={angle}
              disabled={direction !== ''}
              onInput={(e) => setAngle(Number((e.target as HTMLInputElement).value))}
            />
          </div>
        </div>
      )}

      {/* 色标 */}
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium">色标（{stops.length} / 8）</span>
          <button type="button" class="btn btn-xs btn-outline" onClick={addStop} disabled={stops.length >= 8}>
            添加色标
          </button>
        </div>
        {sorted(stops).map((s) => (
          <div class="flex items-center gap-2">
            <input
              type="color"
              class="w-10 h-10 rounded-lg border border-base-300 bg-transparent cursor-pointer shrink-0"
              aria-label="色标颜色"
              value={s.color}
              onInput={(e) => update(s.id, { color: (e.target as HTMLInputElement).value })}
            />
            <input
              type="text"
              class="input input-bordered input-sm font-mono w-28 shrink-0"
              aria-label="色标 HEX 值"
              value={s.color}
              onInput={(e) => update(s.id, { color: (e.target as HTMLInputElement).value })}
            />
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              class="range range-sm flex-1"
              aria-label="色标位置百分比"
              value={s.pos}
              onInput={(e) => update(s.id, { pos: Number((e.target as HTMLInputElement).value) })}
            />
            <span class="text-xs font-mono w-12 text-right shrink-0">{s.pos}%</span>
            <button
              type="button"
              class="btn btn-xs btn-ghost text-error"
              onClick={() => removeStop(s.id)}
              disabled={stops.length <= 2}
              aria-label="删除色标"
            >
              删除
            </button>
          </div>
        ))}
      </div>

      {/* 输出 */}
      <div class="space-y-2">
        <div class="flex items-center justify-between rounded-lg bg-base-200 px-3 py-2 gap-2">
          <code class="font-mono text-xs break-all">{fullCode}</code>
          <button
            type="button"
            class={`btn btn-xs shrink-0 ${copied === 'full' ? 'btn-success' : 'btn-ghost'}`}
            onClick={() => copy(fullCode, 'full')}
          >
            {copied === 'full' ? '已复制' : '复制'}
          </button>
        </div>
      </div>

      <p class="text-xs opacity-55 leading-relaxed">
        最多支持 8 个色标，全部在浏览器本地计算，不上传任何颜色数据。
      </p>
    </div>
  );
}
