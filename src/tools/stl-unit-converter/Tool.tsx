import { useMemo, useState } from 'preact/hooks';
import FileWorkbench from '@/tools/_shared/FileWorkbench';
import {
  UNIT_LABELS,
  UNIT_TO_MM,
  downloadBlob,
  formatBytes,
  guessUnit,
  parseStl,
  scaleStl,
  type UnitKey,
} from '@/tools/_shared/stl-core';

const UNITS: UnitKey[] = ['mm', 'cm', 'in', 'm'];
const MAX_BYTES = 100 * 1024 * 1024;

interface LoadedFile {
  name: string;
  base: string;
  size: number;
  buffer: ArrayBuffer;
  format: 'ascii' | 'binary';
  faces: number;
  size3: { x: number; y: number; z: number };
  guessed: UnitKey;
}

function fmt(v: number): string {
  if (!Number.isFinite(v)) return '0';
  return Math.abs(v) >= 100 ? v.toFixed(1) : v.toFixed(3).replace(/\.?0+$/, '');
}

export default function StlUnitConverter() {
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [srcUnit, setSrcUnit] = useState<UnitKey>('mm');
  const [dstUnit, setDstUnit] = useState<UnitKey>('mm');
  const [scaleRaw, setScaleRaw] = useState('1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const applyUnits = (nextSrc: UnitKey, nextDst: UnitKey) => {
    setSrcUnit(nextSrc);
    setDstUnit(nextDst);
    setScaleRaw((UNIT_TO_MM[nextSrc] / UNIT_TO_MM[nextDst]).toString());
    setDone('');
  };

  const onFile = async (f: File) => {
    setError('');
    setDone('');
    if (!f.name.toLowerCase().endsWith('.stl')) {
      setError('请选择 .stl 文件。');
      return;
    }
    if (f.size > MAX_BYTES) {
      setError('文件超过 100 MB，建议先精简网格再转换。');
      return;
    }
    setBusy(true);
    try {
      const buffer = await f.arrayBuffer();
      const mesh = parseStl(buffer);
      const maxDim = Math.max(mesh.size.x, mesh.size.y, mesh.size.z);
      const guessed = guessUnit(maxDim);
      const base = f.name.replace(/\.stl$/i, '') || 'model';
      setFile({ name: f.name, base, size: f.size, buffer, format: mesh.format, faces: mesh.triangleCount, size3: mesh.size, guessed });
      applyUnits(guessed, 'mm');
    } catch (e) {
      setError(e instanceof Error ? e.message : '解析 STL 失败，请确认文件未损坏。');
      setFile(null);
    } finally {
      setBusy(false);
    }
  };

  const scale = Number(scaleRaw);
  const validScale = Number.isFinite(scale) && scale > 0;

  const predicted = useMemo(() => {
    if (!file || !validScale) return null;
    return {
      x: file.size3.x * scale,
      y: file.size3.y * scale,
      z: file.size3.z * scale,
    };
  }, [file, validScale, scale]);

  const convert = () => {
    if (!file) return;
    if (!validScale) {
      setError('请输入大于 0 的缩放系数。');
      return;
    }
    setError('');
    setBusy(true);
    window.setTimeout(() => {
      try {
        // 缩放系数以「模型坐标直接乘的数」为准；单位选择仅用于预填这个数
        const out = scaleStl(file.buffer, scale);
        const blob = new Blob([out as BlobPart], { type: 'application/octet-stream' });
        downloadBlob(blob, `${file.base}_rescaled_${dstUnit}.stl`);
        setDone(`已下载 ${file.base}_rescaled_${dstUnit}.stl（缩放 ${scale}×，输出 ${formatBytes(out.length)}）`);
      } catch (e) {
        setError(e instanceof Error ? e.message : '缩放失败。');
      } finally {
        setBusy(false);
      }
    }, 30);
  };

  return (
    <div class="space-y-5">
      <FileWorkbench
        accept=".stl"
        title="将 STL 文件拖放到此处"
        subtitle="支持二进制与 ASCII .stl，最大 100 MB；解析与缩放全部在本地完成"
        busy={busy}
        busyText="正在读取并缩放 STL 网格…"
        onFile={onFile}
        error={error}
      />

      {file && (
        <div class="space-y-4">
          <div class="rounded-xl bg-base-200 p-3 sm:p-4">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="break-all font-mono text-sm font-semibold">{file.name}</p>
                <p class="text-xs opacity-60">{file.format === 'ascii' ? 'ASCII 文本网格' : '二进制 STL'} · {formatBytes(file.size)} · {file.faces.toLocaleString()} 个三角形</p>
              </div>
              <button type="button" class="btn btn-xs btn-outline" onClick={() => { setFile(null); setDone(''); }}>换一个文件</button>
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block">
                <span class="text-sm font-medium">原始模型单位</span>
                <select
                  class="select select-bordered select-sm mt-1.5 w-full"
                  value={srcUnit}
                  onChange={(e) => applyUnits((e.target as HTMLSelectElement).value as UnitKey, dstUnit)}
                >
                  {UNITS.map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
                </select>
                <span class="mt-1 block text-xs opacity-55">自动猜测：{UNIT_LABELS[file.guessed]}（可手动改）</span>
              </label>
              <label class="block">
                <span class="text-sm font-medium">目标切片软件单位</span>
                <select
                  class="select select-bordered select-sm mt-1.5 w-full"
                  value={dstUnit}
                  onChange={(e) => applyUnits(srcUnit, (e.target as HTMLSelectElement).value as UnitKey)}
                >
                  {UNITS.map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
                </select>
                <span class="mt-1 block text-xs opacity-55">Cura / Bambu Studio / OrcaSlicer 均默认毫米</span>
              </label>
              <label class="block sm:col-span-2">
                <span class="text-sm font-medium">缩放倍数（所有顶点坐标乘以它）</span>
                <div class="relative mt-1.5">
                  <input
                    type="number"
                    step="any"
                    class="input input-bordered input-sm w-full font-mono"
                    value={scaleRaw}
                    onInput={(e) => { setScaleRaw((e.target as HTMLInputElement).value); setDone(''); }}
                  />
                  <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs opacity-55">×</span>
                </div>
                <span class="mt-1 block text-xs opacity-55">按单位自动算出，也可直接手动输入任意倍数</span>
              </label>
            </div>
          </div>

          <div class="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4">
            <table class="table table-sm">
              <tbody>
                <tr><th class="opacity-70 font-normal">原始尺寸（按 {UNIT_LABELS[srcUnit]} 解读）</th><td class="text-right font-mono">{fmt(file.size3.x)} × {fmt(file.size3.y)} × {fmt(file.size3.z)}</td></tr>
                <tr class="bg-base-200 font-semibold"><th>转换后预测尺寸（{UNIT_LABELS[dstUnit]}）</th><td class="text-right font-mono">{predicted ? `${fmt(predicted.x)} × ${fmt(predicted.y)} × ${fmt(predicted.z)}` : '—'}</td></tr>
                <tr><th class="opacity-70 font-normal">对应切片软件缩放百分比</th><td class="text-right font-mono">{validScale ? (scale * 100).toLocaleString(undefined, { maximumFractionDigits: 2 }) + '%' : '—'}</td></tr>
              </tbody>
            </table>
            <button type="button" class="btn btn-primary btn-sm mt-4 w-full" disabled={!validScale || busy} onClick={convert}>
              缩放并下载 STL
            </button>
            {done && <p class="mt-3 rounded-lg bg-success/10 p-2 text-center text-xs text-success">{done}</p>}
          </div>
        </div>
      )}

      <div class="overflow-x-auto rounded-xl border border-base-300">
        <table class="table table-sm">
          <thead><tr><th>原始单位</th><th>目标单位</th><th class="text-right">缩放系数</th><th class="text-right">切片软件百分比</th></tr></thead>
          <tbody>
            <tr><td>米 (m)</td><td>毫米 (mm)</td><td class="text-right font-mono">1000</td><td class="text-right font-mono">100,000%</td></tr>
            <tr><td>英寸 (in)</td><td>毫米 (mm)</td><td class="text-right font-mono">25.4</td><td class="text-right font-mono">2,540%</td></tr>
            <tr><td>厘米 (cm)</td><td>毫米 (mm)</td><td class="text-right font-mono">10</td><td class="text-right font-mono">1,000%</td></tr>
            <tr><td>毫米 (mm)</td><td>毫米 (mm)</td><td class="text-right font-mono">1</td><td class="text-right font-mono">100%</td></tr>
          </tbody>
        </table>
      </div>
      <p class="text-xs opacity-55 leading-relaxed">缩放只改变坐标数值，不增删改任何三角形；原始单位按最大边自动猜测（≤0.5 猜米、≤15 猜英寸、≤50 猜厘米、其余猜毫米），请以实际 CAD 导出设置为准。</p>
    </div>
  );
}
