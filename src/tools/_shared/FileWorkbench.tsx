import { useRef, useState } from 'preact/hooks';

export interface FileWorkbenchProps {
  accept: string;
  title: string;
  subtitle: string;
  busy?: boolean;
  busyText?: string;
  onFile: (file: File) => void;
  error?: string;
}

/** 本地文件拖放区：所有 3D 文件处理工具共用，文件绝不离开浏览器 */
export default function FileWorkbench({
  accept,
  title,
  subtitle,
  busy,
  busyText,
  onFile,
  error,
}: FileWorkbenchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div class="space-y-4">
      <div
        role="button"
        tabIndex={0}
        class={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors sm:p-8 ${dragOver ? 'border-primary bg-primary/10' : 'border-base-300 bg-base-200/60 hover:border-primary/60'}`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
        onDragEnter={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          class="hidden"
          onChange={(e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (file) onFile(file);
            (e.target as HTMLInputElement).value = '';
          }}
        />
        {busy ? (
          <div class="space-y-2">
            <span class="loading loading-spinner loading-md text-primary" />
            <p class="text-sm font-medium">{busyText || '正在本地解析…'}</p>
          </div>
        ) : (
          <div class="space-y-2">
            <p class="text-base font-semibold">{title}</p>
            <p class="text-sm opacity-65">{subtitle}</p>
            <span class="btn btn-sm btn-primary mt-2">选择本地文件</span>
          </div>
        )}
      </div>
      {error && (
        <div class="rounded-xl border border-error/30 bg-error/10 p-3 text-sm text-error">{error}</div>
      )}
    </div>
  );
}
