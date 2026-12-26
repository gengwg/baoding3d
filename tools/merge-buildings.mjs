// Overture outlines + the nearest 3D-GloBFP height -> TSV: height(m, blank if none) storeys(OSM, blank if none) osm(1/0) name lon,lat pairs
import fs from 'node:fs';
const [dir, out] = process.argv.slice(2), BOX = [115.40, 38.80, 115.62, 38.93];
const shp = dir + '/' + fs.readdirSync(dir).find(f => f.endsWith('.shp')), dbf = fs.readFileSync(shp.replace(/shp$/, 'dbf')), fd = fs.openSync(shp, 'r'), size = fs.statSync(shp).size;
const HL = dbf.readUInt16LE(8), RL = dbf.readUInt16LE(10); let off = 1, F = null; for (let p = 32; dbf[p] !== 13; p += 32) { const n = dbf.toString('latin1', p, p + 11).split('\0')[0]; if (/height/i.test(n)) F = [off, dbf[p + 16]]; off += dbf[p + 16]; }
const grid = new Map(), key = (x, y) => Math.floor(x * 2000) + ',' + Math.floor(y * 2000);
const buf = Buffer.alloc(1 << 25); let base = 0, len = 0, p = 100, i = 0;
while (p < size) {
  if (p + 44 > base + len) { base = p; len = fs.readSync(fd, buf, 0, buf.length, base); }
  const q = p - base, c = buf.readInt32BE(q + 4) * 2;
  if (buf.readInt32LE(q + 8)) { const [a, b, d, e] = [12, 20, 28, 36].map(o => buf.readDoubleLE(q + o)); if (d > BOX[0] && a < BOX[2] && e > BOX[1] && b < BOX[3]) { const s = HL + i * RL + F[0], h = +dbf.toString('latin1', s, s + F[1]), x = (a + d) / 2, y = (b + e) / 2, k = key(x, y); grid.has(k) ? grid.get(k).push([x, y, h]) : grid.set(k, [[x, y, h]]); } }
  p += 8 + c; i++;
}
const rows = []; for (const l of fs.readFileSync(dir + '/ov.jsonl', 'utf8').split('\n')) {
  if (!l) continue; const f = JSON.parse(l), o = f.properties, g = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
  const X = g.map(a => a[0]), Y = g.map(a => a[1]), x = (Math.min(...X) + Math.max(...X)) / 2, y = (Math.min(...Y) + Math.max(...Y)) / 2; let h = '', bd = 8;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of grid.get(key(x + a / 2000, y + b / 2000)) || []) { const d = Math.hypot((q[0] - x) * 86700, (q[1] - y) * 110996); if (d < bd) { bd = d; h = q[2].toFixed(1); } }
  rows.push([h, o.num_floors || (o.height ? Math.round(o.height / 3) : ''), o.sources[0].dataset === 'OpenStreetMap' ? 1 : 0, (o.names?.primary || '').replace(/\s+/g, ' '), g.slice(0, -1).map(a => a[0].toFixed(6) + ',' + a[1].toFixed(6)).join(' ')].join('\t'));
}
rows.sort(); fs.writeFileSync(out, rows.join('\n') + '\n'); console.log(rows.length, 'buildings');
