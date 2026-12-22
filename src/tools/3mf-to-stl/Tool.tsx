import { useState } from 'preact/hooks';
import FileWorkbench from '@/tools/_shared/FileWorkbench';
import { buildBinaryStl, downloadBlob, formatBytes } from '@/tools/_shared/stl-core';
import { createZip, unzip, type ZipEntry } from '@/tools/_shared/zip-codec';

const MAX_BYTES = 100 * 1024 * 1024;
const UNIT_FACTOR: Record<string, number> = {
  millimeter: 1,
  micron: 0.001,
  centimeter: 10,
  meter: 1000,
  inch: 25.4,
  foot: 304.8,
  feet: 304.8,
};

interface ExtractedMesh {
  id: string;
  name: string;
  faces: number;
  blob: Blob;
}

interface Result {
  fileName: string;
  base: string;
  buffer: ArrayBuffer;
  declaredUnit: string;
  factor: number;
  entries: ZipEntry[];
  meshes: ExtractedMesh[];
}

function safeName(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^\.+/, '').slice(0, 80);
  return cleaned || 'mesh';
}

function extractModel(xmlText: string, convertToMm: boolean): { declaredUnit: string; meshes: ExtractedMesh[] } {
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('3D/3dmodel.model 的 XML 格式无法解析。');
  }
  const declared = (doc.getElementsByTagName('model')[0]?.getAttribute('unit') || 'millimeter').toLowerCase();
  const actualFactor = convertToMm ? (UNIT_FACTOR[declared] ?? 1) : 1;
  const objects = doc.getElementsByTagName('object');
  const meshes: ExtractedMesh[] = [];

  for (let i = 0; i < objects.length; i++) {
    const obj = objects[i];
    const meshEl = obj.getElementsByTagName('mesh')[0];
    if (!meshEl) continue;
    const verticesEl = meshEl.getElementsByTagName('vertices')[0];
    const trianglesEl = meshEl.getElementsByTagName('triangles')[0];
    if (!verticesEl || !trianglesEl) continue;

    const vNodes = verticesEl.getElementsByTagName('vertex');
    const tNodes = trianglesEl.getElementsByTagName('triangle');
    const vertices: { x: number; y: number; z: number }[] = [];
    for (let j = 0; j < vNodes.length; j++) {
      const n = vNodes[j];
      vertices.push({
        x: (Number(n.getAttribute('x') || 0) || 0) * actualFactor,
        y: (Number(n.getAttribute('y') || 0) || 0) * actualFactor,
        z: (Number(n.getAttribute('z') || 0) || 0) * actualFactor,
      });
    }
    const triangles: [number, number, number][] = [];
    for (let j = 0; j < tNodes.length; j++) {
      const n = tNodes[j];
      triangles.push([
        parseInt(n.getAttribute('v1') || '0', 10),
        parseInt(n.getAttribute('v2') || '0', 10),
        parseInt(n.getAttribute('v3') || '0', 10),
      ]);
    }
    if (vertices.length === 0 || triangles.length === 0) continue;
    const id = obj.getAttribute('id') || `mesh_${i + 1}`;
    const name = obj.getAttribute('name') || `Part_${id}`;
    const binary = buildBinaryStl(vertices, triangles, `MokaKit 3MF: ${name}`);
    meshes.push({
      id,
      name,
      faces: triangles.length,
      blob: new Blob([binary as BlobPart], { type: 'application/octet-stream' }),
    });
  }
  return { declaredUnit: declared, meshes };
}

