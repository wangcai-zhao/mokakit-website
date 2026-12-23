import { useRef, useState } from 'preact/hooks';
import { formatBytes } from './pdf-engine';

/**
 * PDF 多文件拖拽区。
 * 合并、图片转 PDF 都需要一次放多个文件，所以不能复用只收单文件的 ImageDropzone。
 * 交互与 ImageDropzone 保持一致（点击选择 + 拖拽放入），避免站内两套手感。
 */
export default function PdfDropzone({
  onPick,
  hasFiles,
  hint = '点击选择 PDF，或把文件拖进来',
  accept = '.pdf,application/pdf',
  multiple = true,
}: {
  onPick: (files: File[]) => void;
  hasFiles: boolean;
  hint?: string;
  accept?: string;
  multiple?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [over, setOver] = useState(false);

  return (
    <div
      class={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition cursor-pointer ${
        over ? 'border-primary bg-primary/5' : 'border-base-300 bg-base-200/50'
      }`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const list = (e as DragEvent).dataTransfer?.files;
        if (list && list.length) onPick([...list]);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        class="hidden"
        onChange={(e) => {
          const el = e.target as HTMLInputElement;
          if (el.files && el.files.length) onPick([...el.files]);
          el.value = '';
        }}
      />
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        class="opacity-50"
      >
        <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />
        <path d="M14 2v5a1 1 0 0 0 1 1h5" />
        <path d="M10 9H8" />
        <path d="M16 13H8" />
        <path d="M16 17H8" />
      </svg>
      <p class="text-sm opacity-70">{hint}</p>
      {!hasFiles && (
        <p class="text-xs opacity-50">文件只在你的浏览器里处理，不会上传</p>
      )}
    </div>
  );
}

/** 文件清单行：显示名称/体积/页数，带上下移动与移除。 */
export interface PdfItem {
  id: string;
  file: File;
  pageCount: number;
  /** 缩略图 dataURL，按需渲染；没渲染出来就是空串 */
  thumb: string;
  error?: string;
}

export function PdfFileRow({
  item,
  index,
  total,
  onUp,
  onDown,
  onRemove,
}: {
  item: PdfItem;
  index: number;
  total: number;
  onUp?: () => void;
  onDown?: () => void;
  onRemove?: () => void;
}) {
  return (
    <div class="flex items-center gap-3 rounded-xl bg-base-200 px-3 py-2">
      {item.thumb ? (
        <img
          src={item.thumb}
          alt=""
          class="h-14 w-11 shrink-0 rounded border border-base-300 bg-white object-contain"
        />
      ) : (
        <div class="flex h-14 w-11 shrink-0 items-center justify-center rounded border border-base-300 bg-base-100 text-xs opacity-40">
          PDF
        </div>
      )}
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm">{item.file.name}</p>
        <p class="text-xs opacity-60">
          {item.error ? (
            <span class="text-error">{item.error}</span>
          ) : (
            <>
              {item.pageCount} 页 · {formatBytes(item.file.size)}
            </>
          )}
        </p>
      </div>
      <div class="flex shrink-0 items-center gap-1">
        {onUp && (
          <button
            type="button"
            class="btn btn-xs btn-ghost"
            disabled={index === 0}
            onClick={onUp}
            aria-label="上移"
          >
            ↑
          </button>
        )}
        {onDown && (
          <button
            type="button"
            class="btn btn-xs btn-ghost"
            disabled={index === total - 1}
            onClick={onDown}
            aria-label="下移"
          >
            ↓
          </button>
        )}
        {onRemove && (
          <button
            type="button"
            class="btn btn-xs btn-ghost text-error"
            onClick={onRemove}
            aria-label="移除"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
