import { useState, useMemo, useRef } from 'preact/hooks';
import { copyText } from '@/tools/_shared/copy';

type Unit = 'fr' | 'px' | 'auto';

interface Track {
  id: number;
  size: number;
  unit: Unit;
}

const PRESETS: { name: string; cols: number; colUnit: Unit; colSize: number; gap: number }[] = [
  { name: '三等分', cols: 3, colUnit: 'fr', colSize: 1, gap: 16 },
  { name: '侧边栏', cols: 2, colUnit: 'fr', colSize: 1, gap: 16 },
  { name: '固定宽卡片', cols: 4, colUnit: 'px', colSize: 200, gap: 12 },
  { name: '自动填充', cols: 0, colUnit: 'fr', colSize: 200, gap: 16 },
];

function trackCss(t: Track): string {
  if (t.unit === 'auto') return 'auto';
  return `${t.size}${t.unit}`;
}

export default function CssGridGenerator() {
  const [cols, setCols] = useState<Track[]>([
    { id: 1, size: 1, unit: 'fr' },
    { id: 2, size: 1, unit: 'fr' },
    { id: 3, size: 1, unit: 'fr' },
  ]);
  const [rows, setRows] = useState<Track[]>([
    { id: 1, size: 1, unit: 'fr' },
    { id: 2, size: 1, unit: 'fr' },
  ]);
  const [colGap, setColGap] = useState(16);
  const [rowGap, setRowGap] = useState(16);
  const [autoFill, setAutoFill] = useState(false);
  const [minWidth, setMinWidth] = useState(200);
  const [copied, setCopied] = useState<string | null>(null);
  const nextId = useRef(10);
  const timer = useRef<number | undefined>(undefined);

  const templateCols = useMemo(() => {
    if (autoFill) return `repeat(auto-fill, minmax(${minWidth}px, 1fr))`;
    return cols.map(trackCss).join(' ');
  }, [cols, autoFill, minWidth]);

  const templateRows = useMemo(() => rows.map(trackCss).join(' '), [rows]);

  const gapCss = colGap === rowGap ? `${colGap}px` : `${rowGap}px ${colGap}px`;

  const fullCode = `.grid {\n  display: grid;\n  grid-template-columns: ${templateCols};\n  grid-template-rows: ${templateRows};\n  gap: ${gapCss};\n}`;

  const copy = async (text: string, key: string) => {
    await copyText(text);
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  const update = (list: Track[], id: number, patch: Partial<Track>): Track[] =>
    list.map((t) => (t.id === id ? { ...t, ...patch } : t));

  const addCol = () => {
    if (cols.length >= 12) return;
    setCols((prev) => [...prev, { id: nextId.current++, size: 1, unit: 'fr' }]);
  };

  const removeCol = (id: number) => {
    if (cols.length <= 1) return;
    setCols((prev) => prev.filter((t) => t.id !== id));
  };

  const addRow = () => {
    if (rows.length >= 8) return;
    setRows((prev) => [...prev, { id: nextId.current++, size: 1, unit: 'fr' }]);
  };

  const removeRow = (id: number) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((t) => t.id !== id));
  };

  const applyPreset = (p: { cols: number; colUnit: Unit; colSize: number; gap: number }) => {
    if (p.cols === 0) {
      setAutoFill(true);
      setMinWidth(p.colSize);
    } else {
      setAutoFill(false);
      setCols(Array.from({ length: p.cols }, () => ({ id: nextId.current++, size: p.colSize, unit: p.colUnit })));
    }
    setColGap(p.gap);
    setRowGap(p.gap);
  };

  // 预览用列数：autoFill 时按容器宽度估算，这里固定展示 3 列
  const previewCols = autoFill ? `repeat(3, 1fr)` : templateCols;

  return (
    <div class="space-y-4">
      {/* 预览 */}
      <div
        class="w-full rounded-xl border border-base-300 p-3 bg-base-100"
        style={`display:grid;grid-template-columns:${previewCols};grid-template-rows:${templateRows};gap:${gapCss};min-height:160px`}
        role="img"
        aria-label="网格布局预览"
      >
        {Array.from({ length: (autoFill ? 3 : cols.length) * rows.length }).map((_, i) => (
          <div class="rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-xs font-mono min-h-[48px]">
            {i + 1}
          </div>
        ))}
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

      {/* 列 */}
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium">列（{cols.length} / 12）</span>
          <div class="flex items-center gap-2">
            <label class="label cursor-pointer gap-1.5 py-0">
              <input
                type="checkbox"
                class="checkbox checkbox-xs"
                checked={autoFill}
                onChange={(e) => setAutoFill((e.target as HTMLInputElement).checked)}
              />
              <span class="text-xs">自动填充（响应式）</span>
            </label>
            <button type="button" class="btn btn-xs btn-outline" onClick={addCol} disabled={cols.length >= 12 || autoFill}>
              添加列
            </button>
          </div>
        </div>

        {autoFill ? (
          <div class="rounded-lg border border-base-300 p-3">
            <label class="label py-0.5">
              <span class="label-text text-xs">每列最小宽度 {minWidth}px</span>
            </label>
            <input
              type="range"
              min="80"
              max="400"
              step="10"
              class="range range-xs"
              value={minWidth}
              onInput={(e) => setMinWidth(Number((e.target as HTMLInputElement).value))}
            />
            <p class="text-xs opacity-60 mt-1">
              容器放不下时会自动减少列数，无需写媒体查询。
            </p>
          </div>
        ) : (
          cols.map((t, idx) => (
            <div class="flex items-center gap-2">
              <span class="text-xs opacity-60 w-10 shrink-0">列 {idx + 1}</span>
              <input
                type="number"
                min="0"
                step="1"
                class="input input-bordered input-sm font-mono w-24 shrink-0"
                aria-label={`第 ${idx + 1} 列尺寸`}
                value={t.size}
                onInput={(e) => setCols((prev) => update(prev, t.id, { size: Number((e.target as HTMLInputElement).value) }))}
              />
              <select
                class="select select-bordered select-sm w-24 shrink-0"
                aria-label={`第 ${idx + 1} 列单位`}
                value={t.unit}
                onChange={(e) => setCols((prev) => update(prev, t.id, { unit: (e.target as HTMLSelectElement).value as Unit }))}
              >
                <option value="fr">fr</option>
                <option value="px">px</option>
                <option value="auto">auto</option>
              </select>
              <button
                type="button"
                class="btn btn-xs btn-ghost text-error ml-auto"
                onClick={() => removeCol(t.id)}
                disabled={cols.length <= 1}
              >
                删除
              </button>
            </div>
          ))
        )}
      </div>

      {/* 行 */}
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium">行（{rows.length} / 8）</span>
          <button type="button" class="btn btn-xs btn-outline" onClick={addRow} disabled={rows.length >= 8}>
            添加行
          </button>
        </div>
        {rows.map((t, idx) => (
          <div class="flex items-center gap-2">
            <span class="text-xs opacity-60 w-10 shrink-0">行 {idx + 1}</span>
            <input
              type="number"
              min="0"
              step="1"
              class="input input-bordered input-sm font-mono w-24 shrink-0"
              aria-label={`第 ${idx + 1} 行尺寸`}
              value={t.size}
              onInput={(e) => setRows((prev) => update(prev, t.id, { size: Number((e.target as HTMLInputElement).value) }))}
            />
            <select
              class="select select-bordered select-sm w-24 shrink-0"
              aria-label={`第 ${idx + 1} 行单位`}
              value={t.unit}
              onChange={(e) => setRows((prev) => update(prev, t.id, { unit: (e.target as HTMLSelectElement).value as Unit }))}
            >
              <option value="fr">fr</option>
              <option value="px">px</option>
              <option value="auto">auto</option>
            </select>
            <button
              type="button"
              class="btn btn-xs btn-ghost text-error ml-auto"
              onClick={() => removeRow(t.id)}
              disabled={rows.length <= 1}
            >
              删除
            </button>
          </div>
        ))}
      </div>

      {/* 间距 */}
      <div class="grid gap-3 sm:grid-cols-2">
        <div>
          <label class="label py-0.5">
            <span class="label-text text-xs">列间距 {colGap}px</span>
          </label>
          <input
            type="range"
            min="0"
            max="64"
            step="1"
            class="range range-xs"
            value={colGap}
            onInput={(e) => setColGap(Number((e.target as HTMLInputElement).value))}
          />
        </div>
        <div>
          <label class="label py-0.5">
            <span class="label-text text-xs">行间距 {rowGap}px</span>
          </label>
          <input
            type="range"
            min="0"
            max="64"
            step="1"
            class="range range-xs"
            value={rowGap}
            onInput={(e) => setRowGap(Number((e.target as HTMLInputElement).value))}
          />
        </div>
      </div>

      {/* 输出 */}
      <div class="rounded-lg bg-base-200 px-3 py-2">
        <div class="flex items-start justify-between gap-2">
          <pre class="font-mono text-xs whitespace-pre-wrap break-all flex-1">{fullCode}</pre>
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
        fr 是 Grid 专用的弹性单位，会先扣掉固定尺寸和间距再按份数分配剩余空间。全部本地计算。
      </p>
    </div>
  );
}
