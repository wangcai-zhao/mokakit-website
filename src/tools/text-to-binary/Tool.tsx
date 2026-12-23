import { useState, useMemo, useRef } from 'preact/hooks';
import { copyText } from '@/tools/_shared/copy';

type Enc = 'utf8' | 'ascii';
type Sep = ' ' | '' | ',' | '-';

/** 把文字编码成二进制串。ASCII 模式下超出 0-127 的字符无法编码，返回错误。 */
function textToBin(text: string, enc: Enc, sep: Sep): { ok: boolean; out: string; err: string } {
  if (!text) return { ok: true, out: '', err: '' };
  if (enc === 'ascii') {
    const out: string[] = [];
    for (const ch of text) {
      const code = ch.charCodeAt(0);
      if (code > 127) {
        return {
          ok: false,
          out: '',
          err: `字符「${ch}」超出 ASCII 范围（码点 ${code}），请改用 UTF-8 编码。`,
        };
      }
      out.push(code.toString(2).padStart(8, '0'));
    }
    return { ok: true, out: out.join(sep), err: '' };
  }
  const bytes = new TextEncoder().encode(text);
  return {
    ok: true,
    out: Array.from(bytes)
      .map((b) => b.toString(2).padStart(8, '0'))
      .join(sep),
    err: '',
  };
}

/** 把二进制串解码回文字。位数不是 8 的倍数或含非法字符时报错。 */
function binToText(bin: string, enc: Enc): { ok: boolean; out: string; err: string } {
  const cleaned = bin.replace(/[^01]/g, '');
  if (!cleaned) return { ok: true, out: '', err: '' };
  if (cleaned.length % 8 !== 0) {
    return {
      ok: false,
      out: '',
      err: `二进制位数是 ${cleaned.length}，不是 8 的整数倍，数据不完整或被截断。`,
    };
  }
  const bytes = new Uint8Array(cleaned.length / 8);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleaned.slice(i * 8, i * 8 + 8), 2);
  }
  if (enc === 'ascii') {
    for (const b of bytes) {
      if (b > 127) {
        return {
          ok: false,
          out: '',
          err: `字节 ${b} 超出 ASCII 范围，请改用 UTF-8 编码解码。`,
        };
      }
    }
    return { ok: true, out: String.fromCharCode(...bytes), err: '' };
  }
  try {
    return { ok: true, out: new TextDecoder('utf-8', { fatal: true }).decode(bytes), err: '' };
  } catch {
    return {
      ok: false,
      out: '',
      err: '这不是合法的 UTF-8 序列，可能编码方式选错了（试试切成 ASCII 或确认原文编码）。',
    };
  }
}

export default function TextToBinary() {
  const [text, setText] = useState('Hello 你好');
  const [bin, setBin] = useState('');
  const [enc, setEnc] = useState<Enc>('utf8');
  const [sep, setSep] = useState<Sep>(' ');
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const encoded = useMemo(() => textToBin(text, enc, sep), [text, enc, sep]);
  const decoded = useMemo(() => binToText(bin, enc), [bin, enc]);

  const copy = async (v: string, key: string) => {
    await copyText(v);
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div class="space-y-5">
      <div class="flex flex-wrap items-center gap-4">
        <div class="flex items-center gap-2">
          <span class="text-sm">编码</span>
          <div class="join">
            <button
              type="button"
              class={`btn btn-sm join-item ${enc === 'utf8' ? 'btn-primary' : ''}`}
              onClick={() => setEnc('utf8')}
            >
              UTF-8
            </button>
            <button
              type="button"
              class={`btn btn-sm join-item ${enc === 'ascii' ? 'btn-primary' : ''}`}
              onClick={() => setEnc('ascii')}
            >
              ASCII
            </button>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-sm">字节分隔符</span>
          <select
            class="select select-bordered select-sm"
            aria-label="字节分隔符"
            value={sep}
            onChange={(e) => setSep((e.target as HTMLSelectElement).value as Sep)}
          >
            <option value=" ">空格</option>
            <option value="">无</option>
            <option value=",">逗号</option>
            <option value="-">连字符</option>
          </select>
        </div>
      </div>

      {/* 文字 → 二进制 */}
      <div class="space-y-2">
        <label class="label py-0">
          <span class="label-text font-medium">文字 → 二进制</span>
        </label>
        <textarea
          class="textarea textarea-bordered w-full font-mono text-sm"
          rows={3}
          aria-label="输入要转换的文字"
          placeholder="输入任意文字，支持中文、英文、符号和 emoji"
          value={text}
          onInput={(e) => setText((e.target as HTMLTextAreaElement).value)}
        />
        {encoded.err ? (
          <p class="text-sm text-error">{encoded.err}</p>
        ) : (
          <div class="rounded-lg bg-base-200 px-3 py-2">
            <div class="flex items-start justify-between gap-2">
              <code class="font-mono text-xs break-all flex-1">{encoded.out || '（无内容）'}</code>
              <button
                type="button"
                class={`btn btn-xs shrink-0 ${copied === 'e' ? 'btn-success' : 'btn-ghost'}`}
                onClick={() => copy(encoded.out, 'e')}
                disabled={!encoded.out}
              >
                {copied === 'e' ? '已复制' : '复制'}
              </button>
            </div>
            {encoded.out && (
              <div class="text-[11px] opacity-55 mt-1">
                共 {encoded.out.replace(/[^01]/g, '').length} 位 · {encoded.out.replace(/[^01]/g, '').length / 8} 字节
              </div>
            )}
          </div>
        )}
      </div>

      {/* 二进制 → 文字 */}
      <div class="space-y-2">
        <label class="label py-0">
          <span class="label-text font-medium">二进制 → 文字</span>
        </label>
        <textarea
          class="textarea textarea-bordered w-full font-mono text-sm"
          rows={3}
          aria-label="输入二进制代码"
          placeholder="粘贴 0 和 1，空格、逗号、换行会被自动忽略"
          value={bin}
          onInput={(e) => setBin((e.target as HTMLTextAreaElement).value)}
        />
        {decoded.err ? (
          <p class="text-sm text-error">{decoded.err}</p>
        ) : (
          <div class="rounded-lg bg-base-200 px-3 py-2">
            <div class="flex items-start justify-between gap-2">
              <code class="font-mono text-xs break-all flex-1">{decoded.out || '（无内容）'}</code>
              <button
                type="button"
                class={`btn btn-xs shrink-0 ${copied === 'd' ? 'btn-success' : 'btn-ghost'}`}
                onClick={() => copy(decoded.out, 'd')}
                disabled={!decoded.out}
              >
                {copied === 'd' ? '已复制' : '复制'}
              </button>
            </div>
          </div>
        )}
      </div>

      <p class="text-xs opacity-55 leading-relaxed">
        UTF-8 下一个常用汉字占 3 字节（24 位），英文字母占 1 字节（8 位）。全部浏览器本地运算，不上传内容。
      </p>
    </div>
  );
}
