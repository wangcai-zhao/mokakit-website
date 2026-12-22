import { useState } from 'preact/hooks';
import FileWorkbench from '@/tools/_shared/FileWorkbench';
import {
  UNIT_LABELS,
  analyzeMesh,
  formatBytes,
  parseStl,
  type MeshAnalysis,
} from '@/tools/_shared/stl-core';

const MAX_BYTES = 100 * 1024 * 1024;

interface Report {
  name: string;
  sizeBytes: number;
  format: 'ascii' | 'binary';
  analysis: MeshAnalysis;
  size3: { x: number; y: number; z: number };
}

function num(v: number, digits = 2): string {
  return Number.isFinite(v) ? v.toLocaleString(undefined, { maximumFractionDigits: digits }) : '—';
}

export default function StlChecker() {
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onFile = async (f: File) => {
    setError('');
    setReport(null);
    if (!f.name.toLowerCase().endsWith('.stl')) {
      setError('请选择 .stl 文件。');
      return;
    }
    if (f.size > MAX_BYTES) {
      setError('文件超过 100 MB，建议先精简网格再检查。');
      return;
    }
    setBusy(true);
    try {
      const buf = await f.arrayBuffer();
      const mesh = parseStl(buf);
      const analysis = analyzeMesh(mesh.triangles);
      setReport({ name: f.name, sizeBytes: f.size, format: mesh.format, analysis, size3: mesh.size });
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取 STL 失败，请确认文件未损坏。');
    } finally {
      setBusy(false);
    }
  };

  const a = report?.analysis;
  const unitSuspicious = a && a.maxDim > 0 && a.maxDim < 15 && a.guessedUnit !== 'mm';

  const advice: string[] = [];
  if (a) {
    if (a.watertight) {
      advice.push('网格完全水密，所有边都恰好连接两个三角形，可以直接交给切片软件。');
    } else {
      if (a.boundaryEdges > 0) advice.push(`发现 ${a.boundaryEdges.toLocaleString()} 条只连 1 个三角形的破洞边，说明表面存在开口。可先用 Windows 3D Builder、Meshmixer 或切片软件内置修复功能补面。`);
      if (a.nonManifoldEdges > 0) advice.push(`发现 ${a.nonManifoldEdges.toLocaleString()} 条连接 3 个及以上三角形的多重边，通常是装配体未合并或存在内部面。回到 CAD 对重叠体做布尔并集后再导出。`);
      if (a.degenerateTriangles > 0) advice.push(`发现 ${a.degenerateTriangles.toLocaleString()} 个零面积退化三角形，可能由布尔运算残留导致，建议在 CAD 中清理并重算法线后重导出。`);
    }
    if (unitSuspicious) advice.push(`模型最大边约 ${num(a.maxDim)}，按尺寸猜测原始单位可能是${UNIT_LABELS[a.guessedUnit]}，导入切片软件前请先做单位缩放，避免变成微粒。`);
  }

  return (
    <div class="space-y-5">
      <FileWorkbench
        accept=".stl"
        title="上传 STL 文件做打印前体检"
        subtitle="支持二进制与 ASCII .stl，最大 100 MB；边拓扑分析全部在浏览器本地完成"
        busy={busy}
        busyText="正在逐面统计边连接关系…"
        onFile={onFile}
        error={error}
      />

      {report && a && (
        <div class="space-y-4">
          <div class={`rounded-xl border p-4 ${a.watertight ? 'border-success/30 bg-success/10' : 'border-error/30 bg-error/10'}`}>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="break-all font-mono text-sm font-semibold">{report.name}</p>
                <p class="text-xs opacity-60">{report.format === 'ascii' ? 'ASCII 文本网格' : '二进制 STL'} · {formatBytes(report.sizeBytes)}</p>
              </div>
              <span class={`badge badge-sm ${a.watertight ? 'badge-success' : 'badge-error'}`}>
                {a.watertight ? '水密 · 可打印' : '发现错误 · 需修复'}
              </span>
            </div>
            <p class="mt-2 text-sm">
              {a.watertight
                ? '每条边都恰好被两个三角形共享，没有检测到破洞或内部重叠面。'
                : `共检测到 ${a.brokenEdges.toLocaleString()} 条异常边，占全部边的 ${a.totalEdges > 0 ? ((a.brokenEdges / a.totalEdges) * 100).toFixed(2) : '0'}%。`}
            </p>
          </div>

          <div class="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4">
            <table class="table table-sm">
              <tbody>
                <tr><th class="opacity-70 font-normal">三角形面数</th><td class="text-right font-mono">{a.faces.toLocaleString()}</td></tr>
                <tr><th class="opacity-70 font-normal">尺寸（X × Y × Z，按毫米解读）</th><td class="text-right font-mono">{num(report.size3.x, 2)} × {num(report.size3.y, 2)} × {num(report.size3.z, 2)} mm</td></tr>
                <tr class={a.brokenEdges > 0 ? 'bg-error/10 font-semibold' : 'bg-success/10 font-semibold'}><th>非流形 / 异常边</th><td class="text-right font-mono">{a.brokenEdges.toLocaleString()}</td></tr>
                <tr><th class="opacity-70 font-normal">破洞边（仅连 1 个面）</th><td class="text-right font-mono">{a.boundaryEdges.toLocaleString()}</td></tr>
                <tr><th class="opacity-70 font-normal">多重边（连 3 个及以上面）</th><td class="text-right font-mono">{a.nonManifoldEdges.toLocaleString()}</td></tr>
                <tr><th class="opacity-70 font-normal">正常流形边（恰连 2 个面）</th><td class="text-right font-mono">{a.manifoldEdges.toLocaleString()}</td></tr>
                <tr><th class="opacity-70 font-normal">总边数（按 0.0001 mm 量化）</th><td class="text-right font-mono">{a.totalEdges.toLocaleString()}</td></tr>
                <tr><th class="opacity-70 font-normal">退化三角形（零面积）</th><td class="text-right font-mono">{a.degenerateTriangles.toLocaleString()}</td></tr>
                <tr><th class="opacity-70 font-normal">表面积</th><td class="text-right font-mono">{num(a.areaMm2 / 100, 2)} cm²</td></tr>
                <tr><th class="opacity-70 font-normal">实体体积{a.watertight ? '' : '（非水密仅供参考）'}</th><td class="text-right font-mono">{num(a.volumeMm3 / 1000, 2)} cm³</td></tr>
                <tr><th class="opacity-70 font-normal">原始单位猜测</th><td class="text-right font-mono">{UNIT_LABELS[a.guessedUnit]}</td></tr>
              </tbody>
            </table>
          </div>

          {advice.length > 0 && (
            <div class="rounded-xl bg-base-200 p-4">
              <p class="mb-2 text-sm font-semibold">诊断与修复建议</p>
              <ul class="list-disc space-y-1.5 pl-5 text-sm opacity-80">
                {advice.map((line, i) => <li key={i}>{line}</li>)}
              </ul>
              {unitSuspicious && (
                <a class="link link-primary mt-3 inline-block text-sm" href="/tools/stl-unit-converter/">前往 STL 单位转换器修正尺寸 →</a>
              )}
            </div>
          )}

          <p class="text-xs opacity-55 leading-relaxed">说明：本工具做纯几何拓扑分析，不加载 3D 视图。顶点按 0.0001 毫米量化后配对统计边连接数，与主流水密性检测口径一致；若需要在三维视图中高亮破洞位置，请把文件导入 Windows 3D Builder、Meshmixer 或切片软件的模型修复视图。</p>
        </div>
      )}
    </div>
  );
}
