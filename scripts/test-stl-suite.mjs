import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import {
  analyzeMesh,
  buildBinaryStl,
  guessUnit,
  parseStl,
  scaleStl,
} from '../src/tools/_shared/stl-core.ts';
import {
  createZip,
  unzip,
} from '../src/tools/_shared/zip-codec.ts';

// 10mm 闭合立方体
const v = [
  { x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, { x: 10, y: 10, z: 0 }, { x: 0, y: 10, z: 0 },
  { x: 0, y: 0, z: 10 }, { x: 10, y: 0, z: 10 }, { x: 10, y: 10, z: 10 }, { x: 0, y: 10, z: 10 },
];
const F = [
  [0, 2, 1], [0, 3, 2], // bottom
  [4, 5, 6], [4, 6, 7], // top
  [0, 1, 5], [0, 5, 4], // front
  [2, 3, 7], [2, 7, 6], // back
  [0, 4, 7], [0, 7, 3], // left
  [1, 2, 6], [1, 6, 5], // right
];

const bin = buildBinaryStl(v, F);
const mesh = parseStl(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
assert.equal(mesh.format, 'binary');
assert.equal(mesh.triangleCount, 12);
assert.deepEqual(mesh.size, { x: 10, y: 10, z: 10 });

const a = analyzeMesh(mesh.triangles);
assert.equal(a.watertight, true);
assert.equal(a.brokenEdges, 0);
assert.equal(a.totalEdges, 18);
assert.ok(Math.abs(a.areaMm2 - 600) < 1e-3, `area=${a.areaMm2}`);
assert.ok(Math.abs(a.volumeMm3 - 1000) < 1e-2, `volume=${a.volumeMm3}`);
assert.equal(a.guessedUnit, 'in'); // 10 <= 15

// 缩放 25.4
const scaled = scaleStl(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), 25.4);
const mesh2 = parseStl(scaled.buffer.slice(scaled.byteOffset, scaled.byteOffset + scaled.byteLength));
assert.ok(Math.abs(mesh2.size.x - 254) < 0.01);
const a2 = analyzeMesh(mesh2.triangles);
assert.equal(a2.watertight, true);
assert.ok(Math.abs(a2.volumeMm3 - 1000 * 25.4 ** 3) < 10);
assert.equal(a2.guessedUnit, 'mm');

// 破洞：删掉一个三角形
const tri = mesh.triangles.slice(0, 11 * 9);
const a3 = analyzeMesh(tri);
assert.equal(a3.watertight, false);
assert.equal(a3.boundaryEdges, 3);
assert.equal(a3.nonManifoldEdges, 0);

// ASCII STL 解析与缩放
const lines = ['solid cube'];
for (const [i1, i2, i3] of F) {
  lines.push('  facet normal 0 0 0', '    outer loop');
  for (const idx of [i1, i2, i3]) lines.push(`      vertex ${v[idx].x} ${v[idx].y} ${v[idx].z}`);
  lines.push('    endloop', '  endfacet');
}
lines.push('endsolid cube');
const asciiBytes = new TextEncoder().encode(lines.join('\n'));
const asciiMesh = parseStl(asciiBytes.buffer.slice(asciiBytes.byteOffset, asciiBytes.byteOffset + asciiBytes.byteLength));
assert.equal(asciiMesh.format, 'ascii');
assert.equal(asciiMesh.triangleCount, 12);
assert.equal(analyzeMesh(asciiMesh.triangles).watertight, true);
const asciiScaled = scaleStl(asciiBytes.buffer.slice(asciiBytes.byteOffset, asciiBytes.byteOffset + asciiBytes.byteLength), 1000);
const asciiScaledMesh = parseStl(asciiScaled.buffer.slice(asciiScaled.byteOffset, asciiScaled.byteOffset + asciiScaled.byteLength));
assert.ok(Math.abs(asciiScaledMesh.size.x - 10000) < 0.01);

// 单位猜测阈值
assert.equal(guessUnit(0.3), 'm');
assert.equal(guessUnit(3), 'in');
assert.equal(guessUnit(30), 'cm');
assert.equal(guessUnit(120), 'mm');

// ZIP Store 往返
const payload = new TextEncoder().encode('<model unit="inch"><object id="1"/></model>');
const zip = createZip([{ path: '3D/3dmodel.model', data: payload }, { path: 'test.txt', data: new TextEncoder().encode('hello') }]);
const unzipped = await unzip(zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength));
assert.equal(unzipped.length, 2);
assert.equal(new TextDecoder().decode(unzipped[0].data), '<model unit="inch"><object id="1"/></model>');
assert.equal(new TextDecoder().decode(unzipped[1].data), 'hello');

// ZIP Deflate 解压（手动构造 EOCD 友好的单文件包）
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
  return t;
})();
let crc = 0xffffffff;
for (const b of payload) crc = crcTable[(crc ^ b) & 0xff] ^ (crc >>> 8);
crc = (crc ^ 0xffffffff) >>> 0;
const deflated = deflateRawSync(payload);
const nameBytes = new TextEncoder().encode('3D/3dmodel.model');
const defZip = new Uint8Array(30 + nameBytes.length + deflated.length + 46 + nameBytes.length + 22);
const dv = new DataView(defZip.buffer);
// local header
dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true); dv.setUint16(8, 8, true);
dv.setUint32(14, crc, true); dv.setUint32(18, payload.length, true); dv.setUint32(22, deflated.length, true);
dv.setUint16(26, nameBytes.length, true); defZip.set(nameBytes, 30); defZip.set(deflated, 30 + nameBytes.length);
// central directory
const cd = 30 + nameBytes.length + deflated.length;
dv.setUint32(cd, 0x02014b50, true); dv.setUint16(cd + 4, 20, true); dv.setUint16(cd + 6, 20, true); dv.setUint16(cd + 8, 0x0800, true);
dv.setUint16(cd + 10, 8, true); dv.setUint32(cd + 16, crc, true); dv.setUint32(cd + 20, payload.length, true); dv.setUint32(cd + 24, deflated.length, true);
dv.setUint16(cd + 28, nameBytes.length, true); dv.setUint32(cd + 42, 0, true); defZip.set(nameBytes, cd + 46);
// EOCD
const eo = cd + 46 + nameBytes.length;
dv.setUint32(eo, 0x06054b50, true); dv.setUint16(eo + 8, 1, true); dv.setUint16(eo + 10, 1, true);
dv.setUint32(eo + 12, 46 + nameBytes.length, true); dv.setUint32(eo + 16, cd, true);
const deflatedOut = await unzip(defZip.buffer);
assert.equal(deflatedOut.length, 1);
assert.equal(new TextDecoder().decode(deflatedOut[0].data), '<model unit="inch"><object id="1"/></model>');

// 以 solid 开头的二进制 STL（部分导出器会这样写头），且尾部带填充字节
const solidHeadBin = new Uint8Array(bin.length + 7);
solidHeadBin.set(bin, 0);
solidHeadBin.set(new TextEncoder().encode('solid'), 0);
const solidHeadMesh = parseStl(solidHeadBin.buffer);
assert.equal(solidHeadMesh.format, 'binary');
assert.equal(solidHeadMesh.triangleCount, 12);
assert.equal(analyzeMesh(solidHeadMesh.triangles).watertight, true);

// 拒绝 0 与负数缩放
assert.throws(() => scaleStl(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), 0));
assert.throws(() => scaleStl(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), -1));

console.log('ALL STL + ZIP TESTS PASSED');
