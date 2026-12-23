import { useState, useMemo, useRef } from 'preact/hooks';
import { copyText } from '@/tools/_shared/copy';

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface HSL {
  h: number;
  s: number;
  l: number;
}

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

const SCHEMES: { name: string; offsets: number[]; desc: string }[] = [
  { name: '同类色', offsets: [0, 0, 0, 0, 0], desc: '色相不变，只改明度，最安全' },
  { name: '邻近色', offsets: [0, 30, 60, -30, -60], desc: '色相左右偏移，过渡柔和' },
  { name: '互补色', offsets: [0, 180, 0, 180, 0], desc: '色相正对面，对比最强' },
  { name: '分裂互补', offsets: [0, 150, 210, 150, 210], desc: '对比明显但更柔和' },
  { name: '三角配色', offsets: [0, 120, 240, 120, 240], desc: '三色均衡，活泼有活力' },
  { name: '四方配色', offsets: [0, 90, 180, 270, 90], desc: '四色环绕，色彩丰富' },
];

function hexToRgb(hex: string): RGB | null {
  const h = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) {
    return {
      r: parseInt(h[0] + h[0], 16),
      g: parseInt(h[1] + h[1], 16),
      b: parseInt(h[2] + h[2], 16),
    };
  }
  if (/^[0-9a-f]{6}$/i.test(h)) {
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }
  return null;
}

function rgbToHex({ r, g, b }: RGB): string {
  const f = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${f(r)}${f(g)}${f(b)}`;
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
    else if (max === gn) h = ((bn - rn) / d + 2) / 6;
    else h = ((rn - gn) / d + 4) / 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToRgb({ h, s, l }: HSL): RGB {
  const hh = (((h % 360) + 360) % 360) / 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  if (ss === 0) {
    const v = Math.round(ll * 255);
    return { r: v, g: v, b: v };
  }
  const hue = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  return {
    r: Math.round(hue(p, q, hh + 1 / 3) * 255),
    g: Math.round(hue(p, q, hh) * 255),
    b: Math.round(hue(p, q, hh - 1 / 3) * 255),
  };
}

/**
 * 由主色派生 50-950 色阶。
 * 做法：色相锁定，明度按固定目标值走；浅色阶降饱和度、深色阶升饱和度，
 * 这样派生出的整套颜色视觉一致（这是 Tailwind 等色阶库的通用做法）。
 */
function buildScale(base: HSL): { shade: number; hex: string }[] {
  // 目标明度：50 最浅，950 最深
  const targetL = [97, 94, 86, 77, 66, 55, 46, 38, 30, 22, 13];
  return SHADES.map((shade, i) => {
    const l = targetL[i];
    // 越浅越降饱和度，越深越提饱和度
    const delta = (55 - l) / 55;
    const s = Math.max(4, Math.min(100, base.s * (0.45 + delta * 0.75)));
    return { shade, hex: rgbToHex(hslToRgb({ h: base.h, s, l })) };
  });
}

export default function ColorPaletteGenerator() {
  const [input, setInput] = useState('#3b82f6');
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const rgb = useMemo(() => hexToRgb(input), [input]);
  const hsl = useMemo(() => (rgb ? rgbToHsl(rgb) : null), [rgb]);
  const scale = useMemo(() => (hsl ? buildScale(hsl) : []), [hsl]);
  const baseHex = rgb ? rgbToHex(rgb) : '';

  const copy = async (text: string, key: string) => {
    await copyText(text);
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  const tailwindVars = scale.map((s) => `  --color-brand-${s.shade}: ${s.hex};`).join('\n');
  const tailwindCode = `:root {\n${tailwindVars}\n}`;

  return (
    <div class="space-y-5">
      {/* 主色输入 */}
      <div class="flex items-center gap-3">
        <input
          type="color"
          class="w-12 h-12 rounded-lg border border-base-300 bg-transparent cursor-pointer"
          aria-label="主色选择器"
          value={baseHex || '#000000'}
          onInput={(e) => setInput((e.target as HTMLInputElement).value)}
        />
        <input
          type="text"
          class="input input-bordered flex-1 font-mono"
          aria-label="主色 HEX 值"
          placeholder="#3b82f6"
          value={input}
          onInput={(e) => setInput((e.target as HTMLInputElement).value)}
        />
      </div>

      {!rgb || !hsl ? (
        <p class="text-sm text-error">无法识别的颜色格式，请输入 #fff 或 #ffffff 形式的 HEX 值。</p>
      ) : (
        <>
          {/* 色阶 */}
          <div class="space-y-2">
            <span class="text-sm font-medium">明度色阶（50 到 950）</span>
            <div class="grid grid-cols-2 sm:grid-cols-11 gap-1.5">
              {scale.map((s) => (
                <button
                  type="button"
                  class="group rounded-lg border border-base-300 overflow-hidden text-left"
                  onClick={() => copy(s.hex, `s${s.shade}`)}
                  title={`点击复制 ${s.hex}`}
                >
                  <div class="h-12 w-full" style={`background:${s.hex}`} />
                  <div class="px-1.5 py-1 bg-base-100">
                    <div class="text-[10px] font-mono opacity-60">{s.shade}</div>
                    <div class="text-[10px] font-mono truncate">
                      {copied === `s${s.shade}` ? '已复制' : s.hex}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Tailwind 变量 */}
          <div class="rounded-lg bg-base-200 px-3 py-2">
            <div class="flex items-start justify-between gap-2">
              <pre class="font-mono text-xs whitespace-pre overflow-x-auto flex-1">{tailwindCode}</pre>
              <button
                type="button"
                class={`btn btn-xs shrink-0 ${copied === 'tw' ? 'btn-success' : 'btn-ghost'}`}
                onClick={() => copy(tailwindCode, 'tw')}
              >
                {copied === 'tw' ? '已复制' : '复制'}
              </button>
            </div>
          </div>

          {/* 配色方案 */}
          <div class="space-y-3">
            <span class="text-sm font-medium">和谐配色方案</span>
            {SCHEMES.map((sc) => {
              const colors = sc.offsets.map((off) => {
                // 邻近/同类色用固定明度避免糊成一片
                const h = (hsl.h + off + 360) % 360;
                const s = Math.max(20, Math.min(100, hsl.s));
                const l = off === 0 ? hsl.l : 55;
                return rgbToHex(hslToRgb({ h, s, l }));
              });
              return (
                <div class="rounded-lg border border-base-300 p-3 space-y-2">
                  <div class="flex items-baseline justify-between gap-2">
                    <span class="text-sm font-medium">{sc.name}</span>
                    <span class="text-xs opacity-60">{sc.desc}</span>
                  </div>
                  <div class="flex gap-1.5">
                    {colors.map((c, i) => (
                      <button
                        type="button"
                        class="flex-1 h-12 rounded border border-base-300 relative group"
                        style={`background:${c}`}
                        onClick={() => copy(c, `${sc.name}-${i}`)}
                        title={`点击复制 ${c}`}
                      >
                        <span class="text-[10px] font-mono opacity-0 group-hover:opacity-100 bg-base-100/90 px-1 rounded">
                          {copied === `${sc.name}-${i}` ? '已复制' : c}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <p class="text-xs opacity-55 leading-relaxed">
            色阶锁定色相、只调明度与饱和度，派生出的颜色视觉一致。点击任意色块即可复制 HEX 值。
            配色做完后建议用站内「WCAG 对比度检查」验证文字与背景的可读性。
          </p>
        </>
      )}
    </div>
  );
}
