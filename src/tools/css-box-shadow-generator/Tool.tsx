import { useState, useMemo, useRef } from 'preact/hooks';
import { copyText } from '@/tools/_shared/copy';

interface Layer {
  id: number;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  alpha: number;
  inset: boolean;
}

const PRESETS: { name: string; layers: Omit<Layer, 'id'>[] }[] = [
  { name: '柔和卡片', layers: [{ x: 0, y: 4, blur: 12, spread: 0, color: '#000000', alpha: 0.1, inset: false }] },
  {
    name: '立体悬浮',
    layers: [
      { x: 0, y: 1, blur: 3, spread: 0, color: '#000000', alpha: 0.12, inset: false },
      { x: 0, y: 8, blur: 24, spread: 0, color: '#000000', alpha: 0.12, inset: false },
    ],
  },
  { name: '硬边偏移', layers: [{ x: 6, y: 6, blur: 0, spread: 0, color: '#000000', alpha: 1, inset: false }] },
  { name: '发光', layers: [{ x: 0, y: 0, blur: 20, spread: 4, color: '#3b82f6', alpha: 0.6, inset: false }] },
  { name: '内凹', layers: [{ x: 0, y: 2, blur: 6, spread: 0, color: '#000000', alpha: 0.25, inset: true }] },
];

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace(/^#/, '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
}

function layerCss(l: Layer): string {
  const [r, g, b] = hexToRgb(l.color);
  const a = Math.round(l.alpha * 100) / 100;
  return `${l.inset ? 'inset ' : ''}${l.x}px ${l.y}px ${l.blur}px ${l.spread}px rgba(${r}, ${g}, ${b}, ${a})`;
}

export default function CssBoxShadowGenerator() {
  const [layers, setLayers] = useState<Layer[]>([
    { id: 1, x: 0, y: 4, blur: 12, spread: 0, color: '#000000', alpha: 0.1, inset: false },
  ]);
  const [boxColor, setBoxColor] = useState('#ffffff');
  const [copied, setCopied] = useState<string | null>(null);
  const nextId = useRef(2);
  const timer = useRef<number | undefined>(undefined);

  const css = useMemo(() => layers.map(layerCss).join(', '), [layers]);
  const fullCode = `box-shadow: ${css};`;

  const copy = async (text: string, key: string) => {
    await copyText(text);
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  const update = (id: number, patch: Partial<Layer>) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const addLayer = () => {
    if (layers.length >= 5) return;
    setLayers((prev) => [
      ...prev,
      { id: nextId.current++, x: 0, y: 8, blur: 24, spread: 0, color: '#000000', alpha: 0.12, inset: false },
    ]);
  };

  const removeLayer = (id: number) => {
    if (layers.length <= 1) return;
    setLayers((prev) => prev.filter((l) => l.id !== id));
  };

  const applyPreset = (p: { layers: Omit<Layer, 'id'>[] }) => {
    setLayers(p.layers.map((l) => ({ ...l, id: nextId.current++ })));
  };

  return (
    <div class="space-y-4">
      {/* 预览 */}
      <div class="w-full rounded-xl bg-base-200 p-8 flex items-center justify-center">
        <div
          class="w-40 h-28 rounded-xl border border-base-300"
          style={`background:${boxColor};box-shadow:${css}`}
          role="img"
          aria-label="阴影效果预览"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2">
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

      <div class="flex items-center gap-2">
        <span class="text-sm">预览方块底色</span>
        <input
          type="color"
          class="w-8 h-8 rounded border border-base-300 bg-transparent cursor-pointer"
          aria-label="预览方块底色"
          value={boxColor}
          onInput={(e) => setBoxColor((e.target as HTMLInputElement).value)}
        />
      </div>

      {/* 图层 */}
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium">阴影层（{layers.length} / 5）</span>
          <button type="button" class="btn btn-xs btn-outline" onClick={addLayer} disabled={layers.length >= 5}>
            添加一层
          </button>
        </div>

        {layers.map((l, idx) => (
          <div class="rounded-lg border border-base-300 p-3 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium opacity-70">第 {idx + 1} 层</span>
              <div class="flex items-center gap-2">
                <label class="label cursor-pointer gap-1.5 py-0">
                  <input
                    type="checkbox"
                    class="checkbox checkbox-xs"
                    checked={l.inset}
                    onChange={(e) => update(l.id, { inset: (e.target as HTMLInputElement).checked })}
                  />
                  <span class="text-xs">内阴影</span>
                </label>
                <button
                  type="button"
                  class="btn btn-xs btn-ghost text-error"
                  onClick={() => removeLayer(l.id)}
                  disabled={layers.length <= 1}
                >
                  删除
                </button>
              </div>
            </div>

            <div class="grid gap-2 sm:grid-cols-2">
              {(
                [
                  { key: 'x', label: '水平偏移', min: -50, max: 50, unit: 'px' },
                  { key: 'y', label: '垂直偏移', min: -50, max: 50, unit: 'px' },
                  { key: 'blur', label: '模糊半径', min: 0, max: 80, unit: 'px' },
                  { key: 'spread', label: '扩散距离', min: -30, max: 30, unit: 'px' },
                ] as const
              ).map((f) => (
                <div>
                  <label class="label py-0.5">
                    <span class="label-text text-xs">
                      {f.label} {l[f.key]}
                      {f.unit}
                    </span>
                  </label>
                  <input
                    type="range"
                    min={f.min}
                    max={f.max}
                    step="1"
                    class="range range-xs"
                    value={l[f.key]}
                    onInput={(e) => update(l.id, { [f.key]: Number((e.target as HTMLInputElement).value) })}
                  />
                </div>
              ))}
            </div>

            <div class="flex items-center gap-2">
              <input
                type="color"
                class="w-8 h-8 rounded border border-base-300 bg-transparent cursor-pointer shrink-0"
                aria-label="阴影颜色"
                value={l.color}
                onInput={(e) => update(l.id, { color: (e.target as HTMLInputElement).value })}
              />
              <span class="text-xs shrink-0">不透明度 {Math.round(l.alpha * 100)}%</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                class="range range-xs flex-1"
                aria-label="阴影不透明度"
                value={l.alpha}
                onInput={(e) => update(l.id, { alpha: Number((e.target as HTMLInputElement).value) })}
              />
            </div>
          </div>
        ))}
      </div>

      {/* 输出 */}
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

      <p class="text-xs opacity-55 leading-relaxed">
        最多叠加 5 层阴影，先写的层在上方。全部本地计算，不上传任何数据。
      </p>
    </div>
  );
}
