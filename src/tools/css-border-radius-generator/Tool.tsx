import { useState, useMemo, useRef } from 'preact/hooks';
import { copyText } from '@/tools/_shared/copy';

interface Corner {
  h: number; // 水平半径
  v: number; // 垂直半径
}

type Corners = [Corner, Corner, Corner, Corner]; // 左上 右上 右下 左下

const PRESETS: { name: string; corners: [number, number, number, number] }[] = [
  { name: '统一圆角', corners: [16, 16, 16, 16] },
  { name: '胶囊', corners: [999, 999, 999, 999] },
  { name: '叶子', corners: [0, 60, 0, 60] },
  { name: '水滴', corners: [50, 50, 50, 0] },
  { name: '对话气泡', corners: [20, 20, 20, 4] },
  { name: '拱形', corners: [120, 120, 0, 0] },
];

const LABELS = ['左上', '右上', '右下', '左下'];

function fmt(n: number): string {
  return String(Math.round(n * 10) / 10);
}

export default function CssBorderRadiusGenerator() {
  const [corners, setCorners] = useState<Corners>([
    { h: 16, v: 16 },
    { h: 16, v: 16 },
    { h: 16, v: 16 },
    { h: 16, v: 16 },
  ]);
  const [linked, setLinked] = useState(true);
  const [ellipse, setEllipse] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const css = useMemo(() => {
    const h = corners.map((c) => fmt(c.h));
    const v = corners.map((c) => fmt(c.v));
    const sameH = h.every((x) => x === h[0]);
    const sameV = v.every((x) => x === v[0]);
    if (!ellipse) {
      // 简写：四角相同的只写一个
      return sameH ? h[0] : h.join(' ');
    }
    if (sameH && sameV) return `${h[0]} / ${v[0]}`;
    return `${h.join(' ')} / ${v.join(' ')}`;
  }, [corners, ellipse]);

  const fullCode = `border-radius: ${css};`;

  const copy = async (text: string, key: string) => {
    await copyText(text);
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  const update = (idx: number, patch: Partial<Corner>) => {
    setCorners((prev) => {
      if (!linked) {
        return prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)) as Corners;
      }
      // 联动：四角同步
      return prev.map((c) => ({ ...c, ...patch })) as Corners;
    });
  };

  const applyPreset = (p: { corners: [number, number, number, number] }) => {
    setCorners(
      p.corners.map((n) => ({ h: n, v: n })) as Corners,
    );
    setEllipse(false);
  };

  const toggleEllipse = (on: boolean) => {
    setEllipse(on);
    if (!on) {
      // 关掉椭圆时把垂直半径拉回水平值
      setCorners((prev) => prev.map((c) => ({ h: c.h, v: c.h })) as Corners);
    }
  };

  return (
    <div class="space-y-4">
      {/* 预览 */}
      <div class="w-full rounded-xl bg-base-200 p-8 flex items-center justify-center">
        <div
          class="w-48 h-36 border border-base-300"
          style={`background:linear-gradient(135deg,#667eea,#764ba2);border-radius:${css}`}
          role="img"
          aria-label="圆角效果预览"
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

      <div class="flex flex-wrap items-center gap-4">
        <label class="label cursor-pointer gap-2 py-0">
          <input
            type="checkbox"
            class="checkbox checkbox-sm"
            checked={linked}
            onChange={(e) => setLinked((e.target as HTMLInputElement).checked)}
          />
          <span class="text-sm">四角联动</span>
        </label>
        <label class="label cursor-pointer gap-2 py-0">
          <input
            type="checkbox"
            class="checkbox checkbox-sm"
            checked={ellipse}
            onChange={(e) => toggleEllipse((e.target as HTMLInputElement).checked)}
          />
          <span class="text-sm">椭圆圆角（八值写法）</span>
        </label>
      </div>

      {/* 四角 */}
      <div class="grid gap-3 sm:grid-cols-2">
        {corners.map((c, idx) => (
          <div class="rounded-lg border border-base-300 p-3 space-y-2">
            <span class="text-xs font-medium opacity-70">{LABELS[idx]}</span>
            <div>
              <label class="label py-0.5">
                <span class="label-text text-xs">水平半径 {fmt(c.h)}px</span>
              </label>
              <input
                type="range"
                min="0"
                max="120"
                step="1"
                class="range range-xs"
                value={c.h}
                onInput={(e) => update(idx, { h: Number((e.target as HTMLInputElement).value) })}
              />
            </div>
            {ellipse && (
              <div>
                <label class="label py-0.5">
                  <span class="label-text text-xs">垂直半径 {fmt(c.v)}px</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="120"
                  step="1"
                  class="range range-xs"
                  value={c.v}
                  onInput={(e) => update(idx, { v: Number((e.target as HTMLInputElement).value) })}
                />
              </div>
            )}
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
        四个角的顺序是左上、右上、右下、左下（顺时针）。开启椭圆圆角后生成斜杠分隔的八值写法。
      </p>
    </div>
  );
}
