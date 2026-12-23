import { useState, useMemo, useRef } from 'preact/hooks';
import { copyText } from '@/tools/_shared/copy';

interface Row {
  word: string;
  numeronym: string;
  note: string;
  skip: boolean;
}

/** 生成数字缩写：首字母 + 中间字母数 + 尾字母。 */
function numeronym(word: string): { out: string; note: string; skip: boolean } {
  const w = word.trim();
  if (!w) return { out: '', note: '', skip: true };
  const chars = Array.from(w);
  if (chars.length <= 4) {
    return { out: w, note: '仅 4 字母以内，缩写后不会更短', skip: true };
  }
  const mid = chars.length - 2;
  return { out: `${chars[0]}${mid}${chars[chars.length - 1]}`, note: `首字母 ${chars[0]} + 中间 ${mid} 个 + 尾字母 ${chars[chars.length - 1]}`, skip: false };
}

const EXAMPLES = [
  'internationalization',
  'localization',
  'accessibility',
  'kubernetes',
  'authentication',
  'authorization',
  'configuration',
  'documentation',
  'specification',
  'implementation',
];

export default function NumeronymGenerator() {
  const [input, setInput] = useState('internationalization, localization, accessibility');
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const rows: Row[] = useMemo(() => {
    return input
      .split(/[\n,，;；]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((word) => {
        const r = numeronym(word);
        return { word, numeronym: r.out, note: r.note, skip: r.skip };
      });
  }, [input]);

  const valid = rows.filter((r) => !r.skip);

  const copy = async (text: string, key: string) => {
    await copyText(text);
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div class="space-y-4">
      <div class="space-y-2">
        <label class="label py-0">
          <span class="label-text font-medium">输入英文单词（每行一个，或用逗号分隔）</span>
        </label>
        <textarea
          class="textarea textarea-bordered w-full font-mono text-sm"
          rows={4}
          aria-label="输入要缩写的英文单词"
          placeholder="internationalization&#10;accessibility&#10;kubernetes"
          value={input}
          onInput={(e) => setInput((e.target as HTMLTextAreaElement).value)}
        />
        <div class="flex flex-wrap gap-1.5">
          <span class="text-xs opacity-60 self-center">试试：</span>
          {EXAMPLES.map((w) => (
            <button
              type="button"
              class="btn btn-xs btn-ghost border border-base-300"
              onClick={() =>
                setInput((prev) => (prev.trim() ? `${prev.trim()}, ${w}` : w))
              }
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      {/* 结果 */}
      {rows.length > 0 ? (
        <div class="space-y-1.5">
          {rows.map((r, i) => (
            <div class="flex items-center justify-between rounded-lg bg-base-200 px-3 py-2 gap-2">
              <div class="min-w-0">
                <div class="flex items-baseline gap-2 flex-wrap">
                  <code class="font-mono text-sm font-semibold">{r.numeronym}</code>
                  <span class="text-xs opacity-60 truncate">{r.word}</span>
                </div>
                <div class="text-[11px] opacity-50">{r.note}</div>
              </div>
              <button
                type="button"
                class={`btn btn-xs shrink-0 ${copied === `r${i}` ? 'btn-success' : 'btn-ghost'}`}
                onClick={() => copy(r.numeronym, `r${i}`)}
                disabled={r.skip}
              >
                {copied === `r${i}` ? '已复制' : '复制'}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p class="text-sm opacity-60">输入单词后自动生成缩写。</p>
      )}

      {valid.length > 1 && (
        <button
          type="button"
          class="btn btn-sm btn-outline w-full"
          onClick={() => copy(valid.map((r) => r.numeronym).join(' '), 'all')}
        >
          {copied === 'all' ? '已复制' : `复制全部 ${valid.length} 个缩写`}
        </button>
      )}

      <p class="text-xs opacity-55 leading-relaxed">
        规则是「首字母 + 中间字母个数 + 尾字母」。四个字母以内的词缩写后不会更短，工具会标出「无需缩写」。
        全部本地计算。
      </p>
    </div>
  );
}
