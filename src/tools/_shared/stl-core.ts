/**
 * STL 网格本地解析、缩放与几何分析引擎。
 *
 * 纯浏览器端运行，不依赖任何第三方 3D 库，也不上传文件。
 * 参考 3DPrintMetric 的 stl-unit-converter / stl-checker 口径实现，
 * 并补充退化面、有符号体积与表面积等打印前实用指标。
 */

export type StlFormat = 'ascii' | 'binary';
export type UnitKey = 'mm' | 'cm' | 'in' | 'm';

/** 1 单位对应多少毫米 */
export const UNIT_TO_MM: Record<UnitKey, number> = {
  mm: 1,
  cm: 10,
  in: 25.4,
  m: 1000,
};

export const UNIT_LABELS: Record<UnitKey, string> = {
  mm: '毫米 (mm)',
  cm: '厘米 (cm)',
  in: '英寸 (in)',
  m: '米 (m)',
};

export interface Bounds {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface StlMesh {
  format: StlFormat;
  /** 每个三角形连续 9 个浮点数：x1,y1,z1, x2,y2,z2, x3,y3,z3 */
  triangles: Float32Array;
  triangleCount: number;
  bounds: Bounds;
  size: { x: number; y: number; z: number };
}

export interface MeshAnalysis {
  faces: number;
  totalEdges: number;
  manifoldEdges: number;
  boundaryEdges: number;
  nonManifoldEdges: number;
  brokenEdges: number;
  degenerateTriangles: number;
  /** 有符号体积绝对值，单位立方毫米（仅水密时可信） */
  volumeMm3: number;
  /** 表面积，单位平方毫米 */
  areaMm2: number;
  /** 最大边，用于猜测原始设计单位 */
  maxDim: number;
  guessedUnit: UnitKey;
  watertight: boolean;
}

/** 读取前 5 字节是否为 ASCII 的 solid 头 */
function hasSolidHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  const head = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4]);
  return head.toLowerCase() === 'solid';
}

/** 二进制 STL 长度不小于 84 + 50 * faceCount 时，即便以 solid 开头也是二进制（容忍尾部填充字节） */
function looksBinary(bytes: Uint8Array): boolean {
  if (bytes.length < 84) return false;
  const count = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(80, true);
  return count > 0 && 84 + count * 50 <= bytes.length;
}

export function isAsciiStl(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer);
  return hasSolidHeader(bytes) && !looksBinary(bytes);
}

/** 解析 ASCII 或二进制 STL，返回展开后的三角形顶点数组 */
export function parseStl(buffer: ArrayBuffer): StlMesh {
  const bytes = new Uint8Array(buffer);
  const ascii = isAsciiStl(buffer);
  let nums: number[] = [];
  let triangleCount = 0;

  if (ascii) {
    const text = new TextDecoder('utf-8').decode(bytes);
    const re = /vertex\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      nums.push(Number(m[1]), Number(m[2]), Number(m[3]));
      triangleCount++;
    }
    triangleCount = Math.floor(triangleCount / 3);
    nums.length = triangleCount * 9;
  } else {
    if (bytes.length < 84) throw new Error('文件过短，不是有效的二进制 STL。');
    const view = new DataView(buffer);
    triangleCount = view.getUint32(80, true);
    const needed = 84 + triangleCount * 50;
    if (needed > bytes.byteLength) {
      throw new Error(`STL 面数声明为 ${triangleCount}，但文件长度不足（需要 ${needed} 字节）。`);
    }
    nums = new Array<number>(triangleCount * 9);
    let p = 84;
    let k = 0;
    for (let i = 0; i < triangleCount; i++) {
      p += 12; // 跳过法线
      for (let j = 0; j < 9; j++) {
        nums[k++] = view.getFloat32(p, true);
        p += 4;
      }
      p += 2; // 属性字节数
    }
  }

  const triangles = new Float32Array(nums);
  return { format: ascii ? 'ascii' : 'binary', triangles, triangleCount, bounds: calcBounds(triangles), size: calcSize(calcBounds(triangles)) };
}

function calcBounds(triangles: Float32Array): Bounds {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < triangles.length; i += 3) {
    const x = triangles[i], y = triangles[i + 1], z = triangles[i + 2];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
  }
  return { minX, minY, minZ, maxX, maxY, maxZ };
}

function calcSize(b: Bounds): { x: number; y: number; z: number } {
  return { x: b.maxX - b.minX, y: b.maxY - b.minY, z: b.maxZ - b.minZ };
}

/** 按最大边猜测原始设计单位（对齐原站阈值） */
export function guessUnit(maxDim: number): UnitKey {
  if (maxDim <= 0.5) return 'm';
  if (maxDim <= 15) return 'in';
  if (maxDim <= 50) return 'cm';
  return 'mm';
}

