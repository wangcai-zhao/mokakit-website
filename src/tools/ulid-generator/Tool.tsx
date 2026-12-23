import { useState, useMemo, useRef } from 'preact/hooks';
import { copyText } from '@/tools/_shared/copy';

// Crockford Base32 字母表：去掉了容易混淆的 I、L、O、U
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const ENCODING_LEN = ALPHABET.length;
const TIME_LEN = 10;
const RANDOM_LEN = 16;

/** 把毫秒时间戳编码成 10 位 Base32（48 位）。 */
function encodeTime(now: number): string {
  let mod: number;
  let str = '';
  let t = now;
  for (let i = TIME_LEN; i > 0; i--) {
    mod = t % ENCODING_LEN;
    str = ALPHABET[mod] + str;
    t = (t - mod) / ENCODING_LEN;
  }
  return str;
}

/** 取指定字节数的加密安全随机数。 */
function randomBytes(len: number): Uint8Array {
  const out = new Uint8Array(len);
  crypto.getRandomValues(out);
  return out;
}

/** 把随机字节编码成 16 位 Base32（80 位）。 */
function encodeRandom(): string {
  const bytes = randomBytes(RANDOM_LEN);
  let str = '';
  for (let i = 0; i < RANDOM_LEN; i++) {
    str += ALPHABET[bytes[i] % ENCODING_LEN];
  }
  return str;
}

function generate(ts: number): string {
  return encodeTime(ts) + encodeRandom();
}

/** 从 ULID 前 10 位解出毫秒时间戳。 */
function decodeTime(ulid: string): number | null {
  if (ulid.length !== TIME_LEN + RANDOM_LEN) return null;
  const head = ulid.slice(0, TIME_LEN).toUpperCase();
  let t = 0;
  for (const ch of head) {
    const idx = ALPHABET.indexOf(ch);
    if (idx < 0) return null;
    t = t * ENCODING_LEN + idx;
  }
  return t;
}

function fmtTime(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}`;
}

export default function UlidGenerator() {
  const [count, setCount] = useState(5);
  const [lower, setLower] = useState(false);
  const [sep, setSep] = useState(false);
  const [seed, setSeed] = useState(0); // 用来强制重新生成
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const list = useMemo(() => {
    const now = Date.now();
    return Array.from({ length: count }, () => generate(now));
    // seed 变化即重新生成
  }, [count, seed]);

  const format = (u: string) => {
    let s = lower ? u.toLowerCase() : u;
    if (sep) s = `${s.slice(0, 10)}-${s.slice(10)}`;
    return s;
  };

  const copy = async (text: string, key: string) => {
    await copyText(text);
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  const copyAll = () => copy(list.map(format).join('\n'), 'all');

  const first = list[0];
  const ts = first ? decodeTime(first) : null;

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap items-center gap-4">
        <div class="flex items-center gap-2">
          <span class="text-sm">数量</span>
          <input
            type="range"
            min="1"
            max="50"
            step="1"
            class="range range-xs w-28"
            aria-label="生成数量"
            value={count}
            onInput={(e) => setCount(Number((e.target as HTMLInputElement).value))}
          />
          <span class="text-xs font-mono w-6">{count}</span>
        </div>
        <label class="label cursor-pointer gap-2 py-0">
          <input
            type="checkbox"
            class="checkbox checkbox-sm"
            checked={lower}
            onChange={(e) => setLower((e.target as HTMLInputElement).checked)}
          />
          <span class="text-sm">小写</span>
        </label>
        <label class="label cursor-pointer gap-2 py-0">
          <input
            type="checkbox"
            class="checkbox checkbox-sm"
            checked={sep}
            onChange={(e) => setSep((e.target as HTMLInputElement).checked)}
          />
          <span class="text-sm">时间段与随机段分开</span>
        </label>
        <button type="button" class="btn btn-sm btn-primary ml-auto" onClick={() => setSeed((s) => s + 1)}>
          重新生成
        </button>
      </div>

      {/* 结构说明 */}
      {ts !== null && (
        <div class="rounded-lg bg-base-200 px-3 py-2 space-y-1 text-xs">
          <div class="flex flex-wrap gap-x-4 gap-y-1">
            <span>
              <span class="opacity-60">时间戳段（前 10 位）：</span>
              <code class="font-mono">{first.slice(0, TIME_LEN)}</code>
            </span>
            <span>
              <span class="opacity-60">随机段（后 16 位）：</span>
              <code class="font-mono">{first.slice(TIME_LEN)}</code>
            </span>
          </div>
          <div>
            <span class="opacity-60">对应时间：</span>
            <code class="font-mono">{fmtTime(ts)}</code>
          </div>
        </div>
      )}

      {/* 列表 */}
      <div class="space-y-1.5 max-h-96 overflow-y-auto">
        {list.map((u, i) => {
          const text = format(u);
          return (
            <div class="flex items-center justify-between rounded-lg bg-base-200 px-3 py-1.5 gap-2">
              <code class="font-mono text-sm break-all">{text}</code>
              <button
                type="button"
                class={`btn btn-xs shrink-0 ${copied === `u${i}` ? 'btn-success' : 'btn-ghost'}`}
                onClick={() => copy(text, `u${i}`)}
              >
                {copied === `u${i}` ? '已复制' : '复制'}
              </button>
            </div>
          );
        })}
      </div>

      {list.length > 1 && (
        <button type="button" class="btn btn-sm btn-outline w-full" onClick={copyAll}>
          {copied === 'all' ? '已全部复制' : `复制全部 ${list.length} 个`}
        </button>
      )}

      <p class="text-xs opacity-55 leading-relaxed">
        同一批次使用相同时间戳，所以排序靠随机段；不同批次按时间递增。随机数来自浏览器
        crypto.getRandomValues，全部本地生成不上传。
      </p>
    </div>
  );
}
