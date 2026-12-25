// Builds js/map-data.js (Finland, Estonia and neighbours) from Natural Earth, public domain.
// Run: node tools/build-map.mjs
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { BOX, SIZE, project } from '../js/geo.js';
const get = n => JSON.parse(execFileSync('curl', ['-sSf', `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/${n}.geojson`], { maxBuffer: 1e8 }));
const PADX = 1300, PADY = 300; // draw well past the edge, for wide screens

// Sutherland-Hodgman clipping against the map's rectangle
function clip(ring) {
  const edges = [[0, 1, -PADX], [0, -1, -(SIZE.w + PADX)], [1, 1, -PADY], [1, -1, -(SIZE.h + PADY)]];
  for (const [axis, sign, limit] of edges) {
    const inside = p => sign * p[axis] >= limit, out = [];
    ring.forEach((b, i) => {
      const a = ring.at(i - 1);
      if (inside(a) !== inside(b)) {
        const t = (limit / sign - a[axis]) / (b[axis] - a[axis]);
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
      if (inside(b)) out.push(b);
    });
    ring = out;
    if (ring.length < 3) return [];
  }
  return ring;
}
const near = ring => ring.some(([lon, lat]) => lon > BOX.west - 40 && lon < BOX.east + 40 && lat > 40 && lat < 84);
function path(geometry, least, step = .8) {
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  let d = '';
  for (const poly of polys) for (const ring of poly) {
    if (!near(ring)) continue;
    let last = null;
    const pts = clip(ring.map(([lon, lat]) => project(Math.max(-83, Math.min(83, lat)), lon)))
      .filter(p => { if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < step) return false; last = p; return true; });
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    if (pts.length < 3 || Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys) < least) continue;
    d += 'M' + pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L') + 'Z';
  }
  return d;
}
const land = { fi: '', ee: '', other: '' };
for (const f of get('ne_10m_admin_0_countries').features) {
  const n = f.properties.ADMIN;
  land[{ Finland: 'fi', Aland: 'fi', Estonia: 'ee' }[n] || 'other'] += path(f.geometry, ...(['Finland', 'Aland', 'Estonia'].includes(n) ? [2] : [8, 2.5]));
}
let lakes = '';
for (const n of ['ne_10m_lakes', 'ne_10m_lakes_europe']) for (const f of get(n).features) if (f.geometry) lakes += path(f.geometry, 5, 1.2);
const seen = new Set(), towns = [];
for (const { properties: p, geometry: g } of get('ne_10m_populated_places_simple').features) {
  const [lon, lat] = g.coordinates;
  if (lon < BOX.west || lon > BOX.east || lat < BOX.south || lat > BOX.north || seen.has(p.name = p.name.replace(/\s+/g, ' '))) continue;
  seen.add(p.name);
  const home = ['Finland', 'Estonia'].includes(p.adm0name);
  if (!home && p.pop_max < 300000) continue;
  towns.push([p.name, +lat.toFixed(3), +lon.toFixed(3), p.pop_max]);
}
towns.sort((a, b) => b[3] - a[3]);
writeFileSync(new URL('../js/map-data.js', import.meta.url), `// Made by tools/build-map.mjs from Natural Earth (public domain). Do not edit.\nexport const LAND = ${JSON.stringify(land)};\nexport const LAKES = ${JSON.stringify(lakes)};\nexport const TOWNS = ${JSON.stringify(towns.map(t => t.slice(0, 3)))}; // largest first\n`);
console.log(towns.length, 'towns:', towns.map(t => t[0]).join(', '));