export default function ThreeMfToStl() {
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [zipping, setZipping] = useState(false);
  const [toMm, setToMm] = useState(true);

  const runExtract = async (fileName: string, buffer: ArrayBuffer, convertToMm: boolean) => {
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const entries = await unzip(buffer);
      let modelEntry = entries.find((e) => e.path.toLowerCase() === '3d/3dmodel.model');
      if (!modelEntry) {
        modelEntry = entries.find((e) => /^3d\/.*\.model$/i.test(e.path) && e.data.length > 100);
      }
      if (!modelEntry) throw new Error('在 3MF 容器中找不到 3D/3dmodel.model 主模型文件。');
      const xml = new TextDecoder('utf-8').decode(modelEntry.data);
      const { declaredUnit, meshes } = extractModel(xml, convertToMm);
      if (meshes.length === 0) throw new Error('此 3MF 文件中未找到有效的三角网格。');
      const base = fileName.replace(/\.3mf$/i, '') || 'project';
      setResult({ fileName, base, buffer, declaredUnit, factor: convertToMm ? (UNIT_FACTOR[declaredUnit] ?? 1) : 1, entries, meshes });
    } catch (e) {
      setError(e instanceof Error ? e.message : '无法解包 3MF 文件，请确认它是有效且未损坏的 .3mf 项目。');
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (f: File) => {
    if (!f.name.toLowerCase().endsWith('.3mf')) {
      setError('请选择 .3mf 文件。');
      return;
    }
    if (f.size > MAX_BYTES) {
      setError('文件超过 100 MB，建议先在切片软件中精简模型后再导出。');
      return;
    }
    const buffer = await f.arrayBuffer();
    await runExtract(f.name, buffer, toMm);
  };

  const toggleUnit = (next: boolean) => {
    setToMm(next);
    if (result && !busy) void runExtract(result.fileName, result.buffer, next);
  };

  const downloadOne = (m: ExtractedMesh) => {
    downloadBlob(m.blob, `${safeName(m.name)}.stl`);
  };

  const downloadAll = async () => {
    if (!result) return;
    setZipping(true);
    try {
      const packed: ZipEntry[] = [];
      for (const m of result.meshes) {
        packed.push({ path: `${safeName(m.name)}.stl`, data: new Uint8Array(await m.blob.arrayBuffer()) });
      }
      const zip = createZip(packed);
      downloadBlob(new Blob([zip as BlobPart], { type: 'application/zip' }), `${safeName(result.base)}_meshes.zip`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '打包 ZIP 失败。');
    } finally {
      setZipping(false);
    }
  };

  return (
    <div class="space-y-5">
      <FileWorkbench
        accept=".3mf"
        title="将 3MF 项目文件拖放到此处"
        subtitle="支持 Bambu Studio / OrcaSlicer / PrusaSlicer 等导出的 .3mf，最大 100 MB；本地解包不上传"
        busy={busy}
        busyText="正在解包 ZIP 容器并提取网格…"
        onFile={(f) => void onFile(f)}
        error={error}
      />

      <label class="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          class="checkbox checkbox-sm checkbox-primary"
          checked={toMm}
          onChange={(e) => toggleUnit((e.target as HTMLInputElement).checked)}
        />
        <span>按 3MF 声明的单位换算为毫米（inch / meter / feet 等自动换算）</span>
      </label>

      {result && (
        <div class="space-y-4">
          <div class="rounded-xl bg-base-200 p-3 sm:p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="break-all font-mono text-sm font-semibold">{result.fileName}</p>
                <p class="text-xs opacity-60">容器 {result.entries.length} 个文件 · 声明单位 {result.declaredUnit}（×{result.factor}）· 提取到 {result.meshes.length} 个可打印网格</p>
              </div>
              <button
                type="button"
                class="btn btn-sm btn-primary"
                disabled={zipping}
                onClick={() => void downloadAll()}
              >
                {zipping ? '正在打包…' : '全部下载 (ZIP)'}
              </button>
            </div>
          </div>

          <div class="overflow-x-auto rounded-xl border border-base-300">
            <table class="table table-sm">
              <thead>
                <tr><th>网格名称 / ID</th><th class="text-right">三角形数</th><th class="text-right">STL 大小</th><th class="text-right">操作</th></tr>
              </thead>
              <tbody>
                {result.meshes.map((m, i) => (
                  <tr key={`${m.id}-${i}`} class="hover:bg-base-200">
                    <td>
                      <span class="block font-medium">{m.name}</span>
                      <span class="font-mono text-xs opacity-55">ID: {m.id}</span>
                    </td>
                    <td class="text-right font-mono">{m.faces.toLocaleString()}</td>
                    <td class="text-right font-mono">{formatBytes(m.blob.size)}</td>
                    <td class="text-right">
                      <button type="button" class="btn btn-xs btn-outline" onClick={() => downloadOne(m)}>下载 STL</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p class="text-xs opacity-55 leading-relaxed">
            说明：输出为标准二进制 STL（法线按叉积重算）。3MF 中的多色涂绘、材质、打印参数与摆放变换不包含在 STL 格式内；如需保留，请在切片软件中直接导出 STL。
          </p>
        </div>
      )}
    </div>
  );
}