/** 将 STL 的每个顶点坐标乘以缩放系数，保留原格式与法线/属性字节 */
export function scaleStl(buffer: ArrayBuffer, factor: number): Uint8Array {
  if (!Number.isFinite(factor) || factor <= 0) {
    throw new Error('缩放系数必须大于 0。');
  }
  const bytes = new Uint8Array(buffer);
  if (isAsciiStl(buffer)) {
    const text = new TextDecoder('utf-8').decode(bytes);
    const out = text.replace(
      /(^|\r?\n)([ \t]*)vertex\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/gi,
      (_all, br: string, indent: string, x: string, y: string, z: string) =>
        `${br}${indent}vertex ${(Number(x) * factor).toFixed(6)} ${(Number(y) * factor).toFixed(6)} ${(Number(z) * factor).toFixed(6)}`,
    );
    return new TextEncoder().encode(out);
  }
  if (bytes.length < 84) throw new Error('文件过短，不是有效的二进制 STL。');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint32(80, true);
  if (84 + count * 50 > bytes.byteLength) throw new Error('二进制 STL 数据不完整。');
  const copy = bytes.slice();
  const outView = new DataView(copy.buffer);
  let p = 84;
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 9; j++) {
      const off = p + 12 + j * 4;
      outView.setFloat32(off, outView.getFloat32(off, true) * factor, true);
    }
    p += 50;
  }
  return copy;
}

/** 由顶点与三角形索引生成标准二进制 STL（法线按叉积归一化重算） */
export function buildBinaryStl(
  vertices: { x: number; y: number; z: number }[],
  triangles: [number, number, number][],
  headerText = 'MokaKit 3MF to STL',
): Uint8Array {
  const out = new Uint8Array(84 + triangles.length * 50);
  const view = new DataView(out.buffer);
  const header = new TextEncoder().encode(headerText.slice(0, 80));
  out.set(header, 0);
  view.setUint32(80, triangles.length, true);
  let p = 84;
  for (const [i1, i2, i3] of triangles) {
    const a = vertices[i1], b = vertices[i2], c = vertices[i3];
    if (!a || !b || !c) continue;
    const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
    const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len > 0) { nx /= len; ny /= len; nz /= len; }
    view.setFloat32(p, nx, true);
    view.setFloat32(p + 4, ny, true);
    view.setFloat32(p + 8, nz, true);
    view.setFloat32(p + 12, a.x, true);
    view.setFloat32(p + 16, a.y, true);
    view.setFloat32(p + 20, a.z, true);
    view.setFloat32(p + 24, b.x, true);
    view.setFloat32(p + 28, b.y, true);
    view.setFloat32(p + 32, b.z, true);
    view.setFloat32(p + 36, c.x, true);
    view.setFloat32(p + 40, c.y, true);
    view.setFloat32(p + 44, c.z, true);
    view.setUint16(p + 48, 0, true);
    p += 50;
  }
  return out;
}

/** 以 0.0001 mm 精度量化顶点，生成无向边键 */
function edgeKey(ax: number, ay: number, az: number, bx: number, by: number, bz: number): string {
  const ka = `${Math.round(ax * 1e4)},${Math.round(ay * 1e4)},${Math.round(az * 1e4)}`;
  const kb = `${Math.round(bx * 1e4)},${Math.round(by * 1e4)},${Math.round(bz * 1e4)}`;
  return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
}

/** 分析网格是否水密、尺寸、体积与表面积 */
export function analyzeMesh(triangles: Float32Array): MeshAnalysis {
  const faces = Math.floor(triangles.length / 9);
  const edgeCounts = new Map<string, number>();
  let degenerate = 0;
  let volume6 = 0;
  let area2 = 0;

  for (let i = 0; i < faces; i++) {
    const o = i * 9;
    const x1 = triangles[o], y1 = triangles[o + 1], z1 = triangles[o + 2];
    const x2 = triangles[o + 3], y2 = triangles[o + 4], z2 = triangles[o + 5];
    const x3 = triangles[o + 6], y3 = triangles[o + 7], z3 = triangles[o + 8];

    for (const [ax, ay, az, bx, by, bz] of [
      [x1, y1, z1, x2, y2, z2],
      [x2, y2, z2, x3, y3, z3],
      [x3, y3, z3, x1, y1, z1],
    ]) {
      const key = edgeKey(ax, ay, az, bx, by, bz);
      edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
    }

    const ux = x2 - x1, uy = y2 - y1, uz = z2 - z1;
    const vx = x3 - x1, vy = y3 - y1, vz = z3 - z1;
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    const crossLen = Math.hypot(cx, cy, cz);
    if (crossLen < 1e-10) {
      degenerate++;
      continue;
    }
    area2 += crossLen;
    // 以原点为参考的有符号六倍体积
    volume6 += x1 * (y2 * z3 - z2 * y3) + y1 * (z2 * x3 - x2 * z3) + z1 * (x2 * y3 - y2 * x3);
  }

  let manifoldEdges = 0, boundaryEdges = 0, nonManifoldEdges = 0;
  for (const c of edgeCounts.values()) {
    if (c === 2) manifoldEdges++;
    else if (c === 1) boundaryEdges++;
    else nonManifoldEdges++;
  }

  const bounds = calcBounds(triangles);
  const size = calcSize(bounds);
  const maxDim = Math.max(size.x, size.y, size.z);
  const brokenEdges = boundaryEdges + nonManifoldEdges;

  return {
    faces,
    totalEdges: edgeCounts.size,
    manifoldEdges,
    boundaryEdges,
    nonManifoldEdges,
    brokenEdges,
    degenerateTriangles: degenerate,
    volumeMm3: Math.abs(volume6) / 6,
    areaMm2: area2 / 2,
    maxDim,
    guessedUnit: guessUnit(maxDim),
    watertight: brokenEdges === 0 && degenerate === 0 && faces > 0,
  };
}

/** 生成浏览器下载链接并触发保存 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
