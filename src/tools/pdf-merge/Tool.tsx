import { useState } from 'preact/hooks';
import PdfDropzone, {
  PdfFileRow,
  type PdfItem,
} from '@/tools/_shared/PdfDropzone';
import {
  loadPdfLib,
  loadPdfInfo,
  readFileBuffer,
  renderThumbnail,
  downloadBytes,
  baseName,
  formatBytes,
} from '@/tools/_shared/pdf-engine';

let seq = 0;
const nextId = () => `pdf-${Date.now()}-${seq++}`;

export default function PdfMergeTool() {
  const [items, setItems] = useState<PdfItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ name: string; size: number } | null>(null);

  const addFiles = async (files: File[]) => {
    setError('');
    setDone(null);
    const pdfs = files.filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name),
    );
    if (!pdfs.length) {
      setError('请选择 PDF 文件（.pdf）');
      return;
    }

    // 先占位，让用户立刻看到「正在读取」，避免大文件时界面像卡住
    const placeholders: PdfItem[] = pdfs.map((file) => ({
      id: nextId(),
      file,
      pageCount: 0,
      thumb: '',
    }));
    setItems((prev) => [...prev, ...placeholders]);

    for (const ph of placeholders) {
      try {
        const info = await loadPdfInfo(ph.file);
        const thumb = await renderThumbnail(ph.file, 0, 120).catch(() => '');
        setItems((prev) =>
          prev.map((it) =>
            it.id === ph.id
              ? { ...it, pageCount: info.pageCount, thumb }
              : it,
          ),
        );
      } catch (e) {
        const msg = e instanceof Error ? e.message : '读取失败';
        setItems((prev) =>
          prev.map((it) => (it.id === ph.id ? { ...it, error: msg } : it)),
        );
      }
    }
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    setItems((prev) => {
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };

  const remove = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    setDone(null);
  };

  const valid = items.filter((it) => !it.error && it.pageCount > 0);
  const totalPages = valid.reduce((s, it) => s + it.pageCount, 0);
  const totalSize = valid.reduce((s, it) => s + it.file.size, 0);

  const merge = async () => {
    if (valid.length < 2) {
      setError('至少需要两个可用的 PDF 才能合并');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { PDFDocument } = await loadPdfLib();
      const out = await PDFDocument.create();
      for (const it of valid) {
        const buf = await readFileBuffer(it.file);
        const src = await PDFDocument.load(buf);
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
      }
      const bytes = await out.save();
      const name = `${baseName(valid[0].file.name)}-合并-${valid.length}份.pdf`;
      downloadBytes(bytes, name);
      setDone({ name, size: bytes.length });
    } catch (e) {
      setError(e instanceof Error ? e.message : '合并失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="space-y-4">
      {error && <p class="text-sm text-error">{error}</p>}

      <PdfDropzone
        onPick={addFiles}
        hasFiles={items.length > 0}
        hint="点击选择多个 PDF，或把文件拖进来"
      />

      {items.length > 0 && (
        <>
          <div class="space-y-2">
            {items.map((it, i) => (
              <PdfFileRow
                key={it.id}
                item={it}
                index={i}
                total={items.length}
                onUp={() => move(i, -1)}
                onDown={() => move(i, 1)}
                onRemove={() => remove(it.id)}
              />
            ))}
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200 px-4 py-3 text-sm">
            <span>
              {valid.length} 个文件 · 共 {totalPages} 页 ·{' '}
              {formatBytes(totalSize)}
            </span>
            <div class="flex gap-2">
              <button
                type="button"
                class="btn btn-xs btn-ghost"
                onClick={() => {
                  setItems([]);
                  setDone(null);
                  setError('');
                }}
              >
                清空
              </button>
              <button
                type="button"
                class="btn btn-sm btn-primary"
                disabled={busy || valid.length < 2}
                onClick={merge}
              >
                {busy ? '合并中…' : `合并 ${valid.length} 个 PDF`}
              </button>
            </div>
          </div>
        </>
      )}

      {done && (
        <p class="rounded-xl bg-success/10 px-4 py-3 text-sm">
          已生成 <span class="font-medium">{done.name}</span>（{formatBytes(done.size)}
          ），浏览器已开始下载。
        </p>
      )}

      {valid.length < 2 && items.length > 0 && !error && (
        <p class="text-xs opacity-60">
          再加一个 PDF 就能合并了。上下箭头可以调整先后顺序。
        </p>
      )}
    </div>
  );
}
